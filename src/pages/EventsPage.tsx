import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Badge, Button, Calendar, Empty, Flex, Segmented, Space, Tag, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { eventApi, type CalendarEventDetail, type Occurrence, type RsvpStatus } from '../api/eventApi';
import { getApiErrorMessage } from '../api/errors';
import { groupApi } from '../api/groupApi';
import { useAuth } from '../auth/AuthContext';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { PERMISSIONS } from '../constants/permissions';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { COLORS } from '../theme/colors';
import { EventDetailDrawer } from './EventDetailDrawer';
import { EventFormModal } from './EventFormModal';
import { EventSuggestions } from './EventSuggestions';
import { EventWeekView } from './EventWeekView';
import { AUDIENCE, EVENT_TYPE, RSVP, fmtRange, fmtTime } from './eventLabels';
import { continuesFromBefore, dayKey, groupByDay, weekStartOf } from './eventLayout';

type View = 'month' | 'week';
/** `?date=YYYY-MM-DD` (từ trang Nhóm hoặc liên kết) mở lịch ở đúng ngày. */
const parseDate = (value: string | null) => { const d = value ? dayjs(value) : null; return d?.isValid() ? d : null; };

export function EventsPage() {
	const { hasPermission } = useAuth();
	const { message } = App.useApp();
	const client = useQueryClient();
	const operation = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [searchParams] = useSearchParams();
	const dateParam = searchParams.get('date');
	const [selectedDate, setSelectedDate] = useState<Dayjs>(() => parseDate(dateParam) ?? dayjs());
	const [lastDateParam, setLastDateParam] = useState(dateParam);
	if (dateParam !== lastDateParam) {
		setLastDateParam(dateParam);
		const d = parseDate(dateParam);
		if (d) setSelectedDate(d);
	}
	const [view, setView] = useState<View>('month');
	const weekStart = weekStartOf(selectedDate);
	const [opened, setOpened] = useState<Occurrence>();
	const [editing, setEditing] = useState<CalendarEventDetail | 'new'>();
	const [busy, setBusy] = useState(false);

	// Lấy cả tháng đang xem cộng 1 tuần hai đầu để các ô ngày của tháng trước/sau trên lưới cũng có dữ liệu
	// (tuần chứa ngày đang chọn luôn nằm trong khoảng này, nên chế độ tuần dùng chung dữ liệu).
	const from = selectedDate.startOf('month').subtract(7, 'day').toISOString();
	const to = selectedDate.endOf('month').add(7, 'day').toISOString();
	const calendar = useQuery({
		queryKey: ['event-calendar', tenantId, from, to], queryFn: () => eventApi.calendar(tenantId!, from, to),
		enabled: !!tenantId, retry: false,
	});

	// Nhóm mình là chủ nhóm/quản trị nhóm: chỉ ở các nhóm này mới tạo được sự kiện của nhóm.
	const myGroups = useQuery({
		queryKey: ['groups', tenantId, 'mine', ''], queryFn: () => groupApi.mine(tenantId!),
		enabled: !!tenantId && hasPermission(PERMISSIONS.GROUP_READ), retry: false,
	});
	const memberships = useQueries({
		queries: (myGroups.data ?? []).map(g => ({
			queryKey: ['group-membership', tenantId, g.id], queryFn: () => groupApi.membership(tenantId!, g.id), enabled: !!tenantId,
		})),
	});
	const managedGroups = (myGroups.data ?? []).filter((_, i) => {
		const role = memberships[i]?.data?.role;
		return role === 'OWNER' || role === 'ADMIN';
	});
	const canCompany = hasPermission(PERMISSIONS.EVENT_COMPANY_MANAGE);
	const canCreate = canCompany || managedGroups.length > 0;

	// Sự kiện kéo dài nhiều ngày có mặt ở mọi ngày nó đi qua.
	const byDay = useMemo(() => groupByDay(calendar.data ?? []), [calendar.data]);
	const dayItems = byDay.get(dayKey(selectedDate)) ?? [];

	async function answer(o: Occurrence, status: RsvpStatus) {
		setBusy(true);
		try {
			const result = await eventApi.rsvp(tenantId!, o.eventId, o.occurrenceKey, status);
			message.success(`Đã trả lời: ${RSVP[status].label}`);
			if (result.conflicts.length)
				message.warning(`Trùng giờ với: ${result.conflicts.map(c => `${c.title} (${fmtTime(c.startAt)})`).join(', ')}`, 6);
			await Promise.all([client.invalidateQueries({ queryKey: ['event-calendar'] }), client.invalidateQueries({ queryKey: ['event-attendees'] }),
				client.invalidateQueries({ queryKey: ['event-suggestions'] }), client.invalidateQueries({ queryKey: ['co-attendees'] })]);
		} catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}

	async function saved() {
		setEditing(undefined);
		setOpened(undefined);
		await Promise.all([client.invalidateQueries({ queryKey: ['event-calendar'] }), client.invalidateQueries({ queryKey: ['event'] }),
			client.invalidateQueries({ queryKey: ['event-suggestions'] })]);
	}

	return <>
		<OperationHeader eyebrow="LỊCH" title="Lịch sự kiện" description="Lịch họp, hoạt động và đào tạo của các nhóm bạn tham gia và của toàn công ty."
			actions={canCreate ? <Button type="primary" disabled={!tenantId} onClick={() => setEditing('new')}>+ Tạo sự kiện</Button> : undefined} />
		<TenantPicker value={tenantId} onChange={setTenantId} options={operation.tenantOptions} error={operation.error} />
		<QueryError error={calendar.error} retry={() => calendar.refetch()} />
		<Flex gap={16} align="flex-start" wrap>
			<div style={{ flex: '1 1 560px', minWidth: 320 }}>
				<OperationCard>
					<Flex justify="space-between" align="center" gap={8} wrap style={{ marginBottom: 8 }}>
						<Segmented<View> value={view} onChange={setView} options={[{ label: 'Tháng', value: 'month' }, { label: 'Tuần', value: 'week' }]} />
						{view === 'week' && <Space size={4} wrap>
							<Button size="small" onClick={() => setSelectedDate(selectedDate.subtract(7, 'day'))}>‹ Tuần trước</Button>
							<Button size="small" onClick={() => setSelectedDate(dayjs())}>Hôm nay</Button>
							<Button size="small" onClick={() => setSelectedDate(selectedDate.add(7, 'day'))}>Tuần sau ›</Button>
							<Typography.Text strong>{weekStart.format('DD/MM')} – {weekStart.add(6, 'day').format('DD/MM/YYYY')}</Typography.Text>
						</Space>}
					</Flex>
					{view === 'week'
						? <EventWeekView weekStart={weekStart} byDay={byDay} selectedDate={selectedDate} onSelectDay={setSelectedDate} onOpen={setOpened} />
						: <Calendar value={selectedDate} onSelect={d => setSelectedDate(d)} onPanelChange={d => setSelectedDate(d)}
							cellRender={(date, info) => {
								if (info.type !== 'date') return info.originNode;
								const items = byDay.get(dayKey(date)) ?? [];
								return <div>
									{items.slice(0, 3).map(o => <div key={o.eventId + o.occurrenceKey}
										style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: COLORS.text.secondary }}>
										<Badge color={EVENT_TYPE[o.type].color} /> {continuesFromBefore(o, date) ? '↳' : fmtTime(o.startAt)} {o.title}
									</div>)}
									{items.length > 3 && <Typography.Text type="secondary" style={{ fontSize: 12 }}>+{items.length - 3} sự kiện</Typography.Text>}
								</div>;
							}} />}
				</OperationCard>
			</div>
			<Flex vertical gap={16} style={{ flex: '0 1 380px', minWidth: 300 }}>
				<OperationCard title={`Ngày ${selectedDate.format('DD/MM/YYYY')}`}>
					{calendar.isLoading && <div className="loading-line">Đang tải lịch…</div>}
					{!calendar.isLoading && !dayItems.length && <Empty description="Không có sự kiện trong ngày này" />}
					<Space orientation="vertical" size={12} style={{ width: '100%' }}>
						{dayItems.map(o => {
							const ended = dayjs(o.endAt).isBefore(dayjs());
							const full = o.maxAttendees != null && o.goingCount >= o.maxAttendees && o.myRsvp !== 'GOING';
							return <div key={o.eventId + o.occurrenceKey} style={{ border: `1px solid ${COLORS.border.default}`, borderRadius: COLORS.radius.md, padding: 12 }}>
								<Flex justify="space-between" gap={8} align="baseline">
									<Typography.Link strong onClick={() => setOpened(o)}>{o.title}</Typography.Link>
									<Typography.Text type="secondary" style={{ whiteSpace: 'nowrap' }}>
										{dayjs(o.startAt).isSame(dayjs(o.endAt).subtract(1, 'millisecond'), 'day') ? `${fmtTime(o.startAt)}–${fmtTime(o.endAt)}` : fmtRange(o.startAt, o.endAt)}
									</Typography.Text>
								</Flex>
								<Space size={4} wrap style={{ margin: '6px 0' }}>
									<Tag color={EVENT_TYPE[o.type].color}>{EVENT_TYPE[o.type].label}</Tag>
									<Tag>{o.groupName ?? AUDIENCE[o.audience]}</Tag>
									{o.audience === 'INVITED' && <Tag>Được mời</Tag>}
									{o.recurring && <Tag>Lặp lại</Tag>}
									{o.moved && <Tag color="orange">Đã dời giờ</Tag>}
									{o.checkedIn && <Tag color="green">Đã điểm danh</Tag>}
								</Space>
								{(o.location || o.onlineLink) && <div style={{ fontSize: 13, color: COLORS.text.secondary }}>
									{o.location}{o.location && o.onlineLink ? ' · ' : ''}
									{o.onlineLink && <a href={o.onlineLink} target="_blank" rel="noreferrer">Link họp</a>}
								</div>}
								<div style={{ fontSize: 13, color: COLORS.text.secondary, marginBottom: 8 }}>
									{o.maxAttendees ? `${o.goingCount}/${o.maxAttendees} người tham dự` : `${o.goingCount} người tham dự`}
								</div>
								{ended
									? <Typography.Text type="secondary">Buổi này đã kết thúc{o.myRsvp ? ` · bạn đã trả lời "${RSVP[o.myRsvp].label}"` : ''}</Typography.Text>
									: <Space size={4} wrap>
										{(Object.keys(RSVP) as RsvpStatus[]).map(status => <Button key={status} size="small"
											type={o.myRsvp === status ? 'primary' : 'default'} disabled={busy || (status === 'GOING' && full)}
											onClick={() => answer(o, status)}>{RSVP[status].label}</Button>)}
										{full && <Typography.Text type="secondary">Đã đủ người</Typography.Text>}
									</Space>}
							</div>;
						})}
					</Space>
				</OperationCard>
				{tenantId && <EventSuggestions tenantId={tenantId} onOpen={startAt => setSelectedDate(dayjs(startAt))} />}
			</Flex>
		</Flex>

		{tenantId && <EventDetailDrawer tenantId={tenantId} occurrence={opened} onClose={() => setOpened(undefined)}
			onEdit={detail => setEditing(detail)} />}
		{tenantId && editing && <EventFormModal tenantId={tenantId} initial={editing === 'new' ? undefined : editing} defaultDate={selectedDate}
			managedGroups={managedGroups} canCompany={canCompany} onClose={() => setEditing(undefined)} onSaved={saved} />}
	</>;
}
