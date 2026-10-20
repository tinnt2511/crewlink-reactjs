import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { getApiErrorMessage } from '../api/errors';
import { pushApi } from '../api/pushApi';
import { useAuth } from '../auth/AuthContext';
import {
	PERMISSION_CHANGED_EVENT,
	isWebPushSupported,
	onForegroundPush,
	registerWebPush,
	requestNotificationPermission,
	unregisterWebPush,
} from '../lib/webPush';

function currentPermission(): NotificationPermission {
	return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied';
}

/**
 * Thông báo đẩy qua Firebase của module notification (gắn một lần ở AppLayout):
 * - Quyền đã "granted" thì mỗi lần đăng nhập/mở app lấy FCM token và gửi cho backend.
 * - Tab đang hiển thị: trình duyệt không tự hiện thông báo nên hiện toast trong trang (trừ tin nhắn chat — đã có
 *   ChatRealtimeProvider báo qua WebSocket); tín hiệu IN_APP chỉ làm mới chuông.
 * - Tab ẩn/đóng: service worker hiện thông báo; bấm vào thì service worker nhắn trang mở đúng đường dẫn.
 */
export function usePushNotifications() {
	const { user } = useAuth();
	const userId = user?.id;
	const navigate = useNavigate();
	const location = useLocation();
	const queryClient = useQueryClient();
	const { message, notification } = App.useApp();
	// Cấu hình Firebase web lấy từ backend (CREWLINK_FIREBASE_WEB_*); enabled = false thì không bật push.
	const pushConfig = useQuery({
		queryKey: ['push', 'config'],
		queryFn: pushApi.config,
		enabled: !!userId,
		staleTime: Infinity,
		retry: false,
	});
	const config = pushConfig.data?.enabled ? pushConfig.data.web : null;

	const [supported, setSupported] = useState(false);
	const [permission, setPermission] = useState<NotificationPermission>(currentPermission);
	useEffect(() => {
		let alive = true;
		void isWebPushSupported().then((ok) => { if (alive) setSupported(ok); });
		return () => { alive = false; };
	}, []);
	const available = !!config && supported;

	// Quyền có thể đổi ở nút khác trong trang hoặc trong cài đặt trình duyệt.
	useEffect(() => {
		const sync = () => setPermission(currentPermission());
		window.addEventListener(PERMISSION_CHANGED_EVENT, sync);
		window.addEventListener('focus', sync);
		return () => {
			window.removeEventListener(PERMISSION_CHANGED_EVENT, sync);
			window.removeEventListener('focus', sync);
		};
	}, []);

	// Đăng ký token một lần cho mỗi tài khoản trong phiên trang (đổi tài khoản thì đăng ký lại để token chuyển chủ).
	const registeredForRef = useRef<string | null>(null);
	useEffect(() => {
		if (!config || !supported || permission !== 'granted' || !userId || registeredForRef.current === userId) return;
		registeredForRef.current = userId;
		registerWebPush(config).catch((err) => {
			registeredForRef.current = null;
			message.warning(`Chưa bật được thông báo đẩy: ${getApiErrorMessage(err, 'lỗi không xác định')}`);
		});
	}, [config, supported, permission, userId, message]);

	const pathnameRef = useRef(location.pathname);
	useEffect(() => {
		pathnameRef.current = location.pathname;
	}, [location.pathname]);

	useEffect(() => {
		if (!config || !supported || permission !== 'granted') return;
		return onForegroundPush(config, (payload) => {
			// Mọi tin (PUSH hay tín hiệu IN_APP) đều là dấu hiệu có thông báo mới: làm mới chuông.
			void queryClient.invalidateQueries({ queryKey: ['notifications'] });
			if (!payload.notification) return;
			const path = payload.data?.path;
			// Tin nhắn chat đã được báo qua WebSocket khi tab đang mở; đang ở đúng trang thì cũng không cần báo.
			if (path && (path.startsWith('/chat/') || path === pathnameRef.current)) return;
			const key = `push-${path ?? payload.messageId}`;
			notification.open({
				key,
				title: payload.notification.title ?? 'Thông báo mới',
				description: payload.notification.body,
				placement: 'bottomRight',
				style: path ? { cursor: 'pointer' } : undefined,
				onClick: path ? () => {
					notification.destroy(key);
					navigate(path);
				} : undefined,
			});
		});
	}, [config, supported, permission, queryClient, notification, navigate]);

	// Service worker báo người dùng bấm thông báo khi tab đang ẩn.
	useEffect(() => {
		if (!('serviceWorker' in navigator)) return;
		const handle = (event: MessageEvent) => {
			const data = event.data as { type?: string; path?: unknown } | null;
			if (data?.type === 'crewlink.push.open' && typeof data.path === 'string' && data.path.startsWith('/')) navigate(data.path);
		};
		navigator.serviceWorker.addEventListener('message', handle);
		return () => navigator.serviceWorker.removeEventListener('message', handle);
	}, [navigate]);

	/** Phải gọi từ thao tác của người dùng (bấm nút): trình duyệt chặn xin quyền tự động. */
	const enable = useCallback(() => requestNotificationPermission(), []);

	/** Gỡ token của trình duyệt này khỏi tài khoản (gọi trước khi đăng xuất). */
	const unregister = useCallback(async () => {
		registeredForRef.current = null;
		if (config) await unregisterWebPush(config);
	}, [config]);

	return { available, permission, enable, unregister };
}
