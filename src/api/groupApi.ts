import { httpClient } from './httpClient';

export type GroupType = 'DEPARTMENT' | 'PROJECT' | 'INTEREST';
export type GroupVisibility = 'PUBLIC' | 'PRIVATE';
export type GroupRole = 'OWNER' | 'ADMIN' | 'MEMBER';
export interface Group {
	id: string; name: string; description: string | null; type: GroupType; visibility: GroupVisibility;
	parentId: string | null; createdBy: string; createdAt: string;
}
export interface GroupMember { employeeId: string; fullName: string | null; role: GroupRole; joinedAt: string }
export interface GroupJoinRequest { id: string; employeeId: string; status: 'PENDING' | 'APPROVED' | 'REJECTED'; createdAt: string }
export interface GroupInput { name: string; description?: string; type: GroupType; visibility: GroupVisibility; parentId?: string }
export interface GroupUpdate { name?: string; description?: string; visibility?: GroupVisibility }
/** Quan hệ của tài khoản đang đăng nhập với nhóm: `role` null nếu chưa vào nhóm. */
export interface MyMembership { role: GroupRole | null; pendingRequestId: string | null }
/** Một nút của cây nhóm; `parentId` null nếu là gốc. */
export interface GroupTreeNode { id: string; name: string; type: GroupType; visibility: GroupVisibility; parentId: string | null; memberCount: number }
/** `joined = false`: nhóm riêng tư, yêu cầu `requestId` đang chờ duyệt. */
export interface JoinResult { joined: boolean; requestId: string | null }

const base = (t: string) => `/groups/tenants/${t}/groups`;

export const groupApi = {
	list: async (t: string, q?: string) => (await httpClient.get<Group[]>(base(t), { params: { q: q || undefined } })).data,
	mine: async (t: string) => (await httpClient.get<Group[]>(`${base(t)}/mine`)).data,
	tree: async (t: string) => (await httpClient.get<GroupTreeNode[]>(`${base(t)}/tree`)).data,
	/** `parentId = null`: đưa nhóm lên gốc. */
	move: async (t: string, id: string, parentId: string | null) => (await httpClient.put<Group>(`${base(t)}/${id}/parent`, { parentId })).data,
	create: async (t: string, body: GroupInput) => (await httpClient.post<Group>(base(t), body)).data,
	update: async (t: string, id: string, body: GroupUpdate) => (await httpClient.put<Group>(`${base(t)}/${id}`, body)).data,
	remove: async (t: string, id: string) => { await httpClient.delete(`${base(t)}/${id}`); },
	join: async (t: string, id: string) => (await httpClient.post<JoinResult>(`${base(t)}/${id}/join`)).data,
	membership: async (t: string, id: string) => (await httpClient.get<MyMembership>(`${base(t)}/${id}/membership`)).data,
	addMember: async (t: string, id: string, employeeId: string) =>
		(await httpClient.post<GroupMember>(`${base(t)}/${id}/members`, { employeeId })).data,
	members: async (t: string, id: string) => (await httpClient.get<GroupMember[]>(`${base(t)}/${id}/members`)).data,
	requests: async (t: string, id: string) => (await httpClient.get<GroupJoinRequest[]>(`${base(t)}/${id}/requests`)).data,
	review: async (t: string, id: string, requestId: string, approve: boolean) =>
		(await httpClient.put<GroupJoinRequest>(`${base(t)}/${id}/requests/${requestId}`, { approve })).data,
	changeRole: async (t: string, id: string, employeeId: string, role: GroupRole) =>
		(await httpClient.put<GroupMember>(`${base(t)}/${id}/members/${employeeId}/role`, { role })).data,
	removeMember: async (t: string, id: string, employeeId: string) => { await httpClient.delete(`${base(t)}/${id}/members/${employeeId}`); },
};
