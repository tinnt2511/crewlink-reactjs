import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useCallback, useState } from 'react';
import type { InfiniteData } from '@tanstack/react-query';

import {
	notificationApi,
	PAGE_SIZE,
	type InboxStatus,
	type NotificationPage,
	type NotificationPreference,
	type NotificationView,
	type UnreadCount,
} from '../api/notificationApi';
import { getApiErrorMessage } from '../api/errors';
import { useCompanyContext, useCompanyState } from './useCompany';

function flattenPages(data: InfiniteData<NotificationPage> | undefined): NotificationView[] {
	if (!data?.pages?.length) return [];
	return data.pages.flatMap((p) => (Array.isArray(p?.items) ? p.items : []));
}

function patchInfiniteList(
	data: InfiniteData<NotificationPage> | undefined,
	mapItem: (item: NotificationView) => NotificationView,
	removeIf?: (item: NotificationView) => boolean,
): InfiniteData<NotificationPage> | undefined {
	if (!data) return data;
	return {
		...data,
		pages: data.pages.map((page) => ({
			...page,
			items: page.items.map(mapItem).filter((item) => !(removeIf?.(item) ?? false)),
		})),
	};
}

export function useNotifications() {
	const { message } = App.useApp();
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);
	const [status, setStatus] = useState<InboxStatus>('ALL');
	const [tenantId] = useCompanyState();
	const companyContext = useCompanyContext().data;
	const tenantName =
		companyContext != null && companyContext.companyId === tenantId
			? (companyContext.companyName ?? undefined)
			: undefined;
	const listKey = ['notifications', 'list', tenantId, status] as const;
	const prefsKey = ['notifications', 'preferences', tenantId] as const;

	const unread = useQuery({
		queryKey: ['notifications', 'unread', tenantId],
		queryFn: () => notificationApi.unreadCount(tenantId!),
		enabled: !!tenantId,
		refetchInterval: 30_000,
		refetchOnWindowFocus: true,
	});

	const list = useInfiniteQuery({
		queryKey: listKey,
		queryFn: ({ pageParam }) => notificationApi.list(tenantId!, status, pageParam, PAGE_SIZE),
		initialPageParam: 0,
		getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
		enabled: open && !!tenantId,
		refetchInterval: open ? 60_000 : false,
		refetchOnWindowFocus: true,
	});

	const prefs = useQuery({
		queryKey: prefsKey,
		queryFn: () => notificationApi.getPreferences(tenantId!),
		enabled: open && !!tenantId,
	});

	const invalidateInbox = useCallback(() => {
		if (!tenantId) return;
		void queryClient.invalidateQueries({ queryKey: ['notifications', 'unread', tenantId] });
		void queryClient.invalidateQueries({ queryKey: ['notifications', 'list', tenantId] });
	}, [queryClient, tenantId]);

	const changeStatus = useCallback((next: InboxStatus) => {
		setStatus(next);
	}, []);

	const savePrefs = useMutation({
		mutationFn: (body: NotificationPreference) => notificationApi.savePreferences(tenantId!, body),
		onMutate: async (body) => {
			if (!tenantId) return;
			await queryClient.cancelQueries({ queryKey: prefsKey });
			const prev = queryClient.getQueryData<NotificationPreference>(prefsKey);
			queryClient.setQueryData(prefsKey, body);
			return { prev };
		},
		onError: (error, _body, ctx) => {
			if (ctx?.prev !== undefined) queryClient.setQueryData(prefsKey, ctx.prev);
			message.error(getApiErrorMessage(error));
		},
		onSuccess: (data) => {
			queryClient.setQueryData(prefsKey, data);
			message.success(data.mailEnabled ? 'Đã bật nhận email thông báo' : 'Đã tắt nhận email thông báo');
		},
	});

	const setMailEnabled = useCallback(
		(mailEnabled: boolean) => {
			const current = prefs.data ?? { inAppEnabled: true, mailEnabled: true, pushEnabled: true };
			savePrefs.mutate({ ...current, mailEnabled });
		},
		[prefs.data, savePrefs],
	);

	const markRead = useMutation({
		mutationFn: (historyId: string) => notificationApi.markRead(tenantId!, historyId),
		onMutate: async (historyId) => {
			if (!tenantId) return;
			await queryClient.cancelQueries({ queryKey: ['notifications', 'unread', tenantId] });
			await queryClient.cancelQueries({ queryKey: ['notifications', 'list', tenantId] });

			const prevUnread = queryClient.getQueryData<UnreadCount>(['notifications', 'unread', tenantId]);
			const prevLists = queryClient.getQueriesData<InfiniteData<NotificationPage>>({
				queryKey: ['notifications', 'list', tenantId],
			});

			const wasUnread = flattenPages(
				queryClient.getQueryData<InfiniteData<NotificationPage>>(listKey),
			).some((n) => n.id === historyId && n.readAt == null);

			if (wasUnread) {
				queryClient.setQueryData<UnreadCount>(['notifications', 'unread', tenantId], (old) =>
					old ? { count: Math.max(0, old.count - 1) } : old,
				);
			}

			const now = new Date().toISOString();
			queryClient.setQueriesData<InfiniteData<NotificationPage>>(
				{ queryKey: ['notifications', 'list', tenantId] },
				(old) =>
					patchInfiniteList(
						old,
						(n) => (n.id === historyId && n.readAt == null ? { ...n, readAt: now } : n),
						status === 'UNREAD' ? (n) => n.id === historyId : undefined,
					),
			);

			return { prevUnread, prevLists };
		},
		onError: (_err, _id, ctx) => {
			if (!tenantId || !ctx) return;
			if (ctx.prevUnread !== undefined) {
				queryClient.setQueryData(['notifications', 'unread', tenantId], ctx.prevUnread);
			}
			for (const [key, data] of ctx.prevLists ?? []) {
				queryClient.setQueryData(key, data);
			}
		},
		onSettled: invalidateInbox,
	});

	const markAllRead = useMutation({
		mutationFn: () => notificationApi.markAllRead(tenantId!),
		onMutate: async () => {
			if (!tenantId) return;
			await queryClient.cancelQueries({ queryKey: ['notifications', 'unread', tenantId] });
			await queryClient.cancelQueries({ queryKey: ['notifications', 'list', tenantId] });

			const prevUnread = queryClient.getQueryData<UnreadCount>(['notifications', 'unread', tenantId]);
			const prevLists = queryClient.getQueriesData<InfiniteData<NotificationPage>>({
				queryKey: ['notifications', 'list', tenantId],
			});

			queryClient.setQueryData<UnreadCount>(['notifications', 'unread', tenantId], { count: 0 });
			const now = new Date().toISOString();
			queryClient.setQueriesData<InfiniteData<NotificationPage>>(
				{ queryKey: ['notifications', 'list', tenantId] },
				(old) =>
					patchInfiniteList(
						old,
						(n) => (n.readAt == null ? { ...n, readAt: now } : n),
						status === 'UNREAD' ? () => true : undefined,
					),
			);

			return { prevUnread, prevLists };
		},
		onError: (_err, _v, ctx) => {
			if (!tenantId || !ctx) return;
			if (ctx.prevUnread !== undefined) {
				queryClient.setQueryData(['notifications', 'unread', tenantId], ctx.prevUnread);
			}
			for (const [key, data] of ctx.prevLists ?? []) {
				queryClient.setQueryData(key, data);
			}
		},
		onSettled: invalidateInbox,
	});

	const items = flattenPages(list.data);
	const hasMore = list.hasNextPage ?? false;
	const unreadCount = unread.data?.count ?? 0;

	return {
		tenantId,
		tenantName,
		open,
		setOpen,
		status,
		changeStatus,
		unreadCount,
		items,
		hasMore,
		listLoading: list.isLoading,
		listFetchingMore: list.isFetchingNextPage,
		listError: list.error,
		refetchList: list.refetch,
		loadMore: () => void list.fetchNextPage(),
		markRead: markRead.mutate,
		markAllRead: markAllRead.mutate,
		markAllPending: markAllRead.isPending,
		mailEnabled: prefs.data?.mailEnabled ?? true,
		setMailEnabled,
		prefsLoading: prefs.isLoading,
		prefsSaving: savePrefs.isPending,
	};
}
