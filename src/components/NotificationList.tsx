import { Button, Flex, Spin, Typography } from 'antd';
import dayjs from 'dayjs';

import { getApiErrorMessage } from '../api/errors';
import type { NotificationView } from '../api/notificationApi';
import { COLORS } from '../theme/colors';

function NotificationItem({
	item,
	onSelect,
}: {
	item: NotificationView;
	onSelect: (item: NotificationView) => void;
}) {
	const unread = item.readAt == null;

	return (
		<button
			type="button"
			className="notification-row"
			onClick={() => onSelect(item)}
			style={{
				display: 'block',
				width: '100%',
				textAlign: 'left',
				border: 'none',
				borderBottom: `1px solid ${COLORS.border.subtle}`,
				background: unread ? COLORS.primary.light : COLORS.bg.card,
				padding: '12px 14px',
				cursor: 'pointer',
			}}
		>
			<Flex justify="space-between" gap={8} align="flex-start">
				<Typography.Text strong={unread} style={{ fontSize: 13, color: COLORS.text.main }}>
					{item.title}
				</Typography.Text>
				<Typography.Text type="secondary" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
					{dayjs(item.processedAt).format('DD/MM HH:mm')}
				</Typography.Text>
			</Flex>
			<Typography.Paragraph
				type="secondary"
				ellipsis={{ rows: 2 }}
				style={{ margin: '4px 0 0', fontSize: 12, color: COLORS.text.secondary }}
			>
				{item.body}
			</Typography.Paragraph>
		</button>
	);
}

export function NotificationList({
	items,
	hasMore,
	loading,
	loadingMore,
	error,
	onRetry,
	onLoadMore,
	onSelect,
}: {
	items: NotificationView[];
	hasMore: boolean;
	loading: boolean;
	loadingMore: boolean;
	error: unknown;
	onRetry: () => void;
	onLoadMore: () => void;
	onSelect: (item: NotificationView) => void;
}) {
	if (loading) {
		return (
			<Flex justify="center" align="center" style={{ padding: 32 }}>
				<Spin size="small" />
			</Flex>
		);
	}

	if (error) {
		return (
			<Flex vertical align="center" gap={8} style={{ padding: 24 }}>
				<Typography.Text type="danger" style={{ fontSize: 13 }}>
					{getApiErrorMessage(error)}
				</Typography.Text>
				<Button size="small" onClick={onRetry}>
					Thử lại
				</Button>
			</Flex>
		);
	}

	if (items.length === 0) {
		return (
			<Flex justify="center" style={{ padding: 32 }}>
				<Typography.Text type="secondary">Chưa có thông báo</Typography.Text>
			</Flex>
		);
	}

	return (
		<>
			<div style={{ maxHeight: 400, overflowY: 'auto' }}>
				{items.map((item) => (
					<NotificationItem key={item.id} item={item} onSelect={onSelect} />
				))}
			</div>
			{hasMore ? (
				<div style={{ padding: '8px 14px', borderTop: `1px solid ${COLORS.border.subtle}`, textAlign: 'center' }}>
					<Button type="link" size="small" loading={loadingMore} onClick={onLoadMore}>
						Xem thêm
					</Button>
				</div>
			) : null}
		</>
	);
}
