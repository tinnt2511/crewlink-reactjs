import type { EmployeeAssignmentResponse, ReassignEmployeeRequest } from '../types/api';
import { httpClient } from './httpClient';

export const assignmentsApi = {
	reassign: (employeeId: string, payload: ReassignEmployeeRequest) =>
		httpClient
			.post<EmployeeAssignmentResponse>(`/employees/${employeeId}/assignments`, payload)
			.then((res) => res.data),
};
