import { EditOutlined, SearchOutlined } from '@ant-design/icons';
import { Avatar, Badge, Button, Empty, Flex, Input, Skeleton, Tooltip, Typography } from 'antd';
import { useMemo, useState, type ReactNode } from 'react';

import type { ConversationView } from '../../api/chatApi';
import { COLORS } from '../../theme/colors';
import { formatChatTime, initials, messagePreview } from './chatFormat';

interface Props {
	conversations: ConversationView[];
	loading: boolean;
	selectedId: string | undefined;
	meId: string | undefined;
	typingIds: Set<string>;
	/** Nội dung phụ dưới ô tìm kiếm (ví dụ nút bật thông báo trình duyệt). */
	notice?: ReactNode;
	onSelect: (conversation: ConversationView) => void;
	onStartNew: () => void;
}

export function ConversationList({ conversations, loading, selectedId, meId, typingIds, notice, onSelect, onStartNew }: Props) {
	const [keyword, setKeyword] = useState('');

	const filtered = useMemo(() => {
		const q = keyword.trim().toLocaleLowerCase('vi');
		return q ? conversations.filter((c) => c.otherUser.fullName.toLocaleLowerCase('vi').includes(q)) : conversations;
	}, [conversations, keyword]);

	return (
		<Flex vertical style={{ height: '100%', minHeight: 0 }}>
			<div style={{ padding: 16, borderBottom: `1px solid ${COLORS.border.default}` }}>
				<Flex align="center" justify="space-between" style={{ marginBottom: 12 }}>
					<Typography.Title level={5} style={{ margin: 0 }}>Tin nhắn</Typography.Title>
					<Tooltip title="Tin nhắn mới">
						<Button type="text" icon={<EditOutlined />} onClick={onStartNew} aria-label="Tin nhắn mới" />
					</Tooltip>
				</Flex>
				<Input
					allowClear
					prefix={<SearchOutlined style={{ color: COLORS.text.muted }} />}
					placeholder="Tìm theo tên người"
					value={keyword}
					onChange={(e) => setKeyword(e.target.value)}
				/>
				{notice}
			</div>

			<div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 8 }}>
				{loading ? (
					<Skeleton avatar active paragraph={{ rows: 1 }} style={{ padding: 8 }} />
				) : filtered.length === 0 ? (
					<Empty
						image={Empty.PRESENTED_IMAGE_SIMPLE}
						description={keyword ? 'Không có hội thoại khớp' : 'Chưa có hội thoại nào'}
						style={{ marginTop: 48 }}
					/>
				) : (
					filtered.map((c) => {
						const active = c.id === selectedId;
						const unread = c.unreadCount > 0;
						const typing = typingIds.has(c.id);
						return (
							<div
								key={c.id}
								role="button"
								tabIndex={0}
								onClick={() => onSelect(c)}
								onKeyDown={(e) => { if (e.key === 'Enter') onSelect(c); }}
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: 12,
									padding: '10px 12px',
									borderRadius: COLORS.radius.md,
									cursor: 'pointer',
									background: active ? COLORS.primary.light : 'transparent',
									marginBottom: 2,
								}}
							>
								<Avatar size={40} src={c.otherUser.avatarUrl ?? undefined} style={{ background: COLORS.primary.main, flexShrink: 0 }}>
									{initials(c.otherUser.fullName)}
								</Avatar>
								<div style={{ flex: 1, minWidth: 0 }}>
									<Flex justify="space-between" align="baseline" gap={8}>
										<Typography.Text strong={unread} ellipsis style={{ fontSize: 14 }}>
											{c.otherUser.fullName}
										</Typography.Text>
										<Typography.Text style={{ fontSize: 11, color: COLORS.text.muted, flexShrink: 0 }}>
											{formatChatTime(c.lastMessageAt)}
										</Typography.Text>
									</Flex>
									<Flex justify="space-between" align="center" gap={8}>
										<Typography.Text
											ellipsis
											style={{
												fontSize: 13,
												color: typing ? COLORS.primary.main : unread ? COLORS.text.main : COLORS.text.secondary,
												fontWeight: unread ? 600 : 400,
												fontStyle: typing || c.lastMessage?.recalled ? 'italic' : 'normal',
											}}
										>
											{typing ? 'đang nhập...' : messagePreview(c.lastMessage, meId)}
										</Typography.Text>
										{unread && <Badge count={c.unreadCount} overflowCount={99} color={COLORS.primary.main} />}
									</Flex>
								</div>
							</div>
						);
					})
				)}
			</div>
		</Flex>
	);
}
