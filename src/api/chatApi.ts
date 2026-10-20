import { httpClient } from './httpClient';

export interface ChatUserView {
	id: string;
	fullName: string;
	avatarUrl: string | null;
}

/** Tệp kèm tin IMAGE/FILE. Không có URL: link có chữ ký lấy riêng qua attachmentLink vì hết hạn sau 10 phút. */
export interface AttachmentView {
	fileName: string;
	contentType: string;
	sizeBytes: number;
}

export interface AttachmentLink {
	url: string;
	expiresAt: string;
	fileName: string;
	contentType: string;
	sizeBytes: number;
}

/** Tin đã thu hồi có content = null, attachment = null, recalled = true. */
export interface MessageView {
	id: string;
	conversationId: string;
	senderId: string;
	recipientId: string;
	content: string | null;
	type: 'TEXT' | 'IMAGE' | 'FILE';
	recalled: boolean;
	createdAt: string;
	clientMsgId: string | null;
	attachment?: AttachmentView | null;
	/** Chỉ có ở client: tệp đang tải lên — giữ lại để "Gửi lại" khi lỗi và xem trước ảnh trước khi server trả về. */
	localFile?: File;
	/** Chỉ có ở client: phần trăm đã tải lên của tin ảnh/tệp đang gửi. */
	progress?: number;
	/** Chỉ có ở client: tin đang gửi, chưa được server xác nhận. */
	pending?: boolean;
	/** Chỉ có ở client: gửi thất bại. */
	failed?: boolean;
}

/** Một người trong danh bạ chat: id là users.id, truyền thẳng làm otherUserId khi mở hội thoại. */
export interface ChatContactView {
	id: string;
	fullName: string;
	avatarUrl: string | null;
	orgUnitName: string | null;
	positionTitle: string | null;
}

export interface ContactPage {
	items: ChatContactView[];
	page: number;
	size: number;
	hasMore: boolean;
}

export interface ConversationView {
	id: string;
	otherUser: ChatUserView;
	lastMessage: MessageView | null;
	lastMessageAt: string | null;
	unreadCount: number;
	otherLastReadMessageId: string | null;
}

/** items xếp cũ → mới; nextBefore = null là hết tin cũ hơn. */
export interface MessagePage {
	items: MessageView[];
	nextBefore: string | null;
}

export interface ReadEvent {
	conversationId: string;
	readerId: string;
	lastReadMessageId: string;
	notifyUserId: string;
}

export interface TypingEvent {
	conversationId: string;
	userId: string;
	typing: boolean;
	notifyUserId: string;
}

export interface ChatErrorView {
	code: 'BAD_REQUEST' | 'NOT_FOUND' | 'FORBIDDEN' | 'INTERNAL_ERROR';
	message: string;
}

export const MESSAGE_PAGE_SIZE = 30;
export const MAX_MESSAGE_LENGTH = 4000;
export const RECALL_WINDOW_MS = 24 * 60 * 60 * 1000;

export const CONTACT_PAGE_SIZE = 20;

/** Khớp ChatAttachments ở backend: kiểm trước ở client để báo lỗi ngay, không phải đợi tải lên 10 MB rồi bị từ chối. */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
export const FILE_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'zip'];
export const ATTACHMENT_ACCEPT = [...IMAGE_EXTENSIONS, ...FILE_EXTENSIONS].map((e) => `.${e}`).join(',');

export const chatApi = {
	/** Đồng nghiệp đang hoạt động cùng công ty (không gồm mình), sắp theo tên; tìm không phân biệt dấu. */
	listContacts: async (q: string, page: number, size = CONTACT_PAGE_SIZE): Promise<ContactPage> =>
		(await httpClient.get<ContactPage>('/chat/contacts', { params: { q: q || undefined, page, size } })).data,

	listConversations: async (): Promise<ConversationView[]> =>
		(await httpClient.get<ConversationView[]>('/chat/conversations')).data,

	openConversation: async (otherUserId: string): Promise<ConversationView> =>
		(await httpClient.post<ConversationView>('/chat/conversations', { otherUserId })).data,

	listMessages: async (conversationId: string, before?: string, limit = MESSAGE_PAGE_SIZE): Promise<MessagePage> =>
		(await httpClient.get<MessagePage>(`/chat/conversations/${conversationId}/messages`, { params: { before, limit } })).data,

	searchMessages: async (conversationId: string, q: string): Promise<MessageView[]> =>
		(await httpClient.get<MessageView[]>(`/chat/conversations/${conversationId}/messages/search`, { params: { q } })).data,

	sendMessage: async (conversationId: string, content: string, clientMsgId: string): Promise<MessageView> =>
		(await httpClient.post<MessageView>(`/chat/conversations/${conversationId}/messages`, { content, type: 'TEXT', clientMsgId })).data,

	/** Ảnh/tệp gửi qua REST multipart (không qua WebSocket); server vẫn đẩy realtime cho cả hai bên. */
	uploadAttachment: async (conversationId: string, file: File, clientMsgId: string, caption?: string,
		onProgress?: (percent: number) => void): Promise<MessageView> => {
		const form = new FormData();
		form.append('file', file);
		form.append('clientMsgId', clientMsgId);
		if (caption) form.append('caption', caption);
		return (await httpClient.post<MessageView>(`/chat/conversations/${conversationId}/attachments`, form, {
			onUploadProgress: (e) => { if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100)); },
		})).data;
	},

	attachmentLink: async (messageId: string): Promise<AttachmentLink> =>
		(await httpClient.get<AttachmentLink>(`/chat/messages/${messageId}/attachment`)).data,

	markRead: async (conversationId: string, messageId: string): Promise<void> => {
		await httpClient.post(`/chat/conversations/${conversationId}/read`, { messageId });
	},

	hideConversation: async (conversationId: string): Promise<void> => {
		await httpClient.post(`/chat/conversations/${conversationId}/hide`);
	},

	recallMessage: async (messageId: string): Promise<MessageView> =>
		(await httpClient.post<MessageView>(`/chat/messages/${messageId}/recall`)).data,
};
