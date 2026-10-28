import { useQueryClient } from '@tanstack/react-query';
import { App, Empty, Grid } from 'antd';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { chatApi, type ConversationView, type MessageView } from '../api/chatApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { PageHeader } from '../layout/PageHeader';
import { patchLocalMessage, updateConversationCache, upsertMessage, findConversation } from '../components/chat/chatCache';
import { ChatWindow } from '../components/chat/ChatWindow';
import { attachmentProblem, isImageFile } from '../components/chat/chatFormat';
import { ConversationList } from '../components/chat/ConversationList';
import { NewConversationModal } from '../components/chat/NewConversationModal';
import { BrowserNotificationPrompt } from '../components/chat/BrowserNotificationPrompt';
import { QueryError } from '../components/QueryError';
import { CHAT_CONVERSATIONS_KEY, useChatConversations } from '../hooks/useChatConversations';
import { useChatRealtime } from '../hooks/useChatRealtime';
import { COLORS } from '../theme/colors';

export function ChatPage() {
	const { user } = useAuth();
	const meId = user?.id;
	const { conversationId: selectedId } = useParams();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { message } = App.useApp();
	const screens = Grid.useBreakpoint();
	const narrow = !screens.md;
	const { connected, publish, typingIds, setActiveConversation, trackSend } = useChatRealtime();

	const conversations = useChatConversations();
	// Hội thoại vừa mở bằng "Tin nhắn mới" chưa có tin nên chưa nằm trong danh sách của server.
	const [draftConversation, setDraftConversation] = useState<ConversationView | null>(null);
	const [newOpen, setNewOpen] = useState(false);
	const lastReadSentRef = useRef(new Map<string, string>());

	// Báo cho kết nối chung biết hội thoại đang mở: không tăng chưa đọc, không bật thông báo cho nó.
	useEffect(() => {
		setActiveConversation(selectedId);
		return () => setActiveConversation(undefined);
	}, [selectedId, setActiveConversation]);

	const list = useMemo(() => {
		const items = conversations.data ?? [];
		if (draftConversation && !items.some((c) => c.id === draftConversation.id)) return [draftConversation, ...items];
		return items;
	}, [conversations.data, draftConversation]);
	const selected = list.find((c) => c.id === selectedId);

	const updateConversation = useCallback((id: string, fn: (c: ConversationView) => ConversationView) => {
		updateConversationCache(queryClient, id, fn);
		setDraftConversation((d) => (d?.id === id ? fn(d) : d));
	}, [queryClient]);

	// ---- Thao tác -------------------------------------------------------------------------------------------
	const send = useCallback((conversation: ConversationView, content: string) => {
		if (!meId) return;
		const clientMsgId = crypto.randomUUID();
		upsertMessage(queryClient, {
			id: `local-${clientMsgId}`,
			conversationId: conversation.id,
			senderId: meId,
			recipientId: conversation.otherUser.id,
			content,
			type: 'TEXT',
			recalled: false,
			createdAt: new Date().toISOString(),
			clientMsgId,
			pending: true,
		});
		const fail = (reason?: unknown) => {
			patchLocalMessage(queryClient, conversation.id, clientMsgId, { pending: false, failed: true });
			if (reason) message.error(getApiErrorMessage(reason, 'Không gửi được tin nhắn'));
		};
		if (publish('/app/chat.send', { conversationId: conversation.id, content, type: 'TEXT', clientMsgId })) {
			trackSend(clientMsgId, fail);
			return;
		}
		chatApi.sendMessage(conversation.id, content, clientMsgId).then((m) => {
			upsertMessage(queryClient, m);
			if (findConversation(queryClient, m.conversationId)) updateConversation(m.conversationId, (c) => ({ ...c, lastMessage: m, lastMessageAt: m.createdAt }));
			else void queryClient.invalidateQueries({ queryKey: CHAT_CONVERSATIONS_KEY });
		}, fail);
	}, [meId, publish, trackSend, queryClient, message, updateConversation]);

	/** Ảnh/tệp đi qua REST multipart; hiện ngay tin "đang gửi" (ảnh xem trước từ tệp local) rồi thay bằng tin của server. */
	const sendFile = useCallback((conversation: ConversationView, file: File, caption?: string) => {
		if (!meId) return;
		const problem = attachmentProblem(file);
		if (problem) {
			message.error(problem);
			return;
		}
		const clientMsgId = crypto.randomUUID();
		upsertMessage(queryClient, {
			id: `local-${clientMsgId}`,
			conversationId: conversation.id,
			senderId: meId,
			recipientId: conversation.otherUser.id,
			content: caption ?? '',
			type: isImageFile(file) ? 'IMAGE' : 'FILE',
			recalled: false,
			createdAt: new Date().toISOString(),
			clientMsgId,
			attachment: { fileName: file.name, contentType: file.type, sizeBytes: file.size },
			localFile: file,
			progress: 0,
			pending: true,
		});
		let lastPercent = 0;
		const onProgress = (percent: number) => {
			// Chỉ cập nhật khi tăng ≥ 5% để không render lại khung chat liên tục.
			if (percent - lastPercent < 5 && percent < 100) return;
			lastPercent = percent;
			patchLocalMessage(queryClient, conversation.id, clientMsgId, { progress: percent });
		};
		chatApi.uploadAttachment(conversation.id, file, clientMsgId, caption, onProgress).then((m) => {
			upsertMessage(queryClient, m);
			if (findConversation(queryClient, m.conversationId)) updateConversation(m.conversationId, (c) => ({ ...c, lastMessage: m, lastMessageAt: m.createdAt }));
			else void queryClient.invalidateQueries({ queryKey: CHAT_CONVERSATIONS_KEY });
		}, (reason) => {
			patchLocalMessage(queryClient, conversation.id, clientMsgId, { pending: false, failed: true });
			message.error(getApiErrorMessage(reason, 'Không gửi được tệp'));
		});
	}, [meId, queryClient, message, updateConversation]);

	const retry = useCallback((conversation: ConversationView, m: MessageView) => {
		if (m.clientMsgId) patchLocalMessage(queryClient, conversation.id, m.clientMsgId, null);
		if (m.localFile) sendFile(conversation, m.localFile, m.content || undefined);
		else if (m.content) send(conversation, m.content);
	}, [queryClient, send, sendFile]);

	const recall = useCallback((m: MessageView) => {
		if (publish('/app/chat.recall', { messageId: m.id })) return;
		chatApi.recallMessage(m.id).then((recalled) => {
			upsertMessage(queryClient, recalled);
			updateConversation(recalled.conversationId, (c) => (c.lastMessage?.id === recalled.id ? { ...c, lastMessage: recalled } : c));
		}, (err) => message.error(getApiErrorMessage(err, 'Không thu hồi được tin nhắn')));
	}, [publish, queryClient, updateConversation, message]);

	const markRead = useCallback((conversationId: string, messageId: string) => {
		const sent = lastReadSentRef.current;
		if (sent.get(conversationId) === messageId) return;
		sent.set(conversationId, messageId);
		updateConversation(conversationId, (c) => (c.unreadCount ? { ...c, unreadCount: 0 } : c));
		if (publish('/app/chat.read', { conversationId, messageId })) return;
		chatApi.markRead(conversationId, messageId).catch(() => sent.delete(conversationId));
	}, [publish, updateConversation]);

	const sendTyping = useCallback((conversationId: string, typing: boolean) => {
		// Chỉ có qua WebSocket; mất kết nối thì bỏ qua.
		publish('/app/chat.typing', { conversationId, typing });
	}, [publish]);

	const hide = useCallback((conversation: ConversationView) => {
		chatApi.hideConversation(conversation.id).then(() => {
			queryClient.setQueryData<ConversationView[]>(CHAT_CONVERSATIONS_KEY, (old) => old?.filter((c) => c.id !== conversation.id));
			setDraftConversation((d) => (d?.id === conversation.id ? null : d));
			message.success('Đã ẩn hội thoại. Hội thoại sẽ hiện lại khi có tin mới.');
			navigate('/chat');
		}, (err) => message.error(getApiErrorMessage(err, 'Không ẩn được hội thoại')));
	}, [queryClient, message, navigate]);

	// ---- Bố cục ---------------------------------------------------------------------------------------------
	const showList = !narrow || !selectedId;
	const showWindow = !narrow || !!selectedId;

	if (conversations.isError) return <QueryError error={conversations.error} retry={() => void conversations.refetch()} />;

	return (
		<div
			style={{
				display: 'flex',
				height: 'calc(100vh - 64px - 72px)',
				minHeight: 420,
				background: COLORS.bg.card,
				border: `1px solid ${COLORS.border.default}`,
				borderRadius: COLORS.radius.lg,
				overflow: 'hidden',
			}}
		>
			<PageHeader title="Tin nhắn" description="Trò chuyện trực tiếp với đồng nghiệp." />
			{showList && (
				<div style={{ width: narrow ? '100%' : 340, flexShrink: 0, borderRight: narrow ? 'none' : `1px solid ${COLORS.border.default}`, background: COLORS.bg.sidebar }}>
					<ConversationList
						conversations={list}
						loading={conversations.isLoading}
						selectedId={selectedId}
						meId={meId}
						typingIds={typingIds}
						notice={<BrowserNotificationPrompt />}
						onSelect={(c) => navigate(`/chat/${c.id}`)}
						onStartNew={() => setNewOpen(true)}
					/>
				</div>
			)}
			{showWindow && (
				<div style={{ flex: 1, minWidth: 0 }}>
					{selected && meId ? (
						<ChatWindow
							key={selected.id}
							conversation={selected}
							meId={meId}
							otherTyping={typingIds.has(selected.id)}
							connected={connected}
							onBack={narrow ? () => navigate('/chat') : undefined}
							onSend={(content) => send(selected, content)}
							onSendFile={(file, caption) => sendFile(selected, file, caption)}
							onRetry={(m) => retry(selected, m)}
							onRecall={recall}
							onRead={(messageId) => markRead(selected.id, messageId)}
							onTyping={(typing) => sendTyping(selected.id, typing)}
							onHide={() => hide(selected)}
						/>
					) : (
						<Empty
							style={{ marginTop: 120 }}
							image={Empty.PRESENTED_IMAGE_SIMPLE}
							description={selectedId && !conversations.isLoading ? 'Không tìm thấy hội thoại' : 'Chọn một hội thoại để bắt đầu nhắn tin'}
						/>
					)}
				</div>
			)}
			<NewConversationModal
				open={newOpen}
				onClose={() => setNewOpen(false)}
				onOpened={(c) => {
					setNewOpen(false);
					if (!(conversations.data ?? []).some((x) => x.id === c.id)) setDraftConversation(c);
					navigate(`/chat/${c.id}`);
				}}
			/>
		</div>
	);
}
