import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { deleteToken, getMessaging, getToken, isSupported, onMessage, type MessagePayload } from 'firebase/messaging';

import { pushApi, type FirebaseWebConfig } from '../api/pushApi';

const TOKEN_KEY = 'crewlink.pushToken';
const APP_NAME = 'crewlink-web-push';
/** Phát khi quyền thông báo vừa đổi do người dùng bấm nút (nhiều nơi có nút xin quyền). */
export const PERMISSION_CHANGED_EVENT = 'crewlink:notification-permission';

let active = false;

/**
 * true khi trình duyệt này đã đăng ký FCM thành công trong phiên trang: thông báo lúc tab ẩn do service worker hiện,
 * nơi khác không tự hiện popup nữa để tránh trùng.
 */
export function isWebPushActive(): boolean {
	return active;
}

/** Xin quyền thông báo (phải gọi từ thao tác của người dùng) và báo cho các nơi đang theo dõi quyền. */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
	const result = await Notification.requestPermission();
	window.dispatchEvent(new Event(PERMISSION_CHANGED_EVENT));
	return result;
}

/** Trình duyệt hỗ trợ Notification + Service Worker + Push API (Safari iOS chỉ khi đã thêm vào màn hình chính). */
export async function isWebPushSupported(): Promise<boolean> {
	if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) return false;
	try {
		return await isSupported();
	} catch {
		return false;
	}
}

function firebaseApp(config: FirebaseWebConfig): FirebaseApp {
	return getApps().find((a) => a.name === APP_NAME) ?? initializeApp({
		apiKey: config.apiKey,
		authDomain: config.authDomain ?? undefined,
		projectId: config.projectId,
		storageBucket: config.storageBucket ?? undefined,
		messagingSenderId: config.messagingSenderId,
		appId: config.appId,
	}, APP_NAME);
}

/** Service worker cần cấu hình ngay khi chạy nên truyền qua query string. */
function registerServiceWorker(config: FirebaseWebConfig): Promise<ServiceWorkerRegistration> {
	const params = new URLSearchParams();
	for (const key of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'] as const) {
		const value = config[key];
		if (value) params.set(key, value);
	}
	return navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params}`);
}

function storedToken(): string | null {
	try {
		return localStorage.getItem(TOKEN_KEY);
	} catch {
		return null;
	}
}

function storeToken(token: string | null) {
	try {
		if (token) localStorage.setItem(TOKEN_KEY, token);
		else localStorage.removeItem(TOKEN_KEY);
	} catch {
		// Không lưu được thì lần đăng xuất sau không gỡ được token cũ.
	}
}

/**
 * Lấy FCM token của trình duyệt này và gửi cho backend (POST /api/notifications/me/push-tokens).
 * Chỉ gọi khi quyền thông báo đã là "granted". Gọi lại mỗi lần mở app vì token có thể đổi và phải gắn với
 * tài khoản đang đăng nhập.
 */
export async function registerWebPush(config: FirebaseWebConfig): Promise<void> {
	const registration = await registerServiceWorker(config);
	const token = await getToken(getMessaging(firebaseApp(config)), {
		vapidKey: config.vapidKey,
		serviceWorkerRegistration: registration,
	});
	if (!token) throw new Error('Firebase không cấp token');
	await pushApi.register(token);
	storeToken(token);
	active = true;
}

/** Gỡ token khỏi backend (đăng xuất) để tài khoản vừa thoát không còn nhận thông báo trên máy này. */
export async function unregisterWebPush(config: FirebaseWebConfig): Promise<void> {
	active = false;
	const token = storedToken();
	if (!token) return;
	storeToken(null);
	await pushApi.unregister(token).catch(() => undefined);
	await deleteToken(getMessaging(firebaseApp(config))).catch(() => undefined);
}

/** Tin đến khi tab đang hiển thị: trình duyệt không tự hiện thông báo, trang phải tự xử lý. */
export function onForegroundPush(config: FirebaseWebConfig, handler: (payload: MessagePayload) => void): () => void {
	return onMessage(getMessaging(firebaseApp(config)), handler);
}
