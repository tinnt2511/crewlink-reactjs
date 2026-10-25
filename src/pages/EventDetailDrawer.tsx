import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Checkbox, DatePicker, Descriptions, Drawer, Empty, Flex, Modal, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';
import { eventApi, type Attendee, type CalendarEventDetail, type Occurrence } from '../api/eventApi';
import { getApiErrorMessage } from '../api/errors';
import { groupApi } from '../api/groupApi';
import { EmployeeSelect } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { useResponsiveDrawerSize } from '../hooks/useResponsiveDrawerSize';
import { AUDIENCE, EVENT_TYPE, REMINDERS, RSVP, fmtRange, ruleLabel } from './eventLabels';

/** Tải danh sách trả lời dạng CSV (có BOM để Excel đọc đúng tiếng Việt). */
function downloadAttendees(title: string, start: string, rows: Attendee[]) {
	const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
	const lines = [['Mã NV', 'Họ tên', 'Trả lời', 'Có mặt'],
		...rows.map(a => [a.code ?? '', a.fullName ?? '', RSVP[a.status].label, a.checkedIn ? 'Có' : ''])];
	const csv = '\uFEFF' + lines.map(l => l.map(cell).join(',')).join('\r\n');
	const slug = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
		.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'su-kien';
	const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
	const link = document.createElement('a');
	link.href = url;
	link.download = `tham-du-${slug}-${dayjs(start).format('YYYYMMDD-HHmm')}.csv`;
	link.click();
	URL.revokeObjectURL(url);
}

