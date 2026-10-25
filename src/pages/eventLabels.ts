import dayjs, { type Dayjs } from 'dayjs';
import type { EventAudience, EventType, RsvpStatus } from '../api/eventApi';

export const EVENT_TYPE: Record<EventType, { label: string; color: string }> = {
	MEETING: { label: 'Họp', color: 'blue' }, ACTIVITY: { label: 'Hoạt động', color: 'green' }, TRAINING: { label: 'Đào tạo', color: 'purple' },
};
export const AUDIENCE: Record<EventAudience, string> = { GROUP: 'Cả nhóm', INVITED: 'Chỉ người được mời', COMPANY: 'Toàn công ty' };
export const RSVP: Record<RsvpStatus, { label: string; color: string }> = {
	GOING: { label: 'Tham dự', color: 'green' }, MAYBE: { label: 'Có thể', color: 'gold' }, DECLINED: { label: 'Không tham dự', color: 'default' },
};
export const REMINDERS = [
	{ value: 0, label: 'Đúng giờ bắt đầu' }, { value: 15, label: '15 phút trước' }, { value: 30, label: '30 phút trước' },
	{ value: 60, label: '1 giờ trước' }, { value: 1440, label: '1 ngày trước' },
];

export type RepeatFreq = 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type RepeatEnd = 'COUNT' | 'UNTIL';
const UNIT: Record<Exclude<RepeatFreq, 'NONE'>, string> = { DAILY: 'ngày', WEEKLY: 'tuần', MONTHLY: 'tháng' };
const EVERY: Record<Exclude<RepeatFreq, 'NONE'>, string> = { DAILY: 'hằng ngày', WEEKLY: 'hằng tuần', MONTHLY: 'hằng tháng' };

export interface ParsedRule { freq: Exclude<RepeatFreq, 'NONE'>; interval: number; count?: number; until?: Dayjs }

/** Đọc lại quy tắc lặp backend lưu (tập con RRULE: FREQ, INTERVAL, COUNT, UNTIL=yyyyMMdd). */
export function parseRule(rule: string | null | undefined): ParsedRule | null {
	if (!rule) return null;
	const parts = Object.fromEntries(rule.split(';').map(p => p.split('=') as [string, string]));
	const freq = parts.FREQ as ParsedRule['freq'];
	if (!UNIT[freq]) return null;
	const until = parts.UNTIL ? dayjs(`${parts.UNTIL.slice(0, 4)}-${parts.UNTIL.slice(4, 6)}-${parts.UNTIL.slice(6, 8)}`) : undefined;
	return { freq, interval: Number(parts.INTERVAL ?? 1), count: parts.COUNT ? Number(parts.COUNT) : undefined, until };
}

export function buildRule(freq: RepeatFreq, interval: number, end: RepeatEnd, count?: number, until?: Dayjs): string | undefined {
	if (freq === 'NONE') return undefined;
	const every = interval > 1 ? `;INTERVAL=${interval}` : '';
	return end === 'COUNT' ? `FREQ=${freq}${every};COUNT=${count ?? 1}` : `FREQ=${freq}${every};UNTIL=${(until ?? dayjs()).format('YYYYMMDD')}`;
}

export function ruleLabel(rule: string | null | undefined): string {
	const parsed = parseRule(rule);
	if (!parsed) return 'Không lặp';
	const every = parsed.interval > 1 ? `mỗi ${parsed.interval} ${UNIT[parsed.freq]}` : EVERY[parsed.freq];
	const end = parsed.count ? `, ${parsed.count} buổi` : parsed.until ? `, đến ${parsed.until.format('DD/MM/YYYY')}` : '';
	return `Lặp ${every}${end}`;
}

export const fmtTime = (value: string) => dayjs(value).format('HH:mm');
export const fmtRange = (start: string, end: string) => {
	const s = dayjs(start); const e = dayjs(end);
	return s.isSame(e, 'day') ? `${s.format('HH:mm')}–${e.format('HH:mm')} · ${s.format('DD/MM/YYYY')}` : `${s.format('HH:mm DD/MM')} → ${e.format('HH:mm DD/MM/YYYY')}`;
};
