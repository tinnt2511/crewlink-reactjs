import { Client, type IMessage } from '@stomp/stompjs';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { ChatErrorView, MessageView, ReadEvent, TypingEvent } from '../api/chatApi';
import { getTokens } from '../api/tokenStore';

export interface ChatSocketHandlers {
	onMessage: (message: MessageView) => void;
	onRecalled: (message: MessageView) => void;
	onRead: (event: ReadEvent) => void;
	onTyping: (event: TypingEvent) => void;
	onError: (error: ChatErrorView) => void;
	/** Gọi sau mỗi lần (kết nối lại) thành công để tải bù những gì lỡ trong lúc mất kết nối. */
	onConnected: () => void;
	/** Server từ chối CONNECT (thường do token hết hạn): gọi một API REST để interceptor làm mới token. */
	onRejected: () => void;
}

/** Cùng host với trang: dev đi qua proxy `/ws` của Vite, production qua nginx. */
function brokerUrl(): string {
	const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
	return `${protocol}://${window.location.host}/ws`;
}

function parse<T>(frame: IMessage): T | null {
	try {
		return JSON.parse(frame.body) as T;
	} catch {
		return null;
	}
}

/**
 * Một kết nối STOMP cho trang Tin nhắn. Token chỉ được kiểm lúc CONNECT nên mỗi lần kết nối lại lấy token
 * mới nhất từ tokenStore. Handler được giữ trong ref để đổi handler không làm kết nối lại.
 */
export function useChatSocket(userId: string | undefined, handlers: ChatSocketHandlers) {
	const handlersRef = useRef(handlers);
	const clientRef = useRef<Client | null>(null);
	const [connected, setConnected] = useState(false);

	useEffect(() => {
		handlersRef.current = handlers;
	});

	useEffect(() => {
		if (!userId) return;
		const client = new Client({
			brokerURL: brokerUrl(),
			reconnectDelay: 5000,
			heartbeatIncoming: 20000,
			heartbeatOutgoing: 20000,
			beforeConnect: (c) => {
				const token = getTokens()?.accessToken;
				c.connectHeaders = token ? { Authorization: `Bearer ${token}` } : {};
			},
			onConnect: () => {
				setConnected(true);
				client.subscribe('/user/queue/chat.messages', (f) => { const m = parse<MessageView>(f); if (m) handlersRef.current.onMessage(m); });
				client.subscribe('/user/queue/chat.recalled', (f) => { const m = parse<MessageView>(f); if (m) handlersRef.current.onRecalled(m); });
				client.subscribe('/user/queue/chat.read', (f) => { const e = parse<ReadEvent>(f); if (e) handlersRef.current.onRead(e); });
				client.subscribe('/user/queue/chat.typing', (f) => { const e = parse<TypingEvent>(f); if (e) handlersRef.current.onTyping(e); });
				client.subscribe('/user/queue/chat.errors', (f) => { const e = parse<ChatErrorView>(f); if (e) handlersRef.current.onError(e); });
				handlersRef.current.onConnected();
			},
			onStompError: () => {
				setConnected(false);
				handlersRef.current.onRejected();
			},
			onWebSocketClose: () => setConnected(false),
		});
		clientRef.current = client;
		client.activate();
		return () => {
			clientRef.current = null;
			setConnected(false);
			void client.deactivate();
		};
	}, [userId]);

	/** Trả false khi chưa kết nối để nơi gọi chuyển sang REST. */
	const publish = useCallback((destination: string, body: unknown): boolean => {
		const client = clientRef.current;
		if (!client?.connected) return false;
		client.publish({ destination, body: JSON.stringify(body) });
		return true;
	}, []);

	return { connected, publish };
}
