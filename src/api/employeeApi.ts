import { httpClient } from './httpClient';
import type {
	CreateEmployeeRequest,
	UpdatePositionRequest,
	JobLevelRequest,
	StaffingResponse,
	CreatePositionRequest,
	EmployeeResponse,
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

	updatePosition: async (id: string, body: UpdatePositionRequest) =>
		(await httpClient.put<PositionResponse>(`/employees/positions/${id}`, body)).data,
	deletePosition: async (id: string) => { await httpClient.delete(`/employees/positions/${id}`); },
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
