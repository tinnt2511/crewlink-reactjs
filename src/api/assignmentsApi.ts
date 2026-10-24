import type { EmployeeAssignmentResponse, ReassignEmployeeRequest } from '../types/api';
import { httpClient } from './httpClient';

export interface UpdateEmployeeAssignmentRequest extends Omit<ReassignEmployeeRequest, 'effectiveFrom'> {}

export const assignmentsApi = {
	reassign: (employeeId: string, payload: ReassignEmployeeRequest) =>
		httpClient
			.post<EmployeeAssignmentResponse>(`/employees/${employeeId}/assignments`, payload)
			.then((res) => res.data),
	correct: (employeeId: string, assignmentId: string, payload: UpdateEmployeeAssignmentRequest) =>
		httpClient
			.put<EmployeeAssignmentResponse>(`/employees/${employeeId}/assignments/${assignmentId}`, payload)
			.then((res) => res.data),
	cancel: (employeeId: string, assignmentId: string, reason: string) =>
		httpClient
			.post<EmployeeAssignmentResponse>(`/employees/${employeeId}/assignments/${assignmentId}/cancel`, { reason })
			.then((res) => res.data),
	history: (employeeId: string, params?: { from?: string; to?: string }) =>
		httpClient.get<EmployeeAssignmentResponse[]>(`/employees/${employeeId}/assignments`, { params }).then((res) => res.data),
};
