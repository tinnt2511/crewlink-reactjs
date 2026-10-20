import { MessageOutlined } from '@ant-design/icons';
import { useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import { chatApi, type MessageView } from '../../api/chatApi';
import { useAuth } from '../../auth/AuthContext';
import { CHAT_CONVERSATIONS_KEY, chatMessagesKey } from '../../hooks/useChatConversations';
import { ChatRealtimeContext, type ChatRealtimeValue } from '../../hooks/useChatRealtime';
import { useChatSocket } from '../../hooks/useChatSocket';
import { isWebPushActive } from '../../lib/webPush';
import { COLORS } from '../../theme/colors';
import { findConversation, updateConversationCache, upsertMessage } from './chatCache';
import { messageText } from './chatFormat';

/** Không nhận được "typing: false" (mất mạng, đóng tab) thì tự tắt "đang nhập..." sau khoảng này. */
const TYPING_EXPIRE_MS = 6000;
/** Gửi qua WebSocket mà quá thời gian này chưa có xác nhận thì coi như thất bại. */
const SEND_TIMEOUT_MS = 15000;
const PREVIEW_LENGTH = 120;

function preview(content: string | null): string {
	const oneLine = (content ?? '').replace(/\s+/g, ' ').trim();
	return oneLine.length <= PREVIEW_LENGTH ? oneLine : `${oneLine.slice(0, PREVIEW_LENGTH - 1)}…`;
}

/**
 * Giữ một kết nối STOMP cho cả phiên đăng nhập (đặt trong layout), để ở trang nào cũng nhận tin mới:
 * cập nhật cache hội thoại/tin nhắn, số chưa đọc ở sidebar và bật thông báo cho tin đến.
 */
export function ChatRealtimeProvider({ children }: { children: ReactNode }) {
	const { user } = useAuth();
	const meId = user?.id;
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const { message, notification } = App.useApp();

	const activeRef = useRef<string | undefined>(undefined);
	const [typingIds, setTypingIds] = useState<Set<string>>(new Set());
	const typingTimersRef = useRef(new Map<string, number>());
	const sendTimersRef = useRef(new Map<string, number>());
	const hasConnectedRef = useRef(false);

	const setTyping = useCallback(function setTyping(conversationId: string, typing: boolean) {
		const timers = typingTimersRef.current;
		window.clearTimeout(timers.get(conversationId));
		timers.delete(conversationId);
		if (typing) timers.set(conversationId, window.setTimeout(() => setTyping(conversationId, false), TYPING_EXPIRE_MS));
		setTypingIds((prev) => {
			if (prev.has(conversationId) === typing) return prev;
			const next = new Set(prev);
			if (typing) next.add(conversationId); else next.delete(conversationId);
			return next;
		});
	}, []);

	useEffect(() => {
		const typingTimers = typingTimersRef.current;
		const sendTimers = sendTimersRef.current;
		return () => {
			typingTimers.forEach((t) => window.clearTimeout(t));
			sendTimers.forEach((t) => window.clearTimeout(t));
		};
	}, []);

	const isViewing = (conversationId: string) =>
		activeRef.current === conversationId && document.visibilityState === 'visible';

	/** Tab đang nhìn: toast trong trang. Tab ẩn: thông báo của hệ điều hành (nếu đã cho phép). */
	const notifyIncoming = async (m: MessageView) => {
		let conversation = findConversation(queryClient, m.conversationId);
		if (!conversation) {
			// Hội thoại mới (tin đầu tiên): tải lại danh sách để có tên người gửi.
			const list = await queryClient.fetchQuery({ queryKey: CHAT_CONVERSATIONS_KEY, queryFn: chatApi.listConversations, staleTime: 0 });
			conversation = list.find((c) => c.id === m.conversationId);
		}
		if (isViewing(m.conversationId)) return;
		const title = conversation?.otherUser.fullName ?? 'Tin nhắn mới';
		const body = preview(messageText(m));
		const path = `/chat/${m.conversationId}`;
		if (document.visibilityState === 'visible') {
			const key = `chat-${m.conversationId}`;
			notification.open({
				key,
				title,
				description: body,
				icon: <MessageOutlined style={{ color: COLORS.primary.main }} />,
				placement: 'bottomRight',
				style: { cursor: 'pointer' },
				onClick: () => {
					notification.destroy(key);
					navigate(path);
				},
			});
		} else if (!isWebPushActive() && 'Notification' in window && Notification.permission === 'granted') {
			// Đã đăng ký FCM thì service worker hiện thông báo từ backend; chỉ tự hiện khi chưa có FCM.
			// tag = id tin: nhiều tab cùng mở chỉ hiện một thông báo cho mỗi tin.
			const popup = new Notification(title, { body, tag: m.id, icon: '/favicon.svg' });
			popup.onclick = () => {
				window.focus();
				navigate(path);
				popup.close();
			};
		}
	};

	const { connected, publish } = useChatSocket(meId, {
		onMessage: (m) => {
			if (m.clientMsgId) {
				window.clearTimeout(sendTimersRef.current.get(m.clientMsgId));
				sendTimersRef.current.delete(m.clientMsgId);
			}
			upsertMessage(queryClient, m);
			const incoming = m.senderId !== meId;
			if (incoming) setTyping(m.conversationId, false);
			if (!findConversation(queryClient, m.conversationId)) {
				void queryClient.invalidateQueries({ queryKey: CHAT_CONVERSATIONS_KEY });
			} else {
				const viewing = isViewing(m.conversationId);
				updateConversationCache(queryClient, m.conversationId, (c) => ({
					...c,
					lastMessage: m,
					lastMessageAt: m.createdAt,
					unreadCount: incoming && !viewing ? c.unreadCount + 1 : incoming ? c.unreadCount : 0,
				}));
			}
			if (incoming && !m.recalled) void notifyIncoming(m);
		},
		onRecalled: (m) => {
			upsertMessage(queryClient, m);
			updateConversationCache(queryClient, m.conversationId, (c) => (c.lastMessage?.id === m.id ? { ...c, lastMessage: m } : c));
		},
		onRead: (e) => {
			if (e.readerId === meId) updateConversationCache(queryClient, e.conversationId, (c) => ({ ...c, unreadCount: 0 }));
			else updateConversationCache(queryClient, e.conversationId, (c) => ({ ...c, otherLastReadMessageId: e.lastReadMessageId }));
		},
		onTyping: (e) => {
			if (e.userId !== meId) setTyping(e.conversationId, e.typing);
		},
		onError: (e) => {
			message.error(e.message || 'Thao tác nhắn tin thất bại');
		},
		onConnected: () => {
			// Lần kết nối đầu dữ liệu vừa tải qua REST; các lần sau tải bù tin lỡ trong lúc mất kết nối.
			if (hasConnectedRef.current) {
				void queryClient.invalidateQueries({ queryKey: CHAT_CONVERSATIONS_KEY });
				if (activeRef.current) void queryClient.invalidateQueries({ queryKey: chatMessagesKey(activeRef.current) });
			}
			hasConnectedRef.current = true;
		},
		onRejected: () => {
			// Gọi REST để interceptor làm mới token nếu đã hết hạn; lần kết nối lại sau sẽ dùng token mới.
			void queryClient.invalidateQueries({ queryKey: CHAT_CONVERSATIONS_KEY });
		},
	});

	const setActiveConversation = useCallback((conversationId: string | undefined) => {
		activeRef.current = conversationId;
	}, []);

	const trackSend = useCallback((clientMsgId: string, onTimeout: () => void) => {
		sendTimersRef.current.set(clientMsgId, window.setTimeout(() => {
			sendTimersRef.current.delete(clientMsgId);
			onTimeout();
		}, SEND_TIMEOUT_MS));
	}, []);

	const value = useMemo<ChatRealtimeValue>(
		() => ({ connected, publish, typingIds, setActiveConversation, trackSend }),
		[connected, publish, typingIds, setActiveConversation, trackSend],
	);

	return <ChatRealtimeContext.Provider value={value}>{children}</ChatRealtimeContext.Provider>;
}
