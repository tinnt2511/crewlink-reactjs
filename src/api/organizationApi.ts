import { httpClient } from './httpClient';
import type {
	CreateOrgUnitRequest,
	CreateTenantRequest,
	UpdateTenantRequest,
	OrgUnitResponse,
	OrgUnitTreeNode,
	OrgUnitVersion,
	TenantResponse,
	UpdateOrgUnitVersionRequest,
} from '../types/api';

export const organizationApi = {
	// Tenants
	listTenants: async (): Promise<TenantResponse[]> => {
		const { data } = await httpClient.get<TenantResponse[]>('/organizations/tenants');
		return data;
	},

	createTenant: async (body: CreateTenantRequest): Promise<TenantResponse> => {
		const { data } = await httpClient.post<TenantResponse>('/organizations/tenants', body);
		return data;
	},

	updateTenant: async (id: string, body: UpdateTenantRequest): Promise<TenantResponse> => {
		return (await httpClient.put<TenantResponse>(`/organizations/tenants/${id}`, body)).data;
	},

	// Org Units
	listOrgUnits: async (tenantId?: string): Promise<OrgUnitResponse[]> => {
		const { data } = await httpClient.get<OrgUnitResponse[]>('/organizations/units', {
			params: { tenantId },
		});
		return data;
	},

	getTree: async (tenantId?: string, atDate?: string): Promise<OrgUnitTreeNode[]> => {
		const { data } = await httpClient.get<OrgUnitTreeNode[]>('/organizations/units/tree', {
			params: { tenantId, atDate },
		});
		return data;
	},

	listVersions: async (orgUnitId: string): Promise<OrgUnitVersion[]> => {
		const { data } = await httpClient.get<OrgUnitVersion[]>(`/organizations/units/${orgUnitId}/versions`);
		return data;
	},

	createOrgUnit: async (body: CreateOrgUnitRequest): Promise<OrgUnitResponse> => {
		const { data } = await httpClient.post<OrgUnitResponse>('/organizations/units', body);
		return data;
	},

	updateVersion: async (orgUnitId: string, body: UpdateOrgUnitVersionRequest): Promise<OrgUnitResponse> => {
		const { data } = await httpClient.post<OrgUnitResponse>(`/organizations/units/${orgUnitId}/version`, body);
		return data;
	},
};
