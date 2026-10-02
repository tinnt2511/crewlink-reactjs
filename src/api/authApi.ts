import type { AuthLoginResponse, LoginRequest, MfaSetupResponse, TokenPairResponse } from '../types/api';
import { httpClient } from './httpClient';

export const authApi = {
	login: (payload: LoginRequest) =>
		httpClient.post<AuthLoginResponse>('/auth/login', payload).then((res) => res.data),
	verifyMfa: (challengeToken: string, code: string) =>
		httpClient.post<TokenPairResponse>('/auth/2fa/verify', { challengeToken, code }).then(res => res.data),
	getMfaStatus: () => httpClient.get<{ enabled: boolean }>('/auth/2fa/status').then(res => res.data),
	setupMfa: (password: string) => httpClient.post<MfaSetupResponse>('/auth/2fa/setup', { password }).then(res => res.data),
	confirmMfa: (code: string) => httpClient.post('/auth/2fa/confirm', { code }),
	disableMfa: (password: string, code: string) => httpClient.post('/auth/2fa/disable', { password, code }),
	getSsoConfig: () => httpClient.get<{ enabled: boolean; authorizationUrl: string }>('/auth/sso/config').then(res => res.data),
	exchangeSso: (code: string) => httpClient.post<AuthLoginResponse>('/auth/sso/exchange', { code }).then(res => res.data),

	logout: (refreshToken: string) => httpClient.post('/auth/logout', { refreshToken }),
};
