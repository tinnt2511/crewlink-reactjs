import { useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, DatePicker, Flex, Form, Input, InputNumber, Modal, Select, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { rosterApi, type RosterLine, type RosterSkill, type RosterSlot } from '../api/rosterApi';
import { EmployeeSelect, OperationCard } from '../components/OperationScope';

const CODE_RULE = { required: true, pattern: /^[A-Z0-9_]{2,80}$/, message: 'Mã gồm chữ hoa, số, gạch dưới (2–80 ký tự)' };

/** Tạo ô ca: dây chuyền, ngày, giờ bắt đầu và kết thúc (qua đêm được, tối đa 16 giờ), người được xếp. */
export function SlotCreateModal({ tenantId, lines, open, onClose }: { tenantId: string; lines: RosterLine[]; open: boolean; onClose: () => void }) {
	const { message } = App.useApp();
	const client = useQueryClient();
	const [form] = Form.useForm();
	const [busy, setBusy] = useState(false);
	async function submit(v: { lineId: string; day: dayjs.Dayjs; start: dayjs.Dayjs; end: dayjs.Dayjs; memberIds?: string[]; minMembers?: number }) {
		const date = v.day.format('YYYY-MM-DD');
		const startAt = dayjs(`${date} ${v.start.format('HH:mm')}`);
		let endAt = dayjs(`${date} ${v.end.format('HH:mm')}`);
		if (!endAt.isAfter(startAt)) endAt = endAt.add(1, 'day');
		if (endAt.diff(startAt, 'hour', true) > 16) { message.error('Ô ca dài tối đa 16 giờ'); return; }
		setBusy(true);
		try {
			await rosterApi.createSlot(tenantId, { lineId: v.lineId, workDate: date, startAt: startAt.toISOString(), endAt: endAt.toISOString(), memberIds: v.memberIds ?? [], minMembers: v.minMembers ?? 0 });
			message.success('Đã tạo ô ca');
			await client.invalidateQueries({ queryKey: ['roster-slots'] });
			form.resetFields(); onClose();
		} catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}
	return <Modal open={open} onCancel={onClose} title="Tạo ô ca" okText="Tạo ô ca" cancelText="Hủy" onOk={() => form.submit()} confirmLoading={busy} destroyOnHidden>
		<Form form={form} layout="vertical" onFinish={submit}>
			<Form.Item name="lineId" label="Dây chuyền" rules={[{ required: true }]}><Select options={lines.map(l => ({ value: l.id, label: l.name }))} /></Form.Item>
			<Flex gap={12} wrap>
				<Form.Item name="day" label="Ngày" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
				<Form.Item name="start" label="Từ giờ" rules={[{ required: true }]}><DatePicker picker="time" format="HH:mm" needConfirm={false} /></Form.Item>
				<Form.Item name="end" label="Đến giờ" rules={[{ required: true }]} extra="Giờ kết thúc nhỏ hơn giờ bắt đầu thì tính sang ngày hôm sau"><DatePicker picker="time" format="HH:mm" needConfirm={false} /></Form.Item>
			</Flex>
			<Form.Item name="minMembers" label="Số người tối thiểu" initialValue={0} extra="0 nghĩa là chưa đặt yêu cầu, ô ca này sẽ không vào dự báo thiếu người"><InputNumber min={0} max={100} /></Form.Item>
			<Form.Item name="memberIds" label="Người được xếp"><EmployeeSelect multiple tenantId={tenantId} style={{ width: '100%' }} /></Form.Item>
		</Form>
	</Modal>;
}

/** Đổi tập người được xếp vào một ô ca (thay cả tập). */
export function SlotMembersEditor({ tenantId, slot, onSaved }: { tenantId: string; slot: RosterSlot; onSaved: () => void }) {
	const { message } = App.useApp();
	const client = useQueryClient();
	const [ids, setIds] = useState<string[]>(slot.memberIds);
	const [min, setMin] = useState<number>(slot.minMembers ?? 0);
	const [busy, setBusy] = useState(false);
	async function save() {
		setBusy(true);
		try { await rosterApi.setSlotMembers(tenantId, slot.id, ids); message.success('Đã cập nhật người được xếp'); await client.invalidateQueries({ queryKey: ['roster-slots'] }); onSaved(); }
		catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}
	async function saveMin() {
		setBusy(true);
		try { await rosterApi.setMinMembers(tenantId, slot.id, min); message.success('Đã cập nhật số người tối thiểu'); await Promise.all([client.invalidateQueries({ queryKey: ['roster-slots'] }), client.invalidateQueries({ queryKey: ['roster-shortages'] })]); onSaved(); }
		catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}
	return <Flex vertical gap={8}>
		<Typography.Text strong>Đổi người được xếp</Typography.Text>
		<EmployeeSelect multiple tenantId={tenantId} value={ids} onChange={setIds} style={{ width: '100%' }} />
		<Button onClick={save} loading={busy} disabled={JSON.stringify([...ids].sort()) === JSON.stringify([...slot.memberIds].sort())}>Lưu danh sách</Button>
		<Flex gap={8} align="center"><span>Số người tối thiểu</span><InputNumber min={0} max={100} value={min} onChange={v => setMin(v ?? 0)} /><Button onClick={saveMin} loading={busy} disabled={min === (slot.minMembers ?? 0)}>Lưu</Button></Flex>
	</Flex>;
}

/** Tạo kỹ năng, dây chuyền và đặt cấp kỹ năng của nhân viên. */
export function SkillConfig({ tenantId, skills, lines }: { tenantId: string; skills: RosterSkill[]; lines: RosterLine[] }) {
	const { message } = App.useApp();
	const client = useQueryClient();
	const [skillForm] = Form.useForm(); const [lineForm] = Form.useForm(); const [levelForm] = Form.useForm();
	const [busy, setBusy] = useState(false);
	async function run(task: () => Promise<unknown>, ok: string, keys: string[], after?: () => void) {
		setBusy(true);
		try { await task(); message.success(ok); await Promise.all(keys.map(k => client.invalidateQueries({ queryKey: [k] }))); after?.(); }
		catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}
	return <Flex vertical gap={16}>
		<OperationCard title="Thêm kỹ năng">
			<Form form={skillForm} layout="inline" onFinish={v => run(() => rosterApi.createSkill(tenantId, v), 'Đã thêm kỹ năng', ['roster-skills'], () => skillForm.resetFields())}>
				<Form.Item name="code" label="Mã" rules={[CODE_RULE]}><Input placeholder="HAN_MIG" /></Form.Item>
				<Form.Item name="name" label="Tên" rules={[{ required: true, whitespace: true }]}><Input placeholder="Hàn MIG" /></Form.Item>
				<Button type="primary" htmlType="submit" loading={busy}>Thêm</Button>
			</Form>
		</OperationCard>
		<OperationCard title="Thêm dây chuyền">
			<Form form={lineForm} layout="vertical" onFinish={(v: { code: string; name: string; requirements?: { skillId: string; minLevel: number }[] }) => run(() => rosterApi.createLine(tenantId, { ...v, requirements: v.requirements ?? [] }), 'Đã thêm dây chuyền', ['roster-lines'], () => lineForm.resetFields())}>
				<Flex gap={12} wrap>
					<Form.Item name="code" label="Mã" rules={[CODE_RULE]}><Input placeholder="HAN_KET_CAU" /></Form.Item>
					<Form.Item name="name" label="Tên" rules={[{ required: true, whitespace: true }]}><Input placeholder="Hàn kết cấu" /></Form.Item>
				</Flex>
				<Form.List name="requirements">{(fields, { add, remove }) => <>
					{fields.map(f => <Flex key={f.key} gap={8} align="start">
						<Form.Item name={[f.name, 'skillId']} rules={[{ required: true, message: 'Chọn kỹ năng' }]}><Select style={{ width: 220 }} placeholder="Kỹ năng" options={skills.map(s => ({ value: s.id, label: s.name }))} /></Form.Item>
						<Form.Item name={[f.name, 'minLevel']} initialValue={1} rules={[{ required: true }]}><InputNumber min={1} max={5} addonBefore="Cấp ≥" /></Form.Item>
						<Button onClick={() => remove(f.name)}>Bỏ</Button>
					</Flex>)}
					<Button onClick={() => add()} disabled={skills.length === 0} style={{ marginBottom: 12 }}>+ Kỹ năng yêu cầu</Button>
				</>}</Form.List>
				<div><Button type="primary" htmlType="submit" loading={busy}>Thêm dây chuyền</Button></div>
			</Form>
		</OperationCard>
		<OperationCard title="Đặt cấp kỹ năng của nhân viên">
			<Alert type="warning" showIcon style={{ marginBottom: 12 }} title="Lưu sẽ thay toàn bộ cấp kỹ năng của nhân viên này bằng các giá trị dưới đây" description="Kỹ năng không điền sẽ bị xóa khỏi hồ sơ nhân viên. Hệ thống chưa cho đọc cấp hiện tại nên hãy điền đủ." />
			<Form form={levelForm} layout="vertical" onFinish={(v: { employeeId: string; levels?: Record<string, number | null> }) => {
				const levels = Object.fromEntries(Object.entries(v.levels ?? {}).filter(([, lv]) => lv != null)) as Record<string, number>;
				return run(() => rosterApi.setEmployeeSkills(tenantId, v.employeeId, levels), 'Đã lưu cấp kỹ năng', ['roster-risks'], () => levelForm.resetFields());
			}}>
				<Form.Item name="employeeId" label="Nhân viên" rules={[{ required: true }]}><EmployeeSelect tenantId={tenantId} style={{ width: 320 }} /></Form.Item>
				<Flex gap={12} wrap>{skills.map(s => <Form.Item key={s.id} name={['levels', s.id]} label={s.name}><InputNumber min={1} max={5} placeholder="1–5" /></Form.Item>)}</Flex>
				<Button type="primary" htmlType="submit" loading={busy} disabled={skills.length === 0}>Lưu cấp kỹ năng</Button>
			</Form>
		</OperationCard>
		{lines.length === 0 && <Typography.Text type="secondary">Chưa có dây chuyền nào.</Typography.Text>}
	</Flex>;
}
