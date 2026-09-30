import { httpClient } from './httpClient';
export interface SettingResponse {
	key: string;
	value: string | number | boolean | object;
	type: 'STRING' | 'INTEGER' | 'BOOLEAN' | 'DECIMAL' | 'JSON';
	resolvedFrom: 'USER' | 'TENANT' | 'SYSTEM';
	description: string;
}
export const settingsApi = {
	list: async (tenantId: string) => (await httpClient.get<SettingResponse[]>('/settings/tenant', { params: { tenantId } })).data,
	update: async (tenantId: string, key: string, value: unknown) => { await httpClient.put('/settings/tenant', { tenantId, key, value }); },
};
