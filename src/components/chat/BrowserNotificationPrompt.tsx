import { BellOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';
import { useState } from 'react';

import { requestNotificationPermission } from '../../lib/webPush';
import { COLORS } from '../../theme/colors';

type PermissionState = NotificationPermission | 'unsupported';

function currentPermission(): PermissionState {
	return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';
}

/**
 * Xin quyền hiện thông báo của trình duyệt (popup hệ điều hành khi tab CrewLink đang ẩn).
 * Trình duyệt chỉ cho xin quyền từ thao tác của người dùng nên cần nút bấm, không tự hỏi lúc tải trang.
 */
export function BrowserNotificationPrompt() {
	const [permission, setPermission] = useState<PermissionState>(currentPermission);

	if (permission === 'granted' || permission === 'unsupported') return null;

	if (permission === 'denied') {
		return (
			<Typography.Text style={{ display: 'block', fontSize: 12, color: COLORS.text.muted, marginTop: 10 }}>
				Thông báo trình duyệt đang bị chặn. Bật lại trong cài đặt trang của trình duyệt để nhận tin khi đang ở tab khác.
			</Typography.Text>
		);
	}

	return (
		<Flex
			align="center"
			gap={8}
			style={{ marginTop: 10, padding: '8px 10px', borderRadius: COLORS.radius.md, background: COLORS.primary.light }}
		>
			<BellOutlined style={{ color: COLORS.primary.main }} />
			<Typography.Text style={{ flex: 1, fontSize: 12, color: COLORS.text.secondary }}>
				Nhận thông báo khi có tin mới lúc bạn đang ở tab khác.
			</Typography.Text>
			<Button size="small" type="primary" onClick={() => void requestNotificationPermission().then(setPermission)}>
				Bật thông báo
			</Button>
		</Flex>
	);
}
