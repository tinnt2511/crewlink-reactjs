import { httpClient } from './httpClient';
import type { EventAudience, EventType } from './eventApi';
import type { GroupType } from './groupApi';

/** UNIT: cùng đơn vị · GROUP: cùng nhóm khác · EVENT: hay cùng tham dự · POPULAR: nhóm đông người · UPCOMING: sắp diễn ra. */
export type SuggestionReason = 'UNIT' | 'GROUP' | 'EVENT' | 'POPULAR' | 'UPCOMING';

export interface GroupSuggestion {
	groupId: string; name: string; description: string | null; type: GroupType; memberCount: number;
	knownCount: number; knownNames: string[]; reasons: SuggestionReason[];
}
export interface EventSuggestion {
	eventId: string; occurrenceKey: string; startAt: string; endAt: string; title: string; type: EventType; audience: EventAudience;
	groupName: string | null; goingCount: number; maxAttendees: number | null; knownCount: number; knownNames: string[]; reasons: SuggestionReason[];
}
export interface CoAttendee { employeeId: string; fullName: string; sharedEvents: number }

const base = (t: string) => `/graph/tenants/${t}/me`;

/** Gợi ý cho chính người đăng nhập, tính từ đồ thị quan hệ (Neo4j). */
export const socialApi = {
	groupSuggestions: async (t: string, limit = 5) =>
		(await httpClient.get<GroupSuggestion[]>(`${base(t)}/group-suggestions`, { params: { limit } })).data,
	eventSuggestions: async (t: string, limit = 5) =>
		(await httpClient.get<EventSuggestion[]>(`${base(t)}/event-suggestions`, { params: { limit } })).data,
	coAttendees: async (t: string, limit = 8) =>
		(await httpClient.get<CoAttendee[]>(`${base(t)}/co-attendees`, { params: { limit } })).data,
};

const REASON_TEXT: Partial<Record<SuggestionReason, string>> = { UNIT: 'cùng đơn vị', GROUP: 'cùng nhóm', EVENT: 'hay cùng tham dự' };

/** "Có Trần Bình, Lê Chi và 2 người khác bạn quen (cùng nhóm, cùng đơn vị)". */
export function knownText(knownNames: string[], knownCount: number, reasons: SuggestionReason[], verb: string): string {
	const others = knownCount - knownNames.length;
	const who = knownNames.length
		? knownNames.join(', ') + (others > 0 ? ` và ${others} người quen khác` : '')
		: `${knownCount} người bạn quen`;
	const why = reasons.map(r => REASON_TEXT[r]).filter(Boolean).join(', ');
	return `${who} ${verb}${why ? ` (${why})` : ''}`;
}