/** Chi tiết một buổi: thông tin sự kiện, danh sách trả lời, điểm danh và các thao tác của người quản lý. */
export function EventDetailDrawer({ tenantId, occurrence, onClose, onEdit }: {
	tenantId: string; occurrence?: Occurrence; onClose: () => void; onEdit: (detail: CalendarEventDetail) => void;
}) {
	const { message } = App.useApp();
	const client = useQueryClient();
	const drawerSize = useResponsiveDrawerSize('standard');
	const [busy, setBusy] = useState(false);
	const [moving, setMoving] = useState(false);
	const [newRange, setNewRange] = useState<[Dayjs, Dayjs] | null>(null);
	const [walkIn, setWalkIn] = useState<string>();
	const eventId = occurrence?.eventId;
	const key = occurrence?.occurrenceKey;

	const detail = useQuery({ queryKey: ['event', tenantId, eventId], queryFn: () => eventApi.get(tenantId, eventId!), enabled: !!eventId, retry: false });
	const attendees = useQuery({
		queryKey: ['event-attendees', tenantId, eventId, key], queryFn: () => eventApi.attendees(tenantId, eventId!, key!),
		enabled: !!eventId && !!key, retry: false,
	});
	const canManage = !!detail.data?.canManage;
	// Người điểm danh được dù chưa trả lời: thành viên nhóm (cả nhóm), hoặc người được mời và người quản lý nhóm (chỉ người được mời).
	const groupId = detail.data?.groupId;
	const groupMembers = useQuery({
		queryKey: ['group-members', tenantId, groupId], queryFn: () => groupApi.members(tenantId, groupId!),
		enabled: canManage && !!groupId, retry: false,
	});
	const answered = new Set((attendees.data ?? []).map(a => a.employeeId));
	const walkInOptions = (groupMembers.data ?? [])
		.filter(m => detail.data?.audience === 'GROUP' || detail.data?.inviteeIds.includes(m.employeeId) || m.role !== 'MEMBER')
		.filter(m => !answered.has(m.employeeId))
		.map(m => ({ value: m.employeeId, label: m.fullName ?? 'Thành viên' }));
	// Giống backend: chỉ điểm danh từ 30 phút trước giờ bắt đầu.
	const canCheckIn = canManage && !!occurrence && dayjs(occurrence.startAt).subtract(30, 'minute').isBefore(dayjs());

	async function run(task: () => Promise<unknown>, ok: string, done?: () => void) {
		setBusy(true);
		try {
			await task();
			message.success(ok);
			await Promise.all([client.invalidateQueries({ queryKey: ['event-calendar'] }), client.invalidateQueries({ queryKey: ['event'] }),
				client.invalidateQueries({ queryKey: ['event-attendees'] })]);
			done?.();
		} catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}

	const d = detail.data;
	const reminder = d?.reminderMinutes == null ? 'Không nhắc' : REMINDERS.find(r => r.value === d.reminderMinutes)?.label ?? `${d.reminderMinutes} phút trước`;

	return <Drawer open={!!occurrence} onClose={onClose} size={drawerSize} destroyOnHidden title={occurrence?.title}>
		<QueryError error={detail.error} retry={() => detail.refetch()} />
		{occurrence && d && <Space orientation="vertical" size={16} style={{ width: '100%' }}>
			<Space wrap>
				<Tag color={EVENT_TYPE[d.type].color}>{EVENT_TYPE[d.type].label}</Tag>
				<Tag>{AUDIENCE[d.audience]}</Tag>
				{occurrence.moved && <Tag color="orange">Buổi này đã dời giờ</Tag>}
			</Space>
			<Descriptions column={1} size="small" bordered items={[
				{ key: 'time', label: 'Thời gian', children: fmtRange(occurrence.startAt, occurrence.endAt) },
				...(d.groupName ? [{ key: 'group', label: 'Nhóm', children: d.groupName }] : []),
				{ key: 'repeat', label: 'Lặp lại', children: ruleLabel(d.recurrenceRule) },
				{ key: 'place', label: 'Địa điểm', children: d.location ?? '—' },
				...(d.onlineLink ? [{ key: 'link', label: 'Link họp', children: <a href={d.onlineLink} target="_blank" rel="noreferrer">{d.onlineLink}</a> }] : []),
				{ key: 'limit', label: 'Người tham dự', children: d.maxAttendees ? `${occurrence.goingCount}/${d.maxAttendees} chỗ` : `${occurrence.goingCount} người` },
				{ key: 'reminder', label: 'Nhắc lịch', children: reminder },
				...(d.description ? [{ key: 'desc', label: 'Mô tả', children: <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>{d.description}</Typography.Paragraph> }] : []),
			]} />

			{canManage && <Space wrap>
				<Button onClick={() => onEdit(d)}>Sửa sự kiện</Button>
				{d.recurrenceRule && <Button onClick={() => { setNewRange([dayjs(occurrence.startAt), dayjs(occurrence.endAt)]); setMoving(true); }}>Dời buổi này</Button>}
				{d.recurrenceRule && <Popconfirm title="Huỷ riêng buổi này?" description="Các buổi khác vẫn giữ nguyên." okText="Huỷ buổi" cancelText="Không"
					onConfirm={() => run(() => eventApi.changeOccurrence(tenantId, d.id, { originalStart: occurrence.occurrenceKey, cancelled: true }), 'Đã huỷ buổi này', onClose)}>
					<Button>Huỷ buổi này</Button>
				</Popconfirm>}
				<Popconfirm title={d.recurrenceRule ? 'Huỷ tất cả các buổi?' : 'Huỷ sự kiện?'} description="Người đã nhận tham dự sẽ được thông báo."
					okText="Huỷ sự kiện" cancelText="Không" okButtonProps={{ danger: true }}
					onConfirm={() => run(() => eventApi.cancel(tenantId, d.id), 'Đã huỷ sự kiện', onClose)}>
					<Button danger>Huỷ sự kiện</Button>
				</Popconfirm>
			</Space>}

			<div>
				<Flex justify="space-between" align="center" gap={8} style={{ marginBottom: 8 }}>
					<Typography.Title level={5} style={{ margin: 0 }}>Trả lời tham dự buổi này</Typography.Title>
					{canManage && !!attendees.data?.length
						&& <Button size="small" onClick={() => downloadAttendees(d.title, occurrence.startAt, attendees.data!)}>Xuất CSV</Button>}
				</Flex>
				<QueryError error={attendees.error} retry={() => attendees.refetch()} />
				<Table<Attendee> rowKey="employeeId" size="small" pagination={false} loading={attendees.isLoading} dataSource={attendees.data ?? []}
					locale={{ emptyText: <Empty description="Chưa có ai trả lời" /> }}
					columns={[
						{ title: 'Nhân viên', render: (_, a) => <span>{a.fullName ?? 'Nhân viên'}{a.code && <Typography.Text type="secondary"> · {a.code}</Typography.Text>}</span> },
						{ title: 'Trả lời', render: (_, a) => <Tag color={RSVP[a.status].color}>{RSVP[a.status].label}</Tag> },
						{ title: 'Có mặt', render: (_, a) => canCheckIn
							? <Checkbox checked={a.checkedIn} disabled={busy}
								onChange={e => run(() => eventApi.attendance(tenantId, d.id, occurrence.occurrenceKey, a.employeeId, e.target.checked), 'Đã cập nhật điểm danh')} />
							: a.checkedIn ? <Tag color="green">Có mặt</Tag> : <Typography.Text type="secondary">—</Typography.Text> },
					]} />
				{canManage && !canCheckIn && <Typography.Text type="secondary">Điểm danh được từ 30 phút trước giờ bắt đầu.</Typography.Text>}
				{canCheckIn && <Flex gap={8} wrap align="center" style={{ marginTop: 12 }}>
					{d.audience === 'COMPANY'
						? <EmployeeSelect tenantId={tenantId} value={walkIn} onChange={setWalkIn} style={{ flex: 1 }} placeholder="Người có mặt nhưng chưa trả lời" />
						: <Select showSearch optionFilterProp="label" allowClear value={walkIn} onChange={setWalkIn} style={{ flex: 1, minWidth: 220 }}
							loading={groupMembers.isLoading} options={walkInOptions} placeholder="Người có mặt nhưng chưa trả lời"
							notFoundContent="Mọi người trong đối tượng đã có trong danh sách" />}
					<Button disabled={!walkIn || busy} onClick={() => run(() => eventApi.attendance(tenantId, d.id, occurrence.occurrenceKey, walkIn!, true),
						'Đã điểm danh có mặt', () => setWalkIn(undefined))}>Điểm danh có mặt</Button>
				</Flex>}
			</div>
		</Space>}

		<Modal open={moving} title="Dời buổi này" onCancel={() => setMoving(false)} okText="Dời buổi" cancelText="Hủy" confirmLoading={busy}
			okButtonProps={{ disabled: !newRange }} destroyOnHidden
			onOk={() => occurrence && d && newRange && run(() => eventApi.changeOccurrence(tenantId, d.id, {
				originalStart: occurrence.occurrenceKey, cancelled: false, newStart: newRange[0].toISOString(), newEnd: newRange[1].toISOString(),
			}), 'Đã dời buổi', () => { setMoving(false); onClose(); })}>
			<Space orientation="vertical" style={{ width: '100%' }}>
				<DatePicker.RangePicker showTime={{ format: 'HH:mm', minuteStep: 5 }} format="DD/MM/YYYY HH:mm" style={{ width: '100%' }}
					value={newRange} onChange={v => setNewRange(v && v[0] && v[1] ? [v[0], v[1]] : null)} />
				<Typography.Text type="secondary">Chỉ buổi này đổi giờ; trả lời tham dự của buổi vẫn được giữ.</Typography.Text>
			</Space>
		</Modal>
	</Drawer>;
}
