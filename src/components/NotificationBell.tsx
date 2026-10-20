import { BellOutlined } from '@ant-design/icons';
import { Badge, Button, Flex, Popover, Segmented, Switch, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import type { InboxStatus, NotificationView } from '../api/notificationApi';
import { useNotifications } from '../hooks/useNotifications';
import { COLORS } from '../theme/colors';
import { NotificationList } from './NotificationList';

const STATUS_OPTIONS: { label: string; value: InboxStatus }[] = [
	{ label: 'Tất cả', value: 'ALL' },
	{ label: 'Chưa xem', value: 'UNREAD' },
	{ label: 'Đã xem', value: 'READ' },
];

export function NotificationBell() {
	const navigate = useNavigate();
	const {
		tenantId,
		tenantName,
		open,
		setOpen,
		status,
		changeStatus,
		unreadCount,
		items,
		hasMore,
		listLoading,
		listFetchingMore,
		listError,
		refetchList,
		loadMore,
		markRead,
		markAllRead,
		markAllPending,
		mailEnabled,
		setMailEnabled,
		prefsLoading,
		prefsSaving,
	} = useNotifications();

	if (!tenantId) return null;

	function handleSelect(item: NotificationView) {
		if (item.readAt == null) markRead(item.id);

		const path = item.data?.path;
		if (path?.startsWith('/')) {
			setOpen(false);
			navigate(path);
		}
	}

	const panel = (
		<div style={{ width: 380 }}>
			<Flex
				justify="space-between"
				align="center"
				style={{
					padding: '12px 14px',
					borderBottom: `1px solid ${COLORS.border.subtle}`,
				}}
			>
				<div>
					<Typography.Text strong style={{ fontSize: 14 }}>
						Thông báo
					</Typography.Text>
					{tenantName && <div style={{ fontSize: 11, color: COLORS.text.muted, marginTop: 2 }}>{tenantName}</div>}
				</div>
				<Button
					type="link"
					size="small"
					disabled={unreadCount === 0}
					loading={markAllPending}
					onClick={() => markAllRead()}
					style={{ paddingInline: 0 }}
				>
					Đọc tất cả
				</Button>
			</Flex>
			<div style={{ padding: '8px 14px', borderBottom: `1px solid ${COLORS.border.subtle}` }}>
				<Segmented
					block
					size="small"
					value={status}
					options={STATUS_OPTIONS}
					onChange={(v) => changeStatus(v as InboxStatus)}
				/>
			</div>
			<NotificationList
				items={items}
				hasMore={hasMore}
				loading={listLoading}
				loadingMore={listFetchingMore}
				error={listError}
				onRetry={() => void refetchList()}
				onLoadMore={loadMore}
				onSelect={handleSelect}
			/>
			<Flex
				justify="space-between"
				align="center"
				gap={12}
				style={{
					padding: '10px 14px',
					borderTop: `1px solid ${COLORS.border.subtle}`,
					background: COLORS.bg.card,
				}}
			>
				<Typography.Text style={{ fontSize: 13, color: COLORS.text.secondary }}>
					Nhận email thông báo
				</Typography.Text>
				<Switch
					size="small"
					checked={mailEnabled}
					loading={prefsLoading || prefsSaving}
					disabled={prefsLoading || prefsSaving}
					onChange={setMailEnabled}
					aria-label="Nhận email thông báo"
				/>
			</Flex>
		</div>
	);

	return (
		<Popover
			content={panel}
			trigger="click"
			placement="bottomRight"
			open={open}
			onOpenChange={setOpen}
			arrow={false}
			styles={{ content: { padding: 0, overflow: 'hidden' } }}
		>
			<button
				type="button"
				aria-label="Thông báo"
				style={{
					display: 'inline-flex',
					alignItems: 'center',
					justifyContent: 'center',
					width: 40,
					height: 40,
					borderRadius: 9999,
					border: '1px solid var(--color-border)',
					background: COLORS.bg.card,
					cursor: 'pointer',
					boxShadow: 'var(--shadow-xs)',
					transition: 'all 0.2s ease',
					padding: 0,
				}}
				onMouseEnter={(e) => {
					e.currentTarget.style.borderColor = COLORS.border.focus;
					e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
				}}
				onMouseLeave={(e) => {
					e.currentTarget.style.borderColor = 'var(--color-border)';
					e.currentTarget.style.boxShadow = 'var(--shadow-xs)';
				}}
			>
				<Badge count={unreadCount} size="small" overflowCount={99}>
					<BellOutlined style={{ fontSize: 18, color: COLORS.text.secondary }} />
				</Badge>
			</button>
		</Popover>
	);
}
