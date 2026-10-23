import { SearchOutlined } from '@ant-design/icons';
import { useInfiniteQuery, useMutation } from '@tanstack/react-query';
import { Alert, Avatar, Button, Empty, Flex, Input, Modal, Spin, Typography } from 'antd';
import { useEffect, useState } from 'react';

import { chatApi, type ChatContactView, type ConversationView } from '../../api/chatApi';
import { getApiErrorMessage } from '../../api/errors';
import { COLORS } from '../../theme/colors';
import { initials } from './chatFormat';

/** Chờ người dùng ngừng gõ rồi mới gọi API danh bạ. */
const SEARCH_DEBOUNCE_MS = 300;
const MAX_QUERY_LENGTH = 100;

interface Props {
	open: boolean;
	onClose: () => void;
	onOpened: (conversation: ConversationView) => void;
}

/** Chọn đồng nghiệp cùng công ty để nhắn tin, từ danh bạ chat (GET /api/chat/contacts, không cần quyền riêng). */
export function NewConversationModal({ open, onClose, onOpened }: Props) {
	const [keyword, setKeyword] = useState('');
	const [query, setQuery] = useState('');

	useEffect(() => {
		const t = window.setTimeout(() => setQuery(keyword.trim()), SEARCH_DEBOUNCE_MS);
		return () => window.clearTimeout(t);
	}, [keyword]);

	const contacts = useInfiniteQuery({
		queryKey: ['chat', 'contacts', query],
		queryFn: ({ pageParam }) => chatApi.listContacts(query, pageParam),
		initialPageParam: 0,
		getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
		enabled: open,
		staleTime: 60_000,
	});
	const items = contacts.data?.pages.flatMap((p) => p.items) ?? [];

	const openConversation = useMutation({
		mutationFn: (contact: ChatContactView) => chatApi.openConversation(contact.id),
		onSuccess: (conversation) => onOpened(conversation),
	});

	const close = () => {
		if (openConversation.isPending) return;
		setKeyword('');
		setQuery('');
		openConversation.reset();
		onClose();
	};

	return (
		<Modal title="Tin nhắn mới" open={open} onCancel={close} footer={null} destroyOnHidden>
			<Input
				autoFocus
				allowClear
				maxLength={MAX_QUERY_LENGTH}
				prefix={<SearchOutlined style={{ color: COLORS.text.muted }} />}
				placeholder="Tìm đồng nghiệp theo tên"
				value={keyword}
				onChange={(e) => setKeyword(e.target.value)}
			/>
			<Typography.Text type="secondary" style={{ display: 'block', fontSize: 12, margin: '8px 0' }}>
				Chỉ hiện đồng nghiệp đang làm việc cùng công ty.
			</Typography.Text>

			{openConversation.isError && (
				<Alert
					type="error"
					showIcon
					style={{ marginBottom: 8 }}
					title={getApiErrorMessage(openConversation.error, 'Không mở được hội thoại')}
				/>
			)}

			<div style={{ maxHeight: 400, overflowY: 'auto', margin: '0 -8px' }}>
				{contacts.isLoading ? (
					<Flex justify="center" style={{ padding: 32 }}><Spin /></Flex>
				) : contacts.isError ? (
					<Flex vertical align="center" gap={8} style={{ padding: 32 }}>
						<Typography.Text type="danger">{getApiErrorMessage(contacts.error, 'Không tải được danh bạ')}</Typography.Text>
						<Button onClick={() => void contacts.refetch()}>Thử lại</Button>
					</Flex>
				) : items.length === 0 ? (
					<Empty
						image={Empty.PRESENTED_IMAGE_SIMPLE}
						description={query ? `Không có đồng nghiệp khớp “${query}”` : 'Chưa có đồng nghiệp nào'}
						style={{ margin: '24px 0' }}
					/>
				) : (
					<>
						{items.map((c) => {
							const pending = openConversation.isPending && openConversation.variables?.id === c.id;
							const detail = [c.positionTitle, c.orgUnitName].filter(Boolean).join(' · ');
							return (
								<div
									key={c.id}
									role="button"
									tabIndex={0}
									className="chat-search-hit"
									onClick={() => !openConversation.isPending && openConversation.mutate(c)}
									onKeyDown={(e) => { if (e.key === 'Enter' && !openConversation.isPending) openConversation.mutate(c); }}
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: 12,
										padding: '8px',
										borderRadius: COLORS.radius.md,
										cursor: openConversation.isPending ? 'wait' : 'pointer',
									}}
								>
									<Avatar size={40} src={c.avatarUrl ?? undefined} style={{ background: COLORS.primary.main, flexShrink: 0 }}>
										{initials(c.fullName)}
									</Avatar>
									<div style={{ flex: 1, minWidth: 0 }}>
										<Typography.Text strong ellipsis style={{ display: 'block' }}>{c.fullName}</Typography.Text>
										{detail && (
											<Typography.Text ellipsis style={{ display: 'block', fontSize: 12, color: COLORS.text.secondary }}>
												{detail}
											</Typography.Text>
										)}
									</div>
									{pending && <Spin size="small" />}
								</div>
							);
						})}
						{contacts.hasNextPage && (
							<Flex justify="center" style={{ padding: 8 }}>
								<Button onClick={() => void contacts.fetchNextPage()} loading={contacts.isFetchingNextPage}>
									Xem thêm
								</Button>
							</Flex>
						)}
					</>
				)}
			</div>
		</Modal>
	);
}
