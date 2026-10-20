import { createContext, useContext } from 'react';

export interface ChatRealtimeValue {
	connected: boolean;
	/** Trả false khi chưa kết nối để nơi gọi chuyển sang REST. */
	publish: (destination: string, body: unknown) => boolean;
	/** Các hội thoại mà người kia đang nhập. */
	typingIds: Set<string>;
	/** Trang Tin nhắn báo hội thoại đang mở để không đếm chưa đọc và không bật thông báo cho hội thoại đó. */
	setActiveConversation: (conversationId: string | undefined) => void;
	/** Theo dõi tin gửi qua WebSocket: quá hạn chưa có xác nhận thì gọi onTimeout. */
	trackSend: (clientMsgId: string, onTimeout: () => void) => void;
}

export const ChatRealtimeContext = createContext<ChatRealtimeValue | null>(null);

export function useChatRealtime(): ChatRealtimeValue {
	const value = useContext(ChatRealtimeContext);
	if (!value) throw new Error('useChatRealtime phải nằm trong ChatRealtimeProvider');
	return value;
}
