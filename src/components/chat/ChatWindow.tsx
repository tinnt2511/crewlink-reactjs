import {
	ArrowLeftOutlined,
	CloseOutlined,
	DownloadOutlined,
	EyeInvisibleOutlined,
	FileOutlined,
	PaperClipOutlined,
	MoreOutlined,
	SearchOutlined,
	SendOutlined,
} from '@ant-design/icons';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { App, Avatar, Button, Dropdown, Empty, Flex, Image, Input, Spin, Tooltip, Typography } from 'antd';
import type { MenuProps } from 'antd';
import dayjs from 'dayjs';
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import {
	ATTACHMENT_ACCEPT,
	chatApi,
	MAX_MESSAGE_LENGTH,
	RECALL_WINDOW_MS,
	type ConversationView,
	type MessageView,
} from '../../api/chatApi';
import { chatMessagesKey } from '../../hooks/useChatConversations';
import { COLORS } from '../../theme/colors';
import { attachmentProblem, formatBytes, formatDayDivider, initials, isAtOrBefore, isImageFile } from './chatFormat';

/** Cách đỉnh khung bao nhiêu px thì bắt đầu tải tin cũ hơn. */
const LOAD_OLDER_THRESHOLD = 80;
/** Cách đáy bao nhiêu px vẫn coi là "đang ở cuối" để tự cuộn khi có tin mới. */
const STICK_TO_BOTTOM_THRESHOLD = 120;
const TYPING_IDLE_MS = 4000;
const TYPING_THROTTLE_MS = 3000;
/** Số tệp tối đa trong khay chờ cho một lần gửi. */
const MAX_STAGED_FILES = 10;
/** Giới hạn số trang tải thêm khi nhảy tới kết quả tìm kiếm nằm sâu trong lịch sử. */
const MAX_JUMP_PAGES = 20;

interface Props {
	conversation: ConversationView;
	meId: string;
	otherTyping: boolean;
	connected: boolean;
	onBack?: () => void;
	onSend: (content: string) => void;
	/** caption: chữ đang gõ trong ô soạn tin, gửi kèm tệp cuối cùng. */
	onSendFile: (file: File, caption?: string) => void;
	onRetry: (message: MessageView) => void;
	onRecall: (message: MessageView) => void;
	onRead: (messageId: string) => void;
	onTyping: (typing: boolean) => void;
	onHide: () => void;
}

