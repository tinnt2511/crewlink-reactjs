import axios, { type InternalAxiosRequestConfig } from 'axios';

import { decodeJwtPayload } from '../lib/jwt';
import type { JwtClaims, TokenPairResponse } from '../types/api';
import { getTokens, setTokens } from './tokenStore';

interface RetryableConfig extends InternalAxiosRequestConfig {
	_retry?: boolean;
	_retryForbidden?: boolean;
}

export const httpClient = axios.create({ baseURL: '/api' });

httpClient.interceptors.request.use((config) => {
	const tokens = getTokens();
	// API công khai (/api/public/**) không được gắn token: token hết hạn gửi kèm thì backend trả 401.
	if (tokens?.accessToken && !config.url?.startsWith('/public/')) {
		config.headers.set('Authorization', `Bearer ${tokens.accessToken}`);
	}
	return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
	const tokens = getTokens();
	if (!tokens?.refreshToken) {
		return null;
	}
	try {
		// Gọi bằng axios trần (không qua httpClient) để tránh đệ quy vào chính
		// interceptor này khi request refresh thất bại.
		const { data } = await axios.post<TokenPairResponse>('/api/auth/refresh', {
			refreshToken: tokens.refreshToken,
		});
		setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
		return data.accessToken;
	} catch {
		setTokens(null);
		return null;
	}
}

// Quyền nằm trong JWT nên đổi quyền chỉ có hiệu lực ở token mới. Khi gặp 403, làm mới token một lần và chỉ
// gửi lại request nếu quyền trong token đã thay đổi; hạn chế tần suất để 403 hợp lệ không gây refresh liên tục.
const FORBIDDEN_REFRESH_MIN_INTERVAL_MS = 30_000;
let lastForbiddenRefreshAt = 0;

function permissionKey(token: string | undefined): string {
	const permissions = token ? decodeJwtPayload<JwtClaims>(token)?.permissions ?? [] : [];
	return [...permissions].sort().join(',');
}

async function refreshIfPermissionsChanged(): Promise<string | null> {
	const before = getTokens()?.accessToken;
	if (Date.now() - lastForbiddenRefreshAt < FORBIDDEN_REFRESH_MIN_INTERVAL_MS) {
		return null;
	}
	lastForbiddenRefreshAt = Date.now();
	refreshPromise ??= refreshAccessToken().finally(() => {
		refreshPromise = null;
	});
	const after = await refreshPromise;
	return after && permissionKey(after) !== permissionKey(before) ? after : null;
}

httpClient.interceptors.response.use(
	(response) => response,
	async (error) => {
		const original = error.config as RetryableConfig | undefined;
		const status = error.response?.status;
		const isAuthEndpoint = original?.url?.startsWith('/auth/');

		if (status === 401 && original && !original._retry && !isAuthEndpoint) {
			original._retry = true;
			refreshPromise ??= refreshAccessToken().finally(() => {
				refreshPromise = null;
			});
			const newAccessToken = await refreshPromise;
			if (newAccessToken) {
				original.headers.set('Authorization', `Bearer ${newAccessToken}`);
				return httpClient(original);
			}
		}

		if (status === 403 && original && !original._retryForbidden && !isAuthEndpoint) {
			original._retryForbidden = true;
			const newAccessToken = await refreshIfPermissionsChanged();
			if (newAccessToken) {
				original.headers.set('Authorization', `Bearer ${newAccessToken}`);
				return httpClient(original);
			}
		}

		return Promise.reject(error);
	},
);
