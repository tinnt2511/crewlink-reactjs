import type { SessionResponse } from '../types/api';
import { httpClient } from './httpClient';

export const sessionApi = {
	get: async (tenantId?: string): Promise<SessionResponse> =>
		(await httpClient.get<SessionResponse>('/me/session', { params: tenantId ? { tenantId } : undefined })).data,
};