export function ChatWindow({ conversation, meId, otherTyping, connected, onBack, onSend, onSendFile, onRetry, onRecall, onRead, onTyping, onHide }: Props) {
	const { modal, message } = App.useApp();
	const conversationId = conversation.id;

	const messagesQuery = useInfiniteQuery({
		queryKey: chatMessagesKey(conversationId),
		queryFn: ({ pageParam }) => chatApi.listMessages(conversationId, pageParam),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (last) => last.nextBefore ?? undefined,
		staleTime: Infinity,
		refetchOnWindowFocus: false,
	});
	const { data, hasNextPage, isFetchingNextPage, fetchNextPage, isLoading } = messagesQuery;

	// Trang đầu là trang mới nhất; các trang sau cũ dần. Đảo lại để hiển thị cũ → mới.
	const messages = useMemo(() => {
		const seen = new Set<string>();
		const out: MessageView[] = [];
		for (const page of [...(data?.pages ?? [])].reverse()) {
			for (const m of page.items) {
				if (seen.has(m.id)) continue;
				seen.add(m.id);
				out.push(m);
			}
		}
		return out;
	}, [data]);
	const messageIds = useMemo(() => messages.map((m) => m.id), [messages]);

	const listRef = useRef<HTMLDivElement>(null);
	const nearBottomRef = useRef(true);
	const restoreRef = useRef<{ height: number; top: number } | null>(null);
	const initialScrollDoneRef = useRef(false);

	// ---- Cuộn -----------------------------------------------------------------------------------------------
	const scrollToBottom = useCallback(() => {
		const el = listRef.current;
		if (el) el.scrollTop = el.scrollHeight;
	}, []);

	const oldestId = messages[0]?.id;
	const newestId = messages[messages.length - 1]?.id;
	const newestMine = messages[messages.length - 1]?.senderId === meId;

	// Tải xong trang cũ hơn: giữ nguyên tin đang nhìn thay vì nhảy lên đầu.
	useLayoutEffect(() => {
		const el = listRef.current;
		const restore = restoreRef.current;
		if (el && restore) {
			el.scrollTop = el.scrollHeight - restore.height + restore.top;
			restoreRef.current = null;
		}
	}, [oldestId]);

	// Lần đầu mở hội thoại, hoặc có tin mới khi đang ở cuối / do mình gửi: cuộn xuống đáy.
	useLayoutEffect(() => {
		if (!newestId) return;
		if (!initialScrollDoneRef.current) {
			initialScrollDoneRef.current = true;
			scrollToBottom();
			return;
		}
		if (nearBottomRef.current || newestMine) scrollToBottom();
	}, [newestId, newestMine, scrollToBottom]);

	useLayoutEffect(() => {
		if (otherTyping && nearBottomRef.current) scrollToBottom();
	}, [otherTyping, scrollToBottom]);

	const handleScroll = () => {
		const el = listRef.current;
		if (!el) return;
		nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_TO_BOTTOM_THRESHOLD;
		if (el.scrollTop < LOAD_OLDER_THRESHOLD && hasNextPage && !isFetchingNextPage && initialScrollDoneRef.current) {
			restoreRef.current = { height: el.scrollHeight, top: el.scrollTop };
			void fetchNextPage();
		}
	};

	// Trang đầu ngắn hơn khung (không có thanh cuộn) thì không bao giờ có sự kiện cuộn: tải tiếp luôn.
	useEffect(() => {
		const el = listRef.current;
		if (!el || !hasNextPage || isFetchingNextPage || isLoading) return;
		if (el.scrollHeight <= el.clientHeight) {
			restoreRef.current = { height: el.scrollHeight, top: el.scrollTop };
			void fetchNextPage();
		}
	}, [hasNextPage, isFetchingNextPage, isLoading, fetchNextPage, messages.length]);

	// ---- Đã đọc ---------------------------------------------------------------------------------------------
	const lastIncoming = useMemo(() => {
		for (let i = messages.length - 1; i >= 0; i--) {
			const m = messages[i];
			if (m.senderId !== meId && !m.pending) return m;
		}
		return undefined;
	}, [messages, meId]);

	useEffect(() => {
		if (!lastIncoming) return;
		const report = () => { if (document.visibilityState === 'visible') onRead(lastIncoming.id); };
		report();
		document.addEventListener('visibilitychange', report);
		window.addEventListener('focus', report);
		return () => {
			document.removeEventListener('visibilitychange', report);
			window.removeEventListener('focus', report);
		};
	}, [lastIncoming, onRead]);

	// "Đã gửi" / "Đã xem" chỉ hiện dưới tin gần nhất của mình.
	const lastOwn = useMemo(() => {
		for (let i = messages.length - 1; i >= 0; i--) {
			const m = messages[i];
			if (m.senderId === meId && !m.pending && !m.failed) return m;
		}
		return undefined;
	}, [messages, meId]);
	const lastOwnSeen = !!(lastOwn && conversation.otherLastReadMessageId
		&& isAtOrBefore(lastOwn.id, conversation.otherLastReadMessageId, messageIds));

	// ---- Tìm kiếm -------------------------------------------------------------------------------------------
	const [searchOpen, setSearchOpen] = useState(false);
	const [searchInput, setSearchInput] = useState('');
	const [searchTerm, setSearchTerm] = useState('');
	const [highlightId, setHighlightId] = useState<string | null>(null);
	const [jumpTarget, setJumpTarget] = useState<string | null>(null);
	const jumpPagesRef = useRef(0);
	const jumpTo = (id: string) => {
		jumpPagesRef.current = 0;
		setJumpTarget(id);
	};

	const searchQuery = useQuery({
		queryKey: ['chat', 'search', conversationId, searchTerm],
		queryFn: () => chatApi.searchMessages(conversationId, searchTerm),
		enabled: searchTerm.length > 0,
	});

	// Kết quả tìm kiếm có thể nằm ngoài các trang đã tải: tải thêm trang cũ cho tới khi thấy tin.
	useEffect(() => {
		if (!jumpTarget) return;
		const el = listRef.current?.querySelector<HTMLElement>(`[data-msg-id="${jumpTarget}"]`);
		if (el) {
			el.scrollIntoView({ block: 'center', behavior: 'smooth' });
			setHighlightId(jumpTarget);
			setJumpTarget(null);
			return;
		}
		if (isFetchingNextPage) return;
		if (hasNextPage && jumpPagesRef.current < MAX_JUMP_PAGES) {
			jumpPagesRef.current += 1;
			restoreRef.current = null;
			void fetchNextPage();
		} else {
			setJumpTarget(null);
			message.info('Tin nhắn nằm quá xa trong lịch sử, hãy cuộn lên để xem.');
		}
	}, [jumpTarget, messages, hasNextPage, isFetchingNextPage, fetchNextPage, message]);

	useEffect(() => {
		if (!highlightId) return;
		const t = window.setTimeout(() => setHighlightId(null), 2500);
		return () => window.clearTimeout(t);
	}, [highlightId]);

	// Mốc "bây giờ" cho hạn thu hồi 24 giờ, làm mới mỗi phút để menu không giữ nút Thu hồi đã hết hạn.
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		const t = window.setInterval(() => setNow(Date.now()), 60_000);
		return () => window.clearInterval(t);
	}, []);

	// ---- Soạn tin -------------------------------------------------------------------------------------------
	const [draft, setDraft] = useState('');
	const typingSentAtRef = useRef(0);
	const typingIdleRef = useRef<number | undefined>(undefined);

	const stopTyping = useCallback(() => {
		window.clearTimeout(typingIdleRef.current);
		if (typingSentAtRef.current) {
			typingSentAtRef.current = 0;
			onTyping(false);
		}
	}, [onTyping]);

	// Rời hội thoại (component bị gỡ) khi đang gõ: báo dừng nhập cho người kia.
	useEffect(() => stopTyping, [stopTyping]);

	const handleDraftChange = (value: string) => {
		setDraft(value);
		if (!value.trim()) {
			stopTyping();
			return;
		}
		const now = Date.now();
		if (now - typingSentAtRef.current > TYPING_THROTTLE_MS) {
			typingSentAtRef.current = now;
			onTyping(true);
		}
		window.clearTimeout(typingIdleRef.current);
		typingIdleRef.current = window.setTimeout(stopTyping, TYPING_IDLE_MS);
	};

	// ---- Ảnh / tệp: nút đính kèm, dán từ clipboard, kéo-thả vào khung ----------------------------------------
	// Tệp chọn xong nằm ở khay chờ phía trên ô soạn tin; bấm Gửi mới tải lên, chữ đang gõ thành chú thích.
	const fileInputRef = useRef<HTMLInputElement>(null);
	const [dragging, setDragging] = useState(false);
	const dragDepthRef = useRef(0);
	const [staged, setStaged] = useState<File[]>([]);
	const sendFiles = (files: FileList | File[] | null | undefined) => {
		const accepted: File[] = [];
		for (const f of Array.from(files ?? [])) {
			const problem = attachmentProblem(f);
			if (problem) message.error(`${f.name}: ${problem}`);
			else accepted.push(f);
		}
		if (!accepted.length) return;
		setStaged((prev) => {
			const next = [...prev, ...accepted];
			if (next.length > MAX_STAGED_FILES) message.warning(`Mỗi lần gửi tối đa ${MAX_STAGED_FILES} tệp`);
			return next.slice(0, MAX_STAGED_FILES);
		});
	};
	const unstage = (index: number) => setStaged((prev) => prev.filter((_, i) => i !== index));
	const dragHasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files');

	const submit = () => {
		const content = draft.trim();
		if (!content && !staged.length) return;
		stopTyping();
		if (staged.length) {
			// Mỗi tệp một tin; chú thích đi kèm tệp cuối để chữ hiện sau cùng.
			staged.forEach((f, i) => onSendFile(f, i === staged.length - 1 ? content || undefined : undefined));
			setStaged([]);
		} else {
			onSend(content);
		}
		setDraft('');
	};

	const confirmRecall = (m: MessageView) => {
		modal.confirm({
			title: 'Thu hồi tin nhắn?',
			content: 'Tin nhắn sẽ bị xoá với cả hai người và không khôi phục được.',
			okText: 'Thu hồi',
			okButtonProps: { danger: true },
			cancelText: 'Huỷ',
			onOk: () => onRecall(m),
		});
	};

	const messageMenu = (m: MessageView): MenuProps['items'] => {
		const items: NonNullable<MenuProps['items']> = [];
		// Tin chỉ có ảnh/tệp, không chú thích: không có gì để sao chép.
		if (m.content) {
			items.push({
				key: 'copy',
				label: 'Sao chép',
				onClick: () => { void navigator.clipboard?.writeText(m.content ?? '').then(() => message.success('Đã sao chép')); },
			});
		}
		const canRecall = m.senderId === meId && now - new Date(m.createdAt).getTime() < RECALL_WINDOW_MS;
		if (canRecall) items.push({ key: 'recall', danger: true, label: 'Thu hồi', onClick: () => confirmRecall(m) });
		return items.length ? items : undefined;
	};

	const headerMenu: MenuProps['items'] = [
		{ key: 'hide', icon: <EyeInvisibleOutlined />, label: 'Ẩn hội thoại', onClick: onHide },
	];

	const other = conversation.otherUser;

	return (
		<Flex
			vertical
			style={{ height: '100%', minHeight: 0, position: 'relative' }}
			onDragEnter={(e) => { if (!dragHasFiles(e)) return; e.preventDefault(); dragDepthRef.current += 1; setDragging(true); }}
			onDragOver={(e) => { if (dragHasFiles(e)) e.preventDefault(); }}
			onDragLeave={() => { dragDepthRef.current = Math.max(0, dragDepthRef.current - 1); if (!dragDepthRef.current) setDragging(false); }}
			onDrop={(e) => {
				if (!dragHasFiles(e)) return;
				e.preventDefault();
				dragDepthRef.current = 0;
				setDragging(false);
				sendFiles(e.dataTransfer.files);
			}}
		>
			{dragging && (
				<Flex
					align="center"
					justify="center"
					style={{
						position: 'absolute', inset: 8, zIndex: 10, borderRadius: COLORS.radius.lg, pointerEvents: 'none',
						border: `2px dashed ${COLORS.primary.main}`, background: COLORS.primary.light,
					}}
				>
					<Typography.Text strong style={{ color: COLORS.primary.text }}>Thả ảnh hoặc tệp để đính kèm (tối đa 10 MB)</Typography.Text>
				</Flex>
			)}
			{/* Đầu khung */}
			<Flex align="center" gap={12} style={{ padding: '12px 16px', borderBottom: `1px solid ${COLORS.border.default}` }}>
				{onBack && <Button type="text" icon={<ArrowLeftOutlined />} onClick={onBack} aria-label="Quay lại" />}
				<Avatar size={40} src={other.avatarUrl ?? undefined} style={{ background: COLORS.primary.main, flexShrink: 0 }}>
					{initials(other.fullName)}
				</Avatar>
				<div style={{ flex: 1, minWidth: 0 }}>
					<Typography.Text strong ellipsis style={{ display: 'block', fontSize: 15 }}>{other.fullName}</Typography.Text>
					<Typography.Text style={{ fontSize: 12, color: otherTyping ? COLORS.primary.main : COLORS.text.muted }}>
						{otherTyping ? 'đang nhập...' : connected ? 'Trực tuyến qua CrewLink' : 'Mất kết nối realtime, đang thử lại…'}
					</Typography.Text>
				</div>
				<Tooltip title="Tìm trong hội thoại">
					<Button
						type={searchOpen ? 'primary' : 'text'}
						ghost={searchOpen}
						icon={<SearchOutlined />}
						onClick={() => setSearchOpen((v) => !v)}
						aria-label="Tìm trong hội thoại"
					/>
				</Tooltip>
				<Dropdown menu={{ items: headerMenu }} trigger={['click']} placement="bottomRight">
					<Button type="text" icon={<MoreOutlined />} aria-label="Tuỳ chọn" />
				</Dropdown>
			</Flex>

			{/* Tìm kiếm trong hội thoại */}
			{searchOpen && (
				<div style={{ padding: '10px 16px', borderBottom: `1px solid ${COLORS.border.default}`, background: COLORS.bg.app }}>
					<Flex gap={8}>
						<Input.Search
							autoFocus
							allowClear
							maxLength={100}
							placeholder="Tìm tin nhắn"
							value={searchInput}
							onChange={(e) => { setSearchInput(e.target.value); if (!e.target.value) setSearchTerm(''); }}
							onSearch={(v) => setSearchTerm(v.trim())}
							loading={searchQuery.isFetching}
						/>
						<Button type="text" icon={<CloseOutlined />} onClick={() => setSearchOpen(false)} aria-label="Đóng tìm kiếm" />
					</Flex>
					{searchTerm && !searchQuery.isFetching && (
						<div style={{ maxHeight: 220, overflowY: 'auto', marginTop: 8 }}>
							{searchQuery.isError ? (
								<Typography.Text type="danger">Không tìm được, thử lại sau.</Typography.Text>
							) : (searchQuery.data ?? []).length === 0 ? (
								<Typography.Text type="secondary">Không có tin nhắn khớp “{searchTerm}”.</Typography.Text>
							) : (
								<>
									<Typography.Text type="secondary" style={{ fontSize: 12 }}>
										{searchQuery.data!.length >= 50 ? '50 kết quả gần nhất' : `${searchQuery.data!.length} kết quả`}
									</Typography.Text>
									{searchQuery.data!.map((m) => (
										<div
											key={m.id}
											role="button"
											tabIndex={0}
											onClick={() => jumpTo(m.id)}
											onKeyDown={(e) => { if (e.key === 'Enter') jumpTo(m.id); }}
											className="chat-search-hit"
											style={{ padding: '6px 8px', borderRadius: COLORS.radius.sm, cursor: 'pointer' }}
										>
											<Flex justify="space-between" gap={8}>
												<Typography.Text ellipsis style={{ fontSize: 13 }}>
													<HighlightText text={m.content ?? ''} term={searchTerm} />
												</Typography.Text>
												<Typography.Text style={{ fontSize: 11, color: COLORS.text.muted, flexShrink: 0 }}>
													{m.senderId === meId ? 'Bạn · ' : ''}{dayjs(m.createdAt).format('HH:mm DD/MM/YYYY')}
												</Typography.Text>
											</Flex>
										</div>
									))}
								</>
							)}
						</div>
					)}
				</div>
			)}

			{/* Danh sách tin */}
			<div
				ref={listRef}
				onScroll={handleScroll}
				style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 20px', background: COLORS.bg.app }}
			>
				{isFetchingNextPage && (
					<Flex justify="center" style={{ padding: 8 }}><Spin size="small" /></Flex>
				)}
				{!hasNextPage && messages.length > 0 && !isLoading && (
					<Typography.Text type="secondary" style={{ display: 'block', textAlign: 'center', fontSize: 12, padding: '4px 0 12px' }}>
						Đầu cuộc hội thoại
					</Typography.Text>
				)}
				{isLoading ? (
					<Flex justify="center" style={{ padding: 48 }}><Spin /></Flex>
				) : messagesQuery.isError ? (
					<Flex vertical align="center" gap={8} style={{ padding: 48 }}>
						<Typography.Text type="danger">Không tải được tin nhắn.</Typography.Text>
						<Button onClick={() => void messagesQuery.refetch()}>Thử lại</Button>
					</Flex>
				) : messages.length === 0 ? (
					<Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={`Hãy gửi lời chào tới ${other.fullName}`} style={{ marginTop: 64 }} />
				) : (
					messages.map((m, i) => {
						const prev = messages[i - 1];
						const mine = m.senderId === meId;
						const newDay = !prev || !dayjs(prev.createdAt).isSame(m.createdAt, 'day');
						const grouped = !newDay && prev?.senderId === m.senderId
							&& dayjs(m.createdAt).diff(prev.createdAt, 'minute') < 5;
						return (
							<Fragment key={m.id}>
								{newDay && (
									<Flex justify="center" style={{ margin: '12px 0' }}>
										<Typography.Text style={{ fontSize: 11, color: COLORS.text.muted, fontWeight: 600 }}>
											{formatDayDivider(m.createdAt)}
										</Typography.Text>
									</Flex>
								)}
								<MessageBubble
									message={m}
									mine={mine}
									grouped={grouped}
									highlighted={highlightId === m.id}
									menu={m.recalled || m.pending || m.failed ? undefined : messageMenu(m)}
									onRetry={() => onRetry(m)}
								/>
								{lastOwn?.id === m.id && (
									<Typography.Text style={{ display: 'block', textAlign: 'right', fontSize: 11, color: COLORS.text.muted, marginTop: 2 }}>
										{lastOwnSeen ? 'Đã xem' : 'Đã gửi'}
									</Typography.Text>
								)}
							</Fragment>
						);
					})
				)}
				{otherTyping && (
					<Flex style={{ marginTop: 8 }}>
						<div style={{ padding: '8px 14px', borderRadius: COLORS.radius.lg, background: COLORS.bg.muted }}>
							<Typography.Text style={{ fontSize: 13, color: COLORS.text.secondary, fontStyle: 'italic' }}>
								{other.fullName} đang nhập...
							</Typography.Text>
						</div>
					</Flex>
				)}
			</div>

			{/* Khay tệp chờ gửi */}
			{staged.length > 0 && (
				<Flex gap={8} wrap style={{ padding: '10px 12px 0', borderTop: `1px solid ${COLORS.border.default}`, background: COLORS.bg.card }}>
					{staged.map((f, i) => (
						<StagedFile key={`${f.name}-${f.size}-${f.lastModified}-${i}`} file={f} onRemove={() => unstage(i)} />
					))}
				</Flex>
			)}

			{/* Ô soạn tin */}
			<Flex gap={8} align="flex-end" style={{ padding: 12, borderTop: staged.length ? 'none' : `1px solid ${COLORS.border.default}`, background: COLORS.bg.card }}>
				<input
					ref={fileInputRef}
					type="file"
					multiple
					accept={ATTACHMENT_ACCEPT}
					style={{ display: 'none' }}
					onChange={(e) => { sendFiles(e.target.files); e.target.value = ''; }}
				/>
				<Tooltip title="Đính kèm ảnh hoặc tệp (tối đa 10 MB)">
					<Button type="text" icon={<PaperClipOutlined />} onClick={() => fileInputRef.current?.click()} aria-label="Đính kèm ảnh hoặc tệp" />
				</Tooltip>
				<Input.TextArea
					onPaste={(e) => {
						// Dán ảnh chụp màn hình (Ctrl/Cmd+V) đưa vào khay chờ; dán chữ thì giữ hành vi mặc định.
						if (e.clipboardData.files.length) {
							e.preventDefault();
							sendFiles(e.clipboardData.files);
						}
					}}
					value={draft}
					onChange={(e) => handleDraftChange(e.target.value)}
					onPressEnter={(e) => {
						if (e.shiftKey || e.nativeEvent.isComposing) return;
						e.preventDefault();
						submit();
					}}
					onBlur={stopTyping}
					placeholder={staged.length ? 'Thêm chú thích (không bắt buộc)…' : 'Nhập tin nhắn (Enter để gửi, Shift+Enter xuống dòng)'}
					autoSize={{ minRows: 1, maxRows: 5 }}
					maxLength={MAX_MESSAGE_LENGTH}
					style={{ borderRadius: COLORS.radius.md }}
				/>
				<Button type="primary" icon={<SendOutlined />} onClick={submit} disabled={!draft.trim() && !staged.length} aria-label="Gửi">
					Gửi
				</Button>
			</Flex>
		</Flex>
	);
}

