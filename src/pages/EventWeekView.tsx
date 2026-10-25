import { Tag, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useRef } from 'react';
import type { Occurrence } from '../api/eventApi';
import { COLORS } from '../theme/colors';
import { EVENT_TYPE, fmtTime } from './eventLabels';
import { dayKey, layoutDay } from './eventLayout';

const HOUR = 44; // chiều cao 1 giờ (px)
const GUTTER = 48;
const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/** Lịch tuần dạng lưới giờ: 7 cột thứ Hai → Chủ nhật, mỗi buổi là một khối theo giờ bắt đầu/kết thúc. */
export function EventWeekView({ weekStart, byDay, selectedDate, onSelectDay, onOpen }: {
	weekStart: Dayjs; byDay: Map<string, Occurrence[]>; selectedDate: Dayjs;
	onSelectDay: (day: Dayjs) => void; onOpen: (o: Occurrence) => void;
}) {
	const scroller = useRef<HTMLDivElement>(null);
	const days = Array.from({ length: 7 }, (_, i) => weekStart.add(i, 'day'));
	const today = dayjs();
	// Mở tuần mới thì cuộn tới 7h sáng, giờ làm việc thường bắt đầu.
	useEffect(() => { if (scroller.current) scroller.current.scrollTop = 7 * HOUR; }, [weekStart]);

	const columns = `${GUTTER}px repeat(7, minmax(88px, 1fr))`;
	return <div style={{ overflowX: 'auto' }}>
		<div style={{ minWidth: GUTTER + 7 * 88 }}>
			<div style={{ display: 'grid', gridTemplateColumns: columns, borderBottom: `1px solid ${COLORS.border.default}` }}>
				<div />
				{days.map(d => {
					const isSelected = d.isSame(selectedDate, 'day'), isToday = d.isSame(today, 'day');
					return <div key={dayKey(d)} onClick={() => onSelectDay(d)} style={{ textAlign: 'center', padding: '6px 0', cursor: 'pointer',
						background: isSelected ? COLORS.primary.light : undefined, borderRadius: COLORS.radius.sm }}>
						<Typography.Text type="secondary" style={{ fontSize: 12 }}>{WEEKDAY[d.day()]}</Typography.Text>
						<div style={{ fontWeight: 600, color: isToday ? COLORS.primary.main : COLORS.text.main }}>{d.format('DD/MM')}</div>
					</div>;
				})}
			</div>
			<div ref={scroller} style={{ height: 560, overflowY: 'auto', position: 'relative' }}>
				<div style={{ display: 'grid', gridTemplateColumns: columns, height: 24 * HOUR, position: 'relative' }}>
					<div>
						{Array.from({ length: 24 }, (_, h) => <div key={h} style={{ height: HOUR, fontSize: 11, color: COLORS.text.muted, textAlign: 'right', paddingRight: 6 }}>
							{h === 0 ? '' : `${String(h).padStart(2, '0')}:00`}
						</div>)}
					</div>
					{days.map(d => <div key={dayKey(d)} onClick={() => onSelectDay(d)} style={{ position: 'relative', borderLeft: `1px solid ${COLORS.border.subtle}`,
						backgroundImage: `repeating-linear-gradient(to bottom, ${COLORS.border.subtle} 0, ${COLORS.border.subtle} 1px, transparent 1px, transparent ${HOUR}px)` }}>
						{layoutDay(byDay.get(dayKey(d)) ?? [], d).map(p => {
							const type = EVENT_TYPE[p.item.type];
							return <Tag key={p.item.eventId + p.item.occurrenceKey} color={type.color}
								onClick={e => { e.stopPropagation(); onOpen(p.item); }}
								style={{ position: 'absolute', top: p.top * HOUR / 60, height: Math.max(p.height * HOUR / 60 - 2, 18),
									left: `calc(${(100 / p.lanes) * p.lane}% + 2px)`, width: `calc(${100 / p.lanes}% - 4px)`, margin: 0,
									overflow: 'hidden', whiteSpace: 'normal', cursor: 'pointer', fontSize: 12, lineHeight: '16px', padding: '2px 4px' }}>
								<div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.item.title}</div>
								{p.height >= 45 && <div>{fmtTime(p.item.startAt)}–{fmtTime(p.item.endAt)}</div>}
							</Tag>;
						})}
					</div>)}
				</div>
			</div>
		</div>
	</div>;
}
