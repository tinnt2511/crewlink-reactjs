import dayjs, { type Dayjs } from 'dayjs';
import type { Occurrence } from '../api/eventApi';

export const dayKey = (d: Dayjs | string) => dayjs(d).format('YYYY-MM-DD');
/** Tuần bắt đầu từ thứ Hai (dayjs mặc định bắt đầu từ Chủ nhật). */
export const weekStartOf = (d: Dayjs) => d.subtract((d.day() + 6) % 7, 'day').startOf('day');
/** Buổi dài nhất 31 ngày (giống backend), nên chặn vòng lặp ở mức này. */
const MAX_DAYS = 32;

/** Gom buổi theo MỌI ngày buổi đó đi qua (sự kiện kéo dài nhiều ngày hiện ở từng ô); giờ kết thúc không tính sang ngày mới. */
export function groupByDay(items: Occurrence[]): Map<string, Occurrence[]> {
	const map = new Map<string, Occurrence[]>();
	for (const o of items) {
		const start = dayjs(o.startAt), end = dayjs(o.endAt);
		const last = end.subtract(1, 'millisecond');
		let day = start.startOf('day');
		for (let i = 0; i < MAX_DAYS && !day.isAfter(last, 'day'); i++, day = day.add(1, 'day'))
			map.set(dayKey(day), [...(map.get(dayKey(day)) ?? []), o]);
	}
	return map;
}

/** Buổi bắt đầu từ ngày trước, hiện như "phần tiếp" ở ngày này. */
export const continuesFromBefore = (o: Occurrence, day: Dayjs) => dayjs(o.startAt).isBefore(day.startOf('day'));

export interface Placed { item: Occurrence; top: number; height: number; lane: number; lanes: number }

/**
 * Xếp các buổi của một ngày vào lưới giờ: phần nằm trong ngày (tính bằng phút từ 0h), buổi chồng giờ chia cột cạnh nhau.
 * Các buổi chồng lên nhau (trực tiếp hoặc bắc cầu) tạo thành một cụm và chia đều chiều ngang của cụm.
 */
export function layoutDay(items: Occurrence[], day: Dayjs): Placed[] {
	const dayStart = day.startOf('day'), dayEnd = dayStart.add(1, 'day');
	const segments = items.map(item => {
		const s = dayjs(item.startAt).isBefore(dayStart) ? dayStart : dayjs(item.startAt);
		const e = dayjs(item.endAt).isAfter(dayEnd) ? dayEnd : dayjs(item.endAt);
		return { item, top: s.diff(dayStart, 'minute'), bottom: Math.max(e.diff(dayStart, 'minute'), s.diff(dayStart, 'minute') + 15) };
	}).sort((a, b) => a.top - b.top || b.bottom - a.bottom);

	const result: Placed[] = [];
	let cluster: Placed[] = [];
	let laneEnds: number[] = [];
	let clusterEnd = -1;
	const flush = () => { cluster.forEach(p => { p.lanes = laneEnds.length; }); result.push(...cluster); cluster = []; laneEnds = []; };
	for (const seg of segments) {
		if (seg.top >= clusterEnd) { flush(); clusterEnd = -1; }
		let lane = laneEnds.findIndex(end => end <= seg.top);
		if (lane < 0) { lane = laneEnds.length; laneEnds.push(seg.bottom); } else laneEnds[lane] = seg.bottom;
		cluster.push({ item: seg.item, top: seg.top, height: seg.bottom - seg.top, lane, lanes: 1 });
		clusterEnd = Math.max(clusterEnd, seg.bottom);
	}
	flush();
	return result;
}