function MessageBubble({ message: m, mine, grouped, highlighted, menu, onRetry }: {
	message: MessageView;
	mine: boolean;
	grouped: boolean;
	highlighted: boolean;
	menu: MenuProps['items'] | undefined;
	onRetry: () => void;
}) {
	const bubbleStyle: React.CSSProperties = m.recalled
		? { background: 'transparent', border: `1px dashed ${COLORS.border.default}`, color: COLORS.text.muted, fontStyle: 'italic' }
		: mine
			? { background: COLORS.primary.main, color: COLORS.text.inverse }
			: { background: COLORS.bg.card, color: COLORS.text.main, border: `1px solid ${COLORS.border.default}` };

	return (
		<Flex
			className="chat-msg-row"
			justify={mine ? 'flex-end' : 'flex-start'}
			align="center"
			gap={4}
			data-msg-id={m.id}
			style={{ marginTop: grouped ? 2 : 10 }}
		>
			{mine && menu && (
				<Dropdown menu={{ items: menu }} trigger={['click']} placement="bottomRight">
					<Button className="chat-msg-actions" type="text" size="small" icon={<MoreOutlined />} aria-label="Thao tác tin nhắn" />
				</Dropdown>
			)}
			<Tooltip title={dayjs(m.createdAt).format('HH:mm DD/MM/YYYY')} placement={mine ? 'left' : 'right'} mouseEnterDelay={0.6}>
				<div
					style={{
						maxWidth: '70%',
						padding: '8px 12px',
						borderRadius: COLORS.radius.lg,
						whiteSpace: 'pre-wrap',
						wordBreak: 'break-word',
						fontSize: 14,
						lineHeight: 1.45,
						opacity: m.pending ? 0.6 : 1,
						outline: highlighted ? `2px solid ${COLORS.status.warning}` : 'none',
						outlineOffset: 2,
						transition: 'outline-color 0.3s ease',
						...bubbleStyle,
					}}
				>
					{m.recalled ? 'Tin nhắn đã bị thu hồi' : (
						<>
							{m.attachment && <AttachmentContent message={m} />}
							{m.content}
						</>
					)}
					<div style={{ fontSize: 10, marginTop: 2, textAlign: 'right', opacity: 0.75 }}>
						{m.pending
							? `Đang gửi…${m.attachment && m.progress !== undefined ? ` ${m.progress}%` : ''}`
							: dayjs(m.createdAt).format('HH:mm')}
					</div>
				</div>
			</Tooltip>
			{!mine && menu && (
				<Dropdown menu={{ items: menu }} trigger={['click']} placement="bottomLeft">
					<Button className="chat-msg-actions" type="text" size="small" icon={<MoreOutlined />} aria-label="Thao tác tin nhắn" />
				</Dropdown>
			)}
			{m.failed && (
				<Typography.Text style={{ fontSize: 12, color: COLORS.status.error }}>
					Gửi thất bại · <Typography.Link onClick={onRetry} style={{ fontSize: 12 }}>Gửi lại</Typography.Link>
				</Typography.Text>
			)}
		</Flex>
	);
}

