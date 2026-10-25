import { httpClient } from './httpClient';

export type EventType = 'MEETING' | 'ACTIVITY' | 'TRAINING';
export type EventAudience = 'GROUP' | 'INVITED' | 'COMPANY';
export type RsvpStatus = 'GOING' | 'MAYBE' | 'DECLINED';

/** Một buổi trên lịch; `occurrenceKey` là giờ bắt đầu gốc, gửi lại khi trả lời / dời / huỷ buổi. */
export interface Occurrence {
	eventId: string; occurrenceKey: string; startAt: string; endAt: string; title: string; type: EventType; audience: EventAudience;
	groupId: string | null; groupName: string | null; location: string | null; onlineLink: string | null; recurring: boolean; moved: boolean;
	myRsvp: RsvpStatus | null; checkedIn: boolean; goingCount: number; maxAttendees: number | null; canManage: boolean;
}
export interface CalendarEventDetail {
	id: string; groupId: string | null; groupName: string | null; audience: EventAudience; title: string; description: string | null;
	type: EventType; startAt: string; endAt: string; location: string | null; onlineLink: string | null; recurrenceRule: string | null;
	maxAttendees: number | null; reminderMinutes: number | null; status: 'SCHEDULED' | 'CANCELLED'; createdBy: string;
	inviteeIds: string[]; canManage: boolean;
}
export interface EventInput {
	title: string; description?: string; type: EventType; audience: EventAudience; groupId?: string; startAt: string; endAt: string;
	location?: string; onlineLink?: string; recurrenceRule?: string; maxAttendees?: number; reminderMinutes?: number; inviteeIds?: string[];
}
/** `code`: mã nhân viên (dùng khi xuất danh sách). */
export interface Attendee { employeeId: string; code: string | null; fullName: string | null; status: RsvpStatus; checkedIn: boolean }
/** `conflicts`: các buổi khác bạn đã nhận tham dự trùng giờ (chỉ cảnh báo). */
export interface RsvpResult { status: RsvpStatus; conflicts: Occurrence[] }

const base = (t: string) => `/events/tenants/${t}`;

export const eventApi = {
	calendar: async (t: string, from: string, to: string) =>
		(await httpClient.get<Occurrence[]>(`${base(t)}/calendar`, { params: { from, to } })).data,
	/** Lịch của một nhóm (chỉ thành viên nhóm xem được). */
	groupCalendar: async (t: string, groupId: string, from: string, to: string) =>
		(await httpClient.get<Occurrence[]>(`${base(t)}/groups/${groupId}/calendar`, { params: { from, to } })).data,
	get: async (t: string, id: string) => (await httpClient.get<CalendarEventDetail>(`${base(t)}/events/${id}`)).data,
	create: async (t: string, body: EventInput) => (await httpClient.post<CalendarEventDetail>(`${base(t)}/events`, body)).data,
	update: async (t: string, id: string, body: EventInput) => (await httpClient.put<CalendarEventDetail>(`${base(t)}/events/${id}`, body)).data,
	cancel: async (t: string, id: string) => { await httpClient.delete(`${base(t)}/events/${id}`); },
	changeOccurrence: async (t: string, id: string, body: { originalStart: string; cancelled: boolean; newStart?: string; newEnd?: string }) => {
		await httpClient.put(`${base(t)}/events/${id}/occurrences`, body);
	},
	rsvp: async (t: string, id: string, occurrenceKey: string, status: RsvpStatus) =>
		(await httpClient.put<RsvpResult>(`${base(t)}/events/${id}/rsvp`, { occurrenceKey, status })).data,
	attendees: async (t: string, id: string, occurrence: string) =>
		(await httpClient.get<Attendee[]>(`${base(t)}/events/${id}/attendees`, { params: { occurrence } })).data,
	attendance: async (t: string, id: string, occurrenceKey: string, employeeId: string, present: boolean) =>
		(await httpClient.put<Attendee>(`${base(t)}/events/${id}/attendance`, { occurrenceKey, employeeId, present })).data,
};
