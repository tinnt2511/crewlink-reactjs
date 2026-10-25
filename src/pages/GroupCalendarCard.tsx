import { useQuery } from '@tanstack/react-query';
import { Empty, Flex, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { eventApi } from '../api/eventApi';
import { OperationCard } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import { EVENT_TYPE, RSVP, fmtRange } from './eventLabels';

/** Các buổi của nhóm trong 30 ngày tới; bấm vào một buổi để mở Lịch sự kiện ở đúng ngày. Chỉ hiện cho thành viên nhóm. */
export function GroupCalendarCard({ tenantId, groupId }: { tenantId: string; groupId: string }) {
	const navigate = useNavigate();
	// Mốc theo giờ để query key ổn định giữa các lần render.
	const from = dayjs().startOf('hour');
	const to = from.add(30, 'day');
	const calendar = useQuery({
		queryKey: ['group-calendar', tenantId, groupId, from.toISOString()],
		queryFn: () => eventApi.groupCalendar(tenantId, groupId, from.toISOString(), to.toISOString()), retry: false,
	});
	const items = (calendar.data ?? []).filter(o => dayjs(o.endAt).isAfter(dayjs()));

	return <OperationCard title="Lịch của nhóm (30 ngày tới)">
		<QueryError error={calendar.error} retry={() => calendar.refetch()} />
		{calendar.isLoading && <div className="loading-line">Đang tải lịch…</div>}
		{!calendar.isLoading && !calendar.error && !items.length && <Empty description="Nhóm chưa có sự kiện nào sắp tới" />}
		{items.map(o => <Flex key={o.eventId + o.occurrenceKey} justify="space-between" align="center" gap={8} wrap
			style={{ padding: '8px 0', borderBottom: `1px solid ${COLORS.border.default}` }}>
			<div style={{ minWidth: 0 }}>
				<Typography.Link strong onClick={() => navigate(`/events?date=${dayjs(o.startAt).format('YYYY-MM-DD')}`)}>{o.title}</Typography.Link>
				<div style={{ fontSize: 13, color: COLORS.text.secondary }}>{fmtRange(o.startAt, o.endAt)}{o.location ? ` · ${o.location}` : ''}</div>
			</div>
			<span>
				<Tag color={EVENT_TYPE[o.type].color}>{EVENT_TYPE[o.type].label}</Tag>
				{o.myRsvp ? <Tag color={RSVP[o.myRsvp].color}>{RSVP[o.myRsvp].label}</Tag> : <Tag>Chưa trả lời</Tag>}
			</span>
		</Flex>)}
	</OperationCard>;
}