function StagedFile({ file, onRemove }: { file: File; onRemove: () => void }) {
	const image = isImageFile(file);
	const url = useMemo(() => (image ? URL.createObjectURL(file) : null), [file, image]);
	useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
	return (
		<Flex
			align="center"
			gap={8}
			style={{ position: 'relative', padding: 6, paddingRight: 28, borderRadius: COLORS.radius.md, border: `1px solid ${COLORS.border.default}`, maxWidth: 220 }}
		>
			{url ? (
				<img src={url} alt={file.name} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: COLORS.radius.sm, flexShrink: 0 }} />
			) : (
				<Flex align="center" justify="center" style={{ width: 40, height: 40, borderRadius: COLORS.radius.sm, flexShrink: 0, background: COLORS.primary.light, color: COLORS.primary.main }}>
					<FileOutlined />
				</Flex>
			)}
			<div style={{ minWidth: 0 }}>
				<Typography.Text ellipsis style={{ display: 'block', fontSize: 12, fontWeight: 600 }}>{file.name}</Typography.Text>
				<Typography.Text type="secondary" style={{ fontSize: 11 }}>{formatBytes(file.size)}</Typography.Text>
			</div>
			<Button
				type="text"
				size="small"
				icon={<CloseOutlined />}
				onClick={onRemove}
				aria-label={`Bỏ ${file.name}`}
				style={{ position: 'absolute', top: 2, right: 2 }}
			/>
		</Flex>
	);
}

