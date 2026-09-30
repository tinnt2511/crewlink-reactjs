import axios, { type InternalAxiosRequestConfig } from 'axios';

import type { TokenPairResponse } from '../types/api';
import { getTokens, setTokens } from './tokenStore';

interface RetryableConfig extends InternalAxiosRequestConfig {
	_retry?: boolean;
}

export const httpClient = axios.create({ baseURL: '/api' });

httpClient.interceptors.request.use((config) => {
	const tokens = getTokens();
	if (tokens?.accessToken) {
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

		return Promise.reject(error);
	},
);
