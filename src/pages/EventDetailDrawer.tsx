import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Checkbox, DatePicker, Descriptions, Drawer, Empty, Modal, Popconfirm, Space, Table, Tag, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';
import { eventApi, type Attendee, type CalendarEventDetail, type Occurrence } from '../api/eventApi';
import { getApiErrorMessage } from '../api/errors';
import { QueryError } from '../components/QueryError';
import { useResponsiveDrawerSize } from '../hooks/useResponsiveDrawerSize';
import { AUDIENCE, EVENT_TYPE, REMINDERS, RSVP, fmtRange, ruleLabel } from './eventLabels';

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
	const eventId = occurrence?.eventId;
	const key = occurrence?.occurrenceKey;

	const detail = useQuery({ queryKey: ['event', tenantId, eventId], queryFn: () => eventApi.get(tenantId, eventId!), enabled: !!eventId, retry: false });
	const attendees = useQuery({
		queryKey: ['event-attendees', tenantId, eventId, key], queryFn: () => eventApi.attendees(tenantId, eventId!, key!),
		enabled: !!eventId && !!key, retry: false,
	});
	const canManage = !!detail.data?.canManage;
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
				<Typography.Title level={5}>Trả lời tham dự buổi này</Typography.Title>
				<QueryError error={attendees.error} retry={() => attendees.refetch()} />
				<Table<Attendee> rowKey="employeeId" size="small" pagination={false} loading={attendees.isLoading} dataSource={attendees.data ?? []}
					locale={{ emptyText: <Empty description="Chưa có ai trả lời" /> }}
					columns={[
						{ title: 'Nhân viên', render: (_, a) => a.fullName ?? 'Nhân viên' },
						{ title: 'Trả lời', render: (_, a) => <Tag color={RSVP[a.status].color}>{RSVP[a.status].label}</Tag> },
						{ title: 'Có mặt', render: (_, a) => canCheckIn
							? <Checkbox checked={a.checkedIn} disabled={busy}
								onChange={e => run(() => eventApi.attendance(tenantId, d.id, occurrence.occurrenceKey, a.employeeId, e.target.checked), 'Đã cập nhật điểm danh')} />
							: a.checkedIn ? <Tag color="green">Có mặt</Tag> : <Typography.Text type="secondary">—</Typography.Text> },
					]} />
				{canManage && !canCheckIn && <Typography.Text type="secondary">Điểm danh được từ 30 phút trước giờ bắt đầu.</Typography.Text>}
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
