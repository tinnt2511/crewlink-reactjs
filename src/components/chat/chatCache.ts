import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import type { ConversationView, MessagePage, MessageView } from '../../api/chatApi';
import { CHAT_CONVERSATIONS_KEY, chatMessagesKey } from '../../hooks/useChatConversations';

type MessagesData = InfiniteData<MessagePage, string | undefined>;

/** Thêm hoặc thay tin trong cache: khớp theo id, rồi theo clientMsgId của tin đang gửi; không có thì nối vào trang mới nhất. */
export function upsertMessage(queryClient: QueryClient, message: MessageView) {
	queryClient.setQueryData<MessagesData>(chatMessagesKey(message.conversationId), (data) => {
		if (!data) return data;
		let replaced = false;
		const pages = data.pages.map((page) => ({
			...page,
			items: page.items.map((m) => {
				if (replaced) return m;
				if (m.id === message.id || (message.clientMsgId && m.pending !== undefined && m.clientMsgId === message.clientMsgId)) {
					replaced = true;
					return message;
				}
				return m;
			}),
		}));
		if (replaced) return { ...data, pages };
		const [newest, ...older] = pages;
		return { ...data, pages: [{ ...newest, items: [...newest.items, message] }, ...older] };
	});
}

/** Sửa (patch) hoặc xoá (patch = null) tin cục bộ đang gửi theo clientMsgId. */
export function patchLocalMessage(queryClient: QueryClient, conversationId: string, clientMsgId: string, patch: Partial<MessageView> | null) {
	queryClient.setQueryData<MessagesData>(chatMessagesKey(conversationId), (data) => data && {
		...data,
		pages: data.pages.map((page) => ({
			...page,
			items: patch === null
				? page.items.filter((m) => !(m.pending !== undefined && m.clientMsgId === clientMsgId))
				: page.items.map((m) => (m.pending && m.clientMsgId === clientMsgId ? { ...m, ...patch } : m)),
		})),
	});
}

function sortConversations(list: ConversationView[]): ConversationView[] {
	return [...list].sort((a, b) => (b.lastMessageAt ?? '').localeCompare(a.lastMessageAt ?? ''));
}

export function updateConversationCache(queryClient: QueryClient, id: string, fn: (c: ConversationView) => ConversationView) {
	queryClient.setQueryData<ConversationView[]>(CHAT_CONVERSATIONS_KEY, (old) => old && sortConversations(old.map((c) => (c.id === id ? fn(c) : c))));
}

export function findConversation(queryClient: QueryClient, id: string): ConversationView | undefined {
	return queryClient.getQueryData<ConversationView[]>(CHAT_CONVERSATIONS_KEY)?.find((c) => c.id === id);
}
