import { httpClient } from './httpClient';

export interface CompanyContext {
	mode: 'SINGLE' | 'MULTIPLE';
	/** EMPLOYEE: công ty của nhân viên đăng nhập; FIRST: công ty đầu tiên. */
	source: 'EMPLOYEE' | 'FIRST';
	companyId: string | null;
	companyCode: string | null;
	companyName: string | null;
}

export const companyApi = {
	context: async (): Promise<CompanyContext> => (await httpClient.get<CompanyContext>('/me/company-context')).data,
};
