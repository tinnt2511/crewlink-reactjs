import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthContext';
import { PERMISSIONS } from '../constants/permissions';
import { AffectedRunsInfo } from '../components/AffectedRunsInfo';
import { useActorLabel } from '../hooks/useActorLabel';
import { Alert, App, Button, DatePicker, Flex, Form, Input, Modal, Select, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { attendanceApi, type Punch, type PunchAdjustment } from '../api/operationsApi';
import { getApiErrorMessage } from '../api/errors';
import { OperationCard } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { punchSourceLabel } from '../constants/labels';

const DIRECTION = { IN: 'Vào', OUT: 'Ra' } as const;
const dateTimeFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' });

/**
 * HR nhập/sửa/hủy log chấm công (AT-08). Log gốc không bị xóa: hủy là bản ghi riêng, sửa = hủy + log mới;
 * mọi thao tác bắt buộc lý do và được ghi lại ở lịch sử bên dưới.
 */
export function ManualPunchTab({ tenantId, employeeId, from, to }: { tenantId: string; employeeId?: string; from: string; to: string }) {
	const { message } = App.useApp(); const client = useQueryClient();
	const [editing, setEditing] = useState<{ punch: Punch; kind: 'correct' | 'void' }>();
	const [form] = Form.useForm(); const [editForm] = Form.useForm();
	const punches = useQuery({ queryKey: ['attendance-punches', tenantId, employeeId, from, to], queryFn: () => attendanceApi.punches(tenantId, employeeId!, from, to), enabled: !!employeeId });
	const history = useQuery({ queryKey: ['attendance-adjustments', tenantId, employeeId, from, to], queryFn: () => attendanceApi.adjustments(tenantId, employeeId, from, to) });
	const { hasPermission } = useAuth();
	const canTrace = hasPermission(PERMISSIONS.GRAPH_LINEAGE_QUERY);
	const [lastChange, setLastChange] = useState<{ employeeId: string; date: string; at: number }>();
	const [trace, setTrace] = useState<{ employeeId: string; date: string }>();
	const actorLabel = useActorLabel(tenantId, (history.data ?? []).map(h => h.byUserId));
	const refresh = () => client.invalidateQueries({ predicate: q => String(q.queryKey[0]).startsWith('attendance-') });
	const fail = (e: unknown) => message.error(getApiErrorMessage(e));
	const add = useMutation({
		mutationFn: (v: { direction: 'IN' | 'OUT'; occurredAt: dayjs.Dayjs; reason: string }) => attendanceApi.manualPunch(tenantId, { employeeId: employeeId!, direction: v.direction, occurredAt: v.occurredAt.toISOString(), reason: v.reason }),
		onSuccess: (_d, v) => { message.success('Đã nhập log tay; công ngày đã được tính lại'); setLastChange({ employeeId: employeeId!, date: v.occurredAt.format('YYYY-MM-DD'), at: Date.now() }); form.resetFields(); refresh(); }, onError: fail });
	const change = useMutation({
		mutationFn: async (v: { direction?: 'IN' | 'OUT'; occurredAt?: dayjs.Dayjs; reason: string }) => {
			if (editing!.kind === 'void') await attendanceApi.voidPunch(tenantId, editing!.punch.id, v.reason);
			else await attendanceApi.correctPunch(tenantId, editing!.punch.id, { direction: v.direction, occurredAt: v.occurredAt!.toISOString(), reason: v.reason });
		},
		onSuccess: () => { message.success(editing!.kind === 'void' ? 'Đã hủy log' : 'Đã sửa log'); setLastChange({ employeeId: employeeId!, date: dayjs(editing!.punch.occurredAt).format('YYYY-MM-DD'), at: Date.now() }); setEditing(undefined); editForm.resetFields(); refresh(); }, onError: fail });
	return <Flex vertical gap={16}>
		<Alert type="warning" showIcon title="Log gốc không bị xóa hay sửa. Nhập tay tạo log mới nguồn MANUAL, hủy tạo bản ghi hủy; mọi thao tác bắt buộc lý do, được ghi audit và nhân viên sẽ nhận thông báo. Không thao tác được trên tháng đã chốt." />
		<OperationCard title="Nhập log tay">
			{!employeeId ? <Alert type="info" showIcon title="Chọn nhân viên ở thanh trên để nhập log." /> : <Form form={form} layout="inline" style={{ rowGap: 8 }} onFinish={add.mutate} initialValues={{ direction: 'OUT' }}>
				<Form.Item name="direction" label="Chiều"><Select style={{ width: 90 }} options={[{ value: 'IN', label: 'Vào' }, { value: 'OUT', label: 'Ra' }]} /></Form.Item>
				<Form.Item name="occurredAt" label="Thời điểm" rules={[{ required: true }]}><DatePicker showTime={{ format: 'HH:mm' }} format="DD/MM/YYYY HH:mm" /></Form.Item>
				<Form.Item name="reason" label="Lý do" rules={[{ required: true, min: 5, message: 'Tối thiểu 5 ký tự' }]}><Input style={{ minWidth: 320 }} placeholder="Ví dụ: Quên chấm ra, quản lý xác nhận" /></Form.Item>
				<Button type="primary" htmlType="submit" loading={add.isPending}>Nhập log</Button>
			</Form>}
		</OperationCard>
		{lastChange && canTrace && <AffectedRunsInfo key={lastChange.at} tenantId={tenantId} employeeId={lastChange.employeeId} date={lastChange.date} />}
		{employeeId && <OperationCard title="Log chấm công trong khoảng đã chọn">
			<QueryError error={punches.error} retry={() => punches.refetch()} />
			<Table<Punch> rowKey="id" size="small" dataSource={punches.data ?? []} pagination={{ pageSize: 10 }} columns={[
				{ title: 'Thời điểm', render: (_, p) => dateTimeFormatter.format(new Date(p.occurredAt)) },
				{ title: 'Chiều', render: (_, p) => <Tag>{DIRECTION[p.direction]}</Tag> },
				{ title: 'Nguồn', render: (_, p) => <Tag color={p.source === 'MANUAL' ? 'orange' : undefined}>{punchSourceLabel(p.source)}</Tag> },
				{ title: '', render: (_, p) => <Flex gap={8}><Button size="small" onClick={() => { setEditing({ punch: p, kind: 'correct' }); editForm.setFieldsValue({ direction: p.direction, occurredAt: dayjs(p.occurredAt) }); }}>Sửa</Button><Button size="small" danger onClick={() => setEditing({ punch: p, kind: 'void' })}>Hủy</Button></Flex> },
			]} />
		</OperationCard>}
		<OperationCard title="Lịch sử điều chỉnh">
			<QueryError error={history.error} retry={() => history.refetch()} />
			<Table<PunchAdjustment> rowKey={r => `${r.kind}-${r.punchId}`} size="small" loading={history.isLoading} dataSource={history.data ?? []} pagination={{ pageSize: 10 }} scroll={{ x: 720 }} columns={[
				{ title: 'Khi', render: (_, r) => dateTimeFormatter.format(new Date(r.at)) },
				{ title: 'Loại', render: (_, r) => r.kind === 'MANUAL' ? <Tag color="orange">{r.replacesPunchId ? 'Log thay thế' : 'Nhập tay'}</Tag> : <Tag color="red">Hủy log</Tag> },
				{ title: 'Log', render: (_, r) => `${DIRECTION[r.direction]} ${dateTimeFormatter.format(new Date(r.occurredAt))}` },
				{ title: 'Lý do', dataIndex: 'reason' }, { title: 'Người thực hiện', dataIndex: 'byUserId', render: (id: string | null) => actorLabel(id) },
				...(canTrace ? [{ title: 'Ảnh hưởng lương', render: (_: unknown, r: PunchAdjustment) => <Button size="small" onClick={() => setTrace({ employeeId: r.employeeId, date: dayjs(r.occurredAt).format('YYYY-MM-DD') })}>Kiểm tra</Button> }] : [])]} />
		</OperationCard>
		<Modal open={!!trace} onCancel={() => setTrace(undefined)} footer={null} title="Ảnh hưởng tới kỳ lương" destroyOnHidden>{trace && <AffectedRunsInfo tenantId={tenantId} employeeId={trace.employeeId} date={trace.date} />}</Modal>
		<Modal open={!!editing} onCancel={() => setEditing(undefined)} onOk={() => editForm.submit()} confirmLoading={change.isPending} okButtonProps={{ danger: editing?.kind === 'void' }}
			title={editing?.kind === 'void' ? 'Hủy log chấm công' : 'Sửa log chấm công'}>
			<Form form={editForm} layout="vertical" onFinish={change.mutate}>
				{editing?.kind === 'correct' && <><Form.Item name="direction" label="Chiều"><Select options={[{ value: 'IN', label: 'Vào' }, { value: 'OUT', label: 'Ra' }]} /></Form.Item>
					<Form.Item name="occurredAt" label="Thời điểm mới" rules={[{ required: true }]}><DatePicker showTime={{ format: 'HH:mm' }} format="DD/MM/YYYY HH:mm" /></Form.Item></>}
				<Form.Item name="reason" label="Lý do (bắt buộc)" rules={[{ required: true, min: 5, message: 'Tối thiểu 5 ký tự' }]}><Input.TextArea rows={3} /></Form.Item>
			</Form>
		</Modal>
	</Flex>;
}
