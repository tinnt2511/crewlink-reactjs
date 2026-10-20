import { httpClient } from './httpClient';

export type InboxStatus = 'ALL' | 'UNREAD' | 'READ';

export interface NotificationView {
	id: string;
	templateCode: string;
	title: string;
	body: string;
	data: Record<string, string> | null;
	readAt: string | null;
	processedAt: string;
}

export interface NotificationPage {
	items: NotificationView[];
	page: number;
	size: number;
	hasMore: boolean;
}

export interface UnreadCount {
	count: number;
}

export interface NotificationPreference {
	inAppEnabled: boolean;
	mailEnabled: boolean;
	pushEnabled: boolean;
}

export const PAGE_SIZE = 10;

export const notificationApi = {
	list: async (tenantId: string, status: InboxStatus, page: number, size = PAGE_SIZE): Promise<NotificationPage> => {
		const data = await httpClient
			.get<NotificationPage | NotificationView[]>('/notifications/me', {
				params: { tenantId, status, page, size },
			})
			.then((r) => r.data);

		// BE cũ trả List trần — tránh crash khi FE đã đổi shape NotificationPage
		if (Array.isArray(data)) {
			const filtered =
				status === 'UNREAD'
					? data.filter((n) => n.readAt == null)
					: status === 'READ'
						? data.filter((n) => n.readAt != null)
						: data;
			const start = page * size;
			const items = filtered.slice(start, start + size);
			return { items, page, size, hasMore: start + size < filtered.length };
		}

		return {
			items: Array.isArray(data?.items) ? data.items : [],
			page: data?.page ?? page,
			size: data?.size ?? size,
			hasMore: Boolean(data?.hasMore),
		};
	},

	unreadCount: (tenantId: string) =>
		httpClient.get<UnreadCount>('/notifications/me/unread-count', { params: { tenantId } }).then((r) => r.data),

	markRead: (tenantId: string, historyId: string) =>
		httpClient.post(`/notifications/me/${historyId}/read`, null, { params: { tenantId } }),

	markAllRead: (tenantId: string) =>
		httpClient.post('/notifications/me/read-all', null, { params: { tenantId } }),

	getPreferences: (tenantId: string) =>
		httpClient
			.get<NotificationPreference>('/notifications/me/preferences', { params: { tenantId } })
			.then((r) => r.data),

	savePreferences: (tenantId: string, body: NotificationPreference) =>
		httpClient
			.put<NotificationPreference>('/notifications/me/preferences', body, { params: { tenantId } })
			.then((r) => r.data),
};
