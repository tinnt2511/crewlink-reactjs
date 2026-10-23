import { ArrowRightOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Flex, Skeleton, Typography } from 'antd';
import type { ReactNode, KeyboardEvent } from 'react';

import { COLORS } from '../theme/colors';

interface MetricCardProps {
	label: string;
	value?: ReactNode;
	description?: ReactNode;
	icon: ReactNode;
	onActivate?: () => void;
	loading?: boolean;
	error?: unknown;
	onRetry?: () => void;
	attention?: boolean;
}

export function MetricCard({
	label,
	value,
	description,
	icon,
	onActivate,
	loading = false,
	error,
	onRetry,
	attention = false,
}: MetricCardProps) {
	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (onActivate && (event.key === 'Enter' || event.key === ' ')) {
			event.preventDefault();
			onActivate();
		}
	};

	return (
		<Card
			hoverable={!!onActivate}
			role={onActivate ? 'link' : undefined}
			tabIndex={onActivate ? 0 : undefined}
			aria-label={onActivate ? `Mở ${label.toLowerCase()}` : undefined}
			onClick={onActivate}
			onKeyDown={handleKeyDown}
			style={{
				height: '100%',
				borderRadius: COLORS.radius.md,
				borderColor: attention ? COLORS.status.warning : COLORS.border.default,
				cursor: onActivate ? 'pointer' : undefined,
			}}
		>
			{error ? (
				<Flex vertical gap={8}>
					<Typography.Text strong>{label}</Typography.Text>
					<Alert
						type="error"
						showIcon
						title="Không tải được dữ liệu"
						action={onRetry && <Button size="small" onClick={(event) => { event.stopPropagation(); onRetry(); }}>Thử lại</Button>}
					/>
				</Flex>
			) : loading ? (
				<Skeleton active paragraph={{ rows: 2 }} title={{ width: '65%' }} />
			) : (
				<Flex justify="space-between" align="start" gap={12}>
					<div style={{ minWidth: 0 }}>
						<Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.02em' }}>
							{label}
						</Typography.Text>
						<div style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.2, color: COLORS.text.main, margin: '4px 0' }}>
							{value}
						</div>
						{description && <div style={{ fontSize: 12, color: attention ? COLORS.status.warning : COLORS.emerald.dark }}>{description}</div>}
					</div>
					<div
						aria-hidden="true"
						style={{
							width: 44,
							height: 44,
							borderRadius: COLORS.radius.md,
							background: attention ? COLORS.status.warningBackground : COLORS.emerald.light,
							color: attention ? COLORS.status.warning : COLORS.primary.main,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							fontSize: 20,
							flexShrink: 0,
						}}
					>
						{icon}
					</div>
				</Flex>
			)}
			{onActivate && !loading && !error && (
				<Typography.Text type="secondary" style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 10, fontSize: 12 }}>
					Xem chi tiết <ArrowRightOutlined />
				</Typography.Text>
			)}
		</Card>
	);
}
