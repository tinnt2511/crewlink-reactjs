import { httpClient } from './httpClient';

export type DocumentStatus = 'DRAFT' | 'ACTIVE' | 'EXPIRED' | 'SUPERSEDED' | 'ARCHIVED';
export interface DocumentGroup { id: string; code: string; name: string; sortOrder: number; parentId: string | null }
export interface DocumentFileVersion { id: string; fileId: string; versionNo: number; filename: string; uploadedBy: string | null; uploadedAt: string }
export interface CompanyDocument {
	id: string; groupId: string; title: string; docType: string | null; ownerUserId: string | null; status: DocumentStatus;
	effectiveFrom: string | null; effectiveTo: string | null; supersedesId: string | null; confidential: boolean;
	latestFile: DocumentFileVersion | null; updatedAt: string;
}
export interface DocumentRequest { groupId: string; title: string; docType?: string; effectiveFrom?: string; effectiveTo?: string; confidential: boolean }
export interface SupersedeRequest { title: string; effectiveFrom: string; effectiveTo?: string }

const base = (t: string) => `/documents/tenants/${t}`;

export const documentApi = {
	groups: async (t: string) => (await httpClient.get<DocumentGroup[]>(`${base(t)}/groups`)).data,
	seedGroups: async (t: string) => (await httpClient.post<DocumentGroup[]>(`${base(t)}/groups/defaults`)).data,
	createGroup: async (t: string, body: { code: string; name: string }) => (await httpClient.post<DocumentGroup>(`${base(t)}/groups`, body)).data,
	list: async (t: string, params: { groupId?: string; status?: string; expiringWithinDays?: number }) => (await httpClient.get<CompanyDocument[]>(`${base(t)}/documents`, { params })).data,
	get: async (t: string, id: string) => (await httpClient.get<{ document: CompanyDocument; files: DocumentFileVersion[] }>(`${base(t)}/documents/${id}`)).data,
	create: async (t: string, body: DocumentRequest) => (await httpClient.post<CompanyDocument>(`${base(t)}/documents`, body)).data,
	update: async (t: string, id: string, body: DocumentRequest) => (await httpClient.put<CompanyDocument>(`${base(t)}/documents/${id}`, body)).data,
	upload: async (t: string, id: string, file: File) => {
		const data = new FormData(); data.append('file', file);
		return (await httpClient.post<DocumentFileVersion>(`${base(t)}/documents/${id}/files`, data)).data;
	},
	activate: async (t: string, id: string) => (await httpClient.post<CompanyDocument>(`${base(t)}/documents/${id}/activate`)).data,
	supersede: async (t: string, id: string, body: SupersedeRequest) => (await httpClient.post<CompanyDocument>(`${base(t)}/documents/${id}/supersede`, body)).data,
	downloadUrl: async (t: string, id: string, fileId: string) => (await httpClient.get<{ url: string; expiresInSeconds: number }>(`${base(t)}/documents/${id}/files/${fileId}/url`)).data,
};