/** Link có chữ ký sống 10 phút ở server: giữ trong cache ngắn hơn để không dùng link đã hết hạn. */
const ATTACHMENT_LINK_STALE_MS = 8 * 60_000;

function AttachmentContent({ message: m }: { message: MessageView }) {
	const { message } = App.useApp();
	const attachment = m.attachment!;
	const onServer = !m.pending && !m.failed && !m.id.startsWith('local-');
	// Ảnh đang gửi xem trước ngay từ tệp trên máy, không đợi tải lên xong.
	const localUrl = useMemo(() => (m.localFile && m.type === 'IMAGE' ? URL.createObjectURL(m.localFile) : null), [m.localFile, m.type]);
	useEffect(() => () => { if (localUrl) URL.revokeObjectURL(localUrl); }, [localUrl]);
	const link = useQuery({
		queryKey: ['chat', 'attachment', m.id],
		queryFn: () => chatApi.attachmentLink(m.id),
		enabled: onServer && m.type === 'IMAGE',
		staleTime: ATTACHMENT_LINK_STALE_MS,
		gcTime: ATTACHMENT_LINK_STALE_MS,
	});

	const open = async () => {
		// Mở tab ngay trong lúc bấm: Safari chặn window.open gọi sau khi chờ API như một popup.
		const tab = window.open('', '_blank');
		try {
			const l = await chatApi.attachmentLink(m.id);
			if (tab) {
				tab.opener = null;
				tab.location.href = l.url;
			} else {
				window.location.assign(l.url);
			}
		} catch {
			tab?.close();
			message.error('Không mở được tệp, thử lại sau');
		}
	};

	const uploading = m.pending && m.progress !== undefined && m.progress < 100;
	const progressBar = uploading && (
		<div style={{ height: 3, borderRadius: 2, marginTop: 6, background: COLORS.border.default, overflow: 'hidden' }}>
			<div style={{ height: '100%', width: `${m.progress}%`, background: COLORS.primary.main, transition: 'width 0.2s ease' }} />
		</div>
	);

	if (m.type === 'IMAGE') {
		const src = localUrl ?? link.data?.url;
		return (
			<div style={{ marginBottom: m.content ? 6 : 0 }}>
				{src ? (
					<Image
						src={src}
						alt={attachment.fileName}
						style={{ display: 'block', maxWidth: 240, maxHeight: 240, objectFit: 'cover', borderRadius: COLORS.radius.md }}
						preview={onServer}
						// Link hết hạn khi tab mở lâu: lấy link mới thay vì để ảnh vỡ.
						onError={() => { if (onServer) void link.refetch(); }}
					/>
				) : (
					<Flex align="center" justify="center" style={{ width: 160, height: 120, borderRadius: COLORS.radius.md, background: COLORS.bg.muted }}>
						{link.isError ? <Typography.Text type="secondary" style={{ fontSize: 12 }}>Không tải được ảnh</Typography.Text> : <Spin size="small" />}
					</Flex>
				)}
				{progressBar}
			</div>
		);
	}

	return (
		<div style={{ marginBottom: m.content ? 6 : 0, minWidth: 200 }}>
			<Flex align="center" gap={10}>
				<Flex
					align="center"
					justify="center"
					style={{ width: 36, height: 36, borderRadius: COLORS.radius.md, flexShrink: 0, background: COLORS.primary.light, color: COLORS.primary.main }}
				>
					<FileOutlined />
				</Flex>
				<div style={{ flex: 1, minWidth: 0 }}>
					<Typography.Text ellipsis style={{ display: 'block', color: 'inherit', fontWeight: 600 }}>{attachment.fileName}</Typography.Text>
					<Typography.Text style={{ fontSize: 12, color: 'inherit', opacity: 0.8 }}>{formatBytes(attachment.sizeBytes)}</Typography.Text>
				</div>
				{onServer && (
					<Tooltip title="Mở / tải về">
						<Button
							type="text"
							size="small"
							icon={<DownloadOutlined />}
							onClick={() => void open()}
							style={{ color: 'inherit' }}
							aria-label={`Tải ${attachment.fileName}`}
						/>
					</Tooltip>
				)}
			</Flex>
			{progressBar}
		</div>
	);
}

function HighlightText({ text, term }: { text: string; term: string }) {
	const lower = text.toLocaleLowerCase('vi');
	const q = term.toLocaleLowerCase('vi');
	const idx = q ? lower.indexOf(q) : -1;
	if (idx < 0) return <>{text}</>;
	return (
		<>
			{text.slice(0, idx)}
			<mark style={{ background: COLORS.primary.light, color: COLORS.text.main, padding: 0 }}>{text.slice(idx, idx + term.length)}</mark>
			{text.slice(idx + term.length)}
		</>
	);
}
