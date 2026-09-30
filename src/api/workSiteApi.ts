import { httpClient } from './httpClient';
import type {
	CreateWorkSiteRequest,
	UpdateWorkSiteRequest,
	WorkSiteResponse,
} from '../types/api';

export const workSiteApi = {
	listWorkSites: async (tenantId?: string): Promise<WorkSiteResponse[]> => {
		const { data } = await httpClient.get<WorkSiteResponse[]>('/organizations/worksites', {
			params: { tenantId },
		});
		return data;
	},

	getWorkSite: async (id: string): Promise<WorkSiteResponse> => {
		const { data } = await httpClient.get<WorkSiteResponse>(`/organizations/worksites/${id}`);
		return data;
	},

	createWorkSite: async (body: CreateWorkSiteRequest): Promise<WorkSiteResponse> => {
		const { data } = await httpClient.post<WorkSiteResponse>('/organizations/worksites', body);
		return data;
	},

	updateWorkSite: async (id: string, body: UpdateWorkSiteRequest): Promise<WorkSiteResponse> => {
		const { data } = await httpClient.put<WorkSiteResponse>(`/organizations/worksites/${id}`, body);
		return data;
	},
};
