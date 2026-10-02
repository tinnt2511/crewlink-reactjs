import type { EmployeeAssignmentResponse, ReassignEmployeeRequest } from '../types/api';
import { httpClient } from './httpClient';

export const assignmentsApi = {
	reassign: (employeeId: string, payload: ReassignEmployeeRequest) =>
		httpClient
			.post<EmployeeAssignmentResponse>(`/employees/${employeeId}/assignments`, payload)
			.then((res) => res.data),
	history: (employeeId: string, params?: { from?: string; to?: string }) =>
		httpClient.get<EmployeeAssignmentResponse[]>(`/employees/${employeeId}/assignments`, { params }).then((res) => res.data),
};
