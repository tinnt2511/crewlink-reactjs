import { httpClient } from './httpClient';
import type {
	CreateEmployeeRequest,
	UpdatePositionRequest,
	JobLevelRequest,
	StaffingResponse,
	CreatePositionRequest,
	EmployeeResponse,
	EmergencyContactResponse,
	EmergencyContactRequest,
	SocialVisibility,
	SocialEmployeeProfile,
	BankAccountResponse,
	CreateBankAccountRequest,
	UpdateBankAccountRequest,
	DependentRequest,
	DependentResponse,
	JobLevelResponse,
	PositionResponse,
	UpdateEmployeeRequest,
} from '../types/api';

export const employeeApi = {
	// Employees
	listEmployees: async (params?: { tenantId?: string; keyword?: string; status?: string }): Promise<EmployeeResponse[]> => {
		const { data } = await httpClient.get<EmployeeResponse[]>('/employees', { params });
		return data;
	},

	getEmployee: async (id: string): Promise<EmployeeResponse> => {
		const { data } = await httpClient.get<EmployeeResponse>(`/employees/${id}`);
		return data;
	},

	createEmployee: async (body: CreateEmployeeRequest): Promise<EmployeeResponse> => {
		const { data } = await httpClient.post<EmployeeResponse>('/employees', body);
		return data;
	},

	updateEmployee: async (id: string, body: UpdateEmployeeRequest): Promise<EmployeeResponse> => {
		const { data } = await httpClient.put<EmployeeResponse>(`/employees/${id}`, body);
		return data;
	},

	listEmergencyContacts: async (employeeId: string): Promise<EmergencyContactResponse[]> =>
		(await httpClient.get<EmergencyContactResponse[]>(`/employees/${employeeId}/emergency-contacts`)).data,
	getEmergencyContact: async (employeeId: string, id: string): Promise<EmergencyContactResponse> =>
		(await httpClient.get<EmergencyContactResponse>(`/employees/${employeeId}/emergency-contacts/${id}`)).data,
	createEmergencyContact: async (employeeId: string, body: EmergencyContactRequest): Promise<EmergencyContactResponse> =>
		(await httpClient.post<EmergencyContactResponse>(`/employees/${employeeId}/emergency-contacts`, body)).data,
	updateEmergencyContact: async (employeeId: string, id: string, body: EmergencyContactRequest): Promise<EmergencyContactResponse> =>
		(await httpClient.put<EmergencyContactResponse>(`/employees/${employeeId}/emergency-contacts/${id}`, body)).data,
	makePrimaryEmergencyContact: async (employeeId: string, id: string): Promise<EmergencyContactResponse> =>
		(await httpClient.put<EmergencyContactResponse>(`/employees/${employeeId}/emergency-contacts/${id}/primary`)).data,
	archiveEmergencyContact: async (employeeId: string, id: string): Promise<void> => {
		await httpClient.delete(`/employees/${employeeId}/emergency-contacts/${id}`);
	},
	getSocialProfile: async (id: string): Promise<SocialEmployeeProfile> =>
		(await httpClient.get<SocialEmployeeProfile>(`/employees/${id}/social-profile`)).data,
	getSocialVisibility: async (id: string): Promise<SocialVisibility> =>
		(await httpClient.get<SocialVisibility>(`/employees/${id}/social-visibility`)).data,
	updateSocialVisibility: async (id: string, body: SocialVisibility): Promise<SocialVisibility> =>
		(await httpClient.put<SocialVisibility>(`/employees/${id}/social-visibility`, body)).data,

	listBankAccounts: async (employeeId: string): Promise<BankAccountResponse[]> =>
		(await httpClient.get<BankAccountResponse[]>(`/employees/${employeeId}/bank-accounts`)).data,
	getBankAccount: async (employeeId: string, id: string): Promise<BankAccountResponse> =>
		(await httpClient.get<BankAccountResponse>(`/employees/${employeeId}/bank-accounts/${id}`)).data,
	createBankAccount: async (employeeId: string, body: CreateBankAccountRequest): Promise<BankAccountResponse> =>
		(await httpClient.post<BankAccountResponse>(`/employees/${employeeId}/bank-accounts`, body)).data,
	updateBankAccount: async (employeeId: string, id: string, body: UpdateBankAccountRequest): Promise<BankAccountResponse> =>
		(await httpClient.put<BankAccountResponse>(`/employees/${employeeId}/bank-accounts/${id}`, body)).data,
	makePrimaryBankAccount: async (employeeId: string, id: string): Promise<BankAccountResponse> =>
		(await httpClient.put<BankAccountResponse>(`/employees/${employeeId}/bank-accounts/${id}/primary`)).data,
	archiveBankAccount: async (employeeId: string, id: string): Promise<void> => {
		await httpClient.delete(`/employees/${employeeId}/bank-accounts/${id}`);
	},

	listDependents: async (employeeId: string, atDate?: string): Promise<DependentResponse[]> =>
		(await httpClient.get<DependentResponse[]>(`/employees/${employeeId}/dependents`, { params: { atDate } })).data,
	getDependent: async (employeeId: string, id: string): Promise<DependentResponse> =>
		(await httpClient.get<DependentResponse>(`/employees/${employeeId}/dependents/${id}`)).data,
	createDependent: async (employeeId: string, body: DependentRequest): Promise<DependentResponse> =>
		(await httpClient.post<DependentResponse>(`/employees/${employeeId}/dependents`, body)).data,
	updateDependent: async (employeeId: string, id: string, body: DependentRequest): Promise<DependentResponse> =>
		(await httpClient.put<DependentResponse>(`/employees/${employeeId}/dependents/${id}`, body)).data,
	archiveDependent: async (employeeId: string, id: string): Promise<void> => {
		await httpClient.delete(`/employees/${employeeId}/dependents/${id}`);
	},

	updatePosition: async (id: string, body: UpdatePositionRequest) =>
		(await httpClient.put<PositionResponse>(`/employees/positions/${id}`, body)).data,
	deletePosition: async (id: string) => { await httpClient.delete(`/employees/positions/${id}`); },
	getAllStaffing: async (orgUnitId: string | undefined, atDate: string) =>
		(await httpClient.get<StaffingResponse[]>('/employees/positions/staffing', { params: { orgUnitId, atDate } })).data,
	getStaffing: async (id: string, atDate: string) =>
		(await httpClient.get<StaffingResponse>(`/employees/positions/${id}/staffing`, { params: { atDate } })).data,
	createJobLevel: async (body: JobLevelRequest) =>
		(await httpClient.post<JobLevelResponse>('/employees/positions/job-levels', body)).data,
	updateJobLevel: async (id: string, body: JobLevelRequest) =>
		(await httpClient.put<JobLevelResponse>(`/employees/positions/job-levels/${id}`, body)).data,
	deleteJobLevel: async (id: string) => { await httpClient.delete(`/employees/positions/job-levels/${id}`); },

	// Positions & Job Levels
	listPositions: async (orgUnitId?: string): Promise<PositionResponse[]> => {
		const { data } = await httpClient.get<PositionResponse[]>('/employees/positions', {
			params: { orgUnitId },
		});
		return data;
	},

	listJobLevels: async (): Promise<JobLevelResponse[]> => {
		const { data } = await httpClient.get<JobLevelResponse[]>('/employees/positions/job-levels');
		return data;
	},

	createPosition: async (body: CreatePositionRequest): Promise<PositionResponse> => {
		const { data } = await httpClient.post<PositionResponse>('/employees/positions', body);
		return data;
	},
};
