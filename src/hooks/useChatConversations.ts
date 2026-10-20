import { useQuery } from '@tanstack/react-query';

import { chatApi } from '../api/chatApi';
import { useAuth } from '../auth/AuthContext';

export const CHAT_CONVERSATIONS_KEY = ['chat', 'conversations'] as const;

export function chatMessagesKey(conversationId: string) {
	return ['chat', 'messages', conversationId] as const;
}

/**
 * Danh sách hội thoại dùng chung cho sidebar (tổng số chưa đọc) và trang Tin nhắn.
 * Cache được ChatRealtimeProvider cập nhật realtime; hỏi lại định kỳ chỉ để bù khi mất kết nối WebSocket.
 */
export function useChatConversations() {
	const { isAuthenticated } = useAuth();
	return useQuery({
		queryKey: CHAT_CONVERSATIONS_KEY,
		queryFn: chatApi.listConversations,
		// Chat không phân quyền theo role: mọi tài khoản đăng nhập đều dùng được.
		enabled: isAuthenticated,
		refetchInterval: 30_000,
		refetchOnWindowFocus: true,
	});
}
