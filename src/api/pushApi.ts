import { httpClient } from './httpClient';

/** Cấu hình Firebase phía trình duyệt (không bí mật), backend giữ trong CREWLINK_FIREBASE_WEB_*. */
export interface FirebaseWebConfig {
	apiKey: string;
	authDomain: string | null;
	projectId: string;
	storageBucket: string | null;
	messagingSenderId: string;
	appId: string;
	vapidKey: string;
}

export interface PushConfig {
	enabled: boolean;
	web: FirebaseWebConfig | null;
}

/** Thông báo đẩy qua module notification của backend (token lưu ở Firestore fcm_tokens). */
export const pushApi = {
	config: async (): Promise<PushConfig> => (await httpClient.get<PushConfig>('/notifications/push-config')).data,

	register: async (token: string): Promise<void> => {
		await httpClient.post('/notifications/me/push-tokens', { token, userAgent: navigator.userAgent });
	},

	unregister: async (token: string): Promise<void> => {
		await httpClient.delete('/notifications/me/push-tokens', { params: { token } });
	},
};
