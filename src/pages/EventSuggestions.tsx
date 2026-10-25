import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Empty, Flex, Space, Tag, Typography } from 'antd';
import { useState } from 'react';
import { eventApi } from '../api/eventApi';
import { getApiErrorMessage } from '../api/errors';
import { knownText, socialApi, type EventSuggestion } from '../api/socialApi';
import { OperationCard } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import { AUDIENCE, EVENT_TYPE, fmtRange } from './eventLabels';

/**
 * EVT-09: sự kiện sắp tới chưa trả lời, xếp theo người quen sẽ tham dự, và những người hay cùng tham dự với mình.
 * {@code onOpen} đưa lịch tới ngày của buổi để xem chi tiết.
 */
export function EventSuggestions({ tenantId, onOpen }: { tenantId: string; onOpen: (startAt: string) => void }) {
	const { message } = App.useApp();
	const client = useQueryClient();
	const [busy, setBusy] = useState<string>();
	const suggestions = useQuery({
		queryKey: ['event-suggestions', tenantId], queryFn: () => socialApi.eventSuggestions(tenantId, 5), retry: false,
	});
	const together = useQuery({ queryKey: ['co-attendees', tenantId], queryFn: () => socialApi.coAttendees(tenantId, 8), retry: false });

	async function going(s: EventSuggestion) {
		setBusy(s.eventId);
		try {
			const result = await eventApi.rsvp(tenantId, s.eventId, s.occurrenceKey, 'GOING');
			message.success(`Đã nhận tham dự: ${s.title}`);
			if (result.conflicts.length) message.warning(`Trùng giờ với: ${result.conflicts.map(c => c.title).join(', ')}`, 6);
			await Promise.all([client.invalidateQueries({ queryKey: ['event-suggestions'] }), client.invalidateQueries({ queryKey: ['event-calendar'] }),
				client.invalidateQueries({ queryKey: ['co-attendees'] })]);
		} catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(undefined); }
	}

	const reason = (s: EventSuggestion) => s.reasons.includes('UPCOMING')
		? `Sắp diễn ra · ${s.goingCount} người đã nhận tham dự`
		: knownText(s.knownNames, s.knownCount, s.reasons, 'sẽ tham dự');

	return <>
		<OperationCard title="Gợi ý cho bạn">
			<QueryError error={suggestions.error} retry={() => suggestions.refetch()} />
			{suggestions.isLoading && <div className="loading-line">Đang tìm sự kiện…</div>}
			{!suggestions.isLoading && !suggestions.error && !suggestions.data?.length
				&& <Empty description="Bạn đã trả lời mọi sự kiện trong 30 ngày tới" />}
			<Space orientation="vertical" size={12} style={{ width: '100%' }}>
				{(suggestions.data ?? []).map(s => {
					const full = s.maxAttendees != null && s.goingCount >= s.maxAttendees;
					return <div key={s.eventId} style={{ border: `1px solid ${COLORS.border.default}`, borderRadius: COLORS.radius.md, padding: 12 }}>
						<Typography.Link strong onClick={() => onOpen(s.startAt)}>{s.title}</Typography.Link>
						<div style={{ fontSize: 13, color: COLORS.text.secondary, margin: '4px 0' }}>{fmtRange(s.startAt, s.endAt)}</div>
						<Space size={4} wrap style={{ marginBottom: 6 }}>
							<Tag color={EVENT_TYPE[s.type].color}>{EVENT_TYPE[s.type].label}</Tag>
							<Tag>{s.groupName ?? AUDIENCE[s.audience]}</Tag>
						</Space>
						<div style={{ fontSize: 13, color: COLORS.text.secondary, marginBottom: 8 }}>{reason(s)}</div>
						<Flex gap={4} wrap>
							<Button size="small" type="primary" loading={busy === s.eventId} disabled={full || (!!busy && busy !== s.eventId)}
								onClick={() => going(s)}>{full ? 'Đã đủ người' : 'Tham dự'}</Button>
							<Button size="small" onClick={() => onOpen(s.startAt)}>Xem trên lịch</Button>
						</Flex>
					</div>;
				})}
			</Space>
		</OperationCard>
		<OperationCard title="Hay cùng tham dự với bạn">
			<QueryError error={together.error} retry={() => together.refetch()} />
			{!together.isLoading && !together.error && !together.data?.length
				&& <Typography.Text type="secondary">Nhận tham dự vài sự kiện, những người hay đi cùng bạn sẽ hiện ở đây.</Typography.Text>}
			<Space size={[4, 8]} wrap>
				{(together.data ?? []).map(p => <Tag key={p.employeeId}>{p.fullName} · {p.sharedEvents} sự kiện</Tag>)}
			</Space>
		</OperationCard>
	</>;
}
