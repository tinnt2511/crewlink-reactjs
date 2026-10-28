import { useQuery } from '@tanstack/react-query';
import { App, DatePicker, Flex, Form, Input, InputNumber, Modal, Select, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';
import { eventApi, type CalendarEventDetail, type EventAudience, type EventInput, type EventType } from '../api/eventApi';
import { getApiErrorMessage } from '../api/errors';
import { groupApi, type Group } from '../api/groupApi';
import { AUDIENCE, EVENT_TYPE, REMINDERS, buildRule, parseRule, type RepeatEnd, type RepeatFreq } from './eventLabels';

interface FormValues {
	title: string; description?: string; type: EventType; audience: EventAudience; groupId?: string; inviteeIds?: string[];
	range: [Dayjs, Dayjs]; location?: string; onlineLink?: string; maxAttendees?: number | null; reminderMinutes?: number | null;
	repeat: RepeatFreq; interval?: number; repeatEnd: RepeatEnd; count?: number; until?: Dayjs;
}

/** Tạo mới hoặc sửa cả chuỗi. Khi sửa, đối tượng và nhóm tổ chức giữ nguyên (backend không cho đổi). */
export function EventFormModal({ tenantId, initial, defaultDate, managedGroups, canCompany, onClose, onSaved }: {
	tenantId: string; initial?: CalendarEventDetail; defaultDate: Dayjs; managedGroups: Group[]; canCompany: boolean;
	onClose: () => void; onSaved: () => void;
}) {
	const { message } = App.useApp();
	const [form] = Form.useForm<FormValues>();
	const [saving, setSaving] = useState(false);
	const editing = !!initial;
	const audience = Form.useWatch('audience', form);
	const groupId = Form.useWatch('groupId', form);
	const repeat = Form.useWatch('repeat', form);
	const repeatEnd = Form.useWatch('repeatEnd', form);

	const members = useQuery({
		queryKey: ['group-members', tenantId, groupId], queryFn: () => groupApi.members(tenantId, groupId!),
		enabled: audience === 'INVITED' && !!groupId, retry: false,
	});

	const audienceOptions = (Object.keys(AUDIENCE) as EventAudience[])
		.filter(a => editing || (a === 'COMPANY' ? canCompany : managedGroups.length > 0))
		.map(value => ({ value, label: AUDIENCE[value] }));
	const groupOptions = editing && initial?.groupId
		? [{ value: initial.groupId, label: initial.groupName ?? 'Nhóm' }]
		: managedGroups.map(g => ({ value: g.id, label: g.name }));

	const rule = parseRule(initial?.recurrenceRule);
	const start = defaultDate.hour(Math.max(dayjs().hour() + 1, 8)).minute(0).second(0);
	const initialValues: Partial<FormValues> = initial
		? {
			title: initial.title, description: initial.description ?? undefined, type: initial.type, audience: initial.audience,
			groupId: initial.groupId ?? undefined, inviteeIds: initial.inviteeIds, range: [dayjs(initial.startAt), dayjs(initial.endAt)],
			location: initial.location ?? undefined, onlineLink: initial.onlineLink ?? undefined, maxAttendees: initial.maxAttendees,
			reminderMinutes: initial.reminderMinutes, repeat: rule?.freq ?? 'NONE', interval: rule?.interval ?? 1,
			repeatEnd: rule?.until ? 'UNTIL' : 'COUNT', count: rule?.count ?? 4, until: rule?.until,
		}
		: {
			type: 'MEETING', audience: managedGroups.length ? 'GROUP' : 'COMPANY', groupId: managedGroups[0]?.id,
			range: [start, start.add(1, 'hour')], repeat: 'NONE', interval: 1, repeatEnd: 'COUNT', count: 4,
		};

	async function save(v: FormValues) {
		const body: EventInput = {
			title: v.title, description: v.description || undefined, type: v.type, audience: v.audience,
			groupId: v.audience === 'COMPANY' ? undefined : v.groupId, startAt: v.range[0].toISOString(), endAt: v.range[1].toISOString(),
			location: v.location || undefined, onlineLink: v.onlineLink || undefined,
			recurrenceRule: buildRule(v.repeat, v.interval ?? 1, v.repeatEnd, v.count, v.until),
			maxAttendees: v.maxAttendees ?? undefined, reminderMinutes: v.reminderMinutes ?? undefined,
			inviteeIds: v.audience === 'INVITED' ? v.inviteeIds : undefined,
		};
		setSaving(true);
		try {
			if (initial) await eventApi.update(tenantId, initial.id, body); else await eventApi.create(tenantId, body);
			message.success(initial ? 'Đã lưu sự kiện' : 'Đã tạo sự kiện');
			onSaved();
		} catch (e) { message.error(getApiErrorMessage(e)); } finally { setSaving(false); }
	}

	return <Modal open title={editing ? 'Sửa sự kiện' : 'Tạo sự kiện'} onCancel={onClose} onOk={() => form.submit()} confirmLoading={saving}
		okText={editing ? 'Lưu' : 'Tạo sự kiện'} cancelText="Hủy" destroyOnHidden width={640}>
		<Form form={form} layout="vertical" initialValues={initialValues} onFinish={save}>
			<Form.Item name="title" label="Tiêu đề" rules={[{ required: true, whitespace: true, message: 'Nhập tiêu đề' }]}>
				<Input maxLength={255} placeholder="Ví dụ: Họp giao ban tuần" />
			</Form.Item>
			<Flex gap={12} wrap>
				<Form.Item name="type" label="Loại" style={{ minWidth: 150 }}>
					<Select options={(Object.keys(EVENT_TYPE) as EventType[]).map(value => ({ value, label: EVENT_TYPE[value].label }))} />
				</Form.Item>
				<Form.Item name="audience" label="Ai tham gia" style={{ minWidth: 200, flex: 1 }}
					extra={editing ? 'Không đổi được sau khi tạo.' : undefined}>
					<Select disabled={editing} options={audienceOptions} />
				</Form.Item>
				{audience !== 'COMPANY' && <Form.Item name="groupId" label="Nhóm tổ chức" style={{ minWidth: 200, flex: 1 }}
					rules={[{ required: true, message: 'Chọn nhóm' }]}>
					<Select disabled={editing} options={groupOptions} placeholder="Nhóm bạn quản lý" />
				</Form.Item>}
			</Flex>
			{audience === 'INVITED' && <Form.Item name="inviteeIds" label="Người được mời" rules={[{ required: true, message: 'Chọn ít nhất một người' }]}>
				<Select mode="multiple" showSearch optionFilterProp="label" loading={members.isLoading} placeholder="Chọn thành viên của nhóm"
					options={(members.data ?? []).map(m => ({ value: m.employeeId, label: m.fullName ?? 'Thành viên' }))} />
			</Form.Item>}
			<Form.Item name="range" label="Thời gian" rules={[{ required: true, message: 'Chọn giờ bắt đầu và kết thúc' }, { validator: (_, value?: [Dayjs, Dayjs]) => !editing && value?.[0] && value[0].isBefore(dayjs().subtract(5, 'minute')) ? Promise.reject(new Error('Không tạo được sự kiện trong quá khứ; hãy chọn thời điểm bắt đầu từ bây giờ trở đi')) : Promise.resolve() }]}>
				<DatePicker.RangePicker showTime={{ format: 'HH:mm', minuteStep: 5 }} format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} />
			</Form.Item>
			<Flex gap={12} wrap>
				<Form.Item name="repeat" label="Lặp lại" style={{ minWidth: 150 }}>
					<Select options={[{ value: 'NONE', label: 'Không lặp' }, { value: 'DAILY', label: 'Hằng ngày' }, { value: 'WEEKLY', label: 'Hằng tuần' },
						{ value: 'MONTHLY', label: 'Hằng tháng' }]} />
				</Form.Item>
				{repeat && repeat !== 'NONE' && <>
					<Form.Item name="interval" label="Cách nhau" style={{ width: 110 }}><InputNumber min={1} max={99} style={{ width: '100%' }} /></Form.Item>
					<Form.Item name="repeatEnd" label="Kết thúc" style={{ minWidth: 140 }}>
						<Select options={[{ value: 'COUNT', label: 'Sau số buổi' }, { value: 'UNTIL', label: 'Đến ngày' }]} />
					</Form.Item>
					{repeatEnd === 'UNTIL'
						? <Form.Item name="until" label="Ngày cuối" rules={[{ required: true, message: 'Chọn ngày' }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
						: <Form.Item name="count" label="Số buổi" style={{ width: 110 }} rules={[{ required: true, message: 'Nhập số buổi' }]}>
							<InputNumber min={1} max={500} style={{ width: '100%' }} />
						</Form.Item>}
				</>}
			</Flex>
			<Flex gap={12} wrap>
				<Form.Item name="location" label="Địa điểm" style={{ flex: 1, minWidth: 200 }}><Input maxLength={255} placeholder="Phòng họp A" /></Form.Item>
				<Form.Item name="onlineLink" label="Link họp online" style={{ flex: 1, minWidth: 200 }}><Input maxLength={500} placeholder="https://meet…" /></Form.Item>
			</Flex>
			<Flex gap={12} wrap>
				<Form.Item name="maxAttendees" label="Giới hạn người tham dự" style={{ minWidth: 180 }}>
					<InputNumber min={1} max={10000} placeholder="Không giới hạn" style={{ width: '100%' }} />
				</Form.Item>
				<Form.Item name="reminderMinutes" label="Nhắc lịch" style={{ minWidth: 180 }}>
					<Select allowClear placeholder="Không nhắc" options={REMINDERS} />
				</Form.Item>
			</Flex>
			<Form.Item name="description" label="Mô tả"><Input.TextArea rows={3} maxLength={4000} /></Form.Item>
			{editing && <Typography.Text type="secondary">
				Đổi giờ hoặc cách lặp sẽ xóa các thay đổi riêng từng buổi và các trả lời tham dự từ hôm nay trở đi.
			</Typography.Text>}
		</Form>
	</Modal>;
}
