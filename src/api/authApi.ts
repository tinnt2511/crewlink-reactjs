import type { LoginRequest, TokenPairResponse } from '../types/api';
import { httpClient } from './httpClient';

export const authApi = {
	login: (payload: LoginRequest) =>
		httpClient.post<TokenPairResponse>('/auth/login', payload).then((res) => res.data),

	logout: (refreshToken: string) => httpClient.post('/auth/logout', { refreshToken }),
};
