import { httpClient } from './httpClient';

export interface AffectedRun { runId: string; year: number; month: number; lineIds: string[] }
export interface AffectedRuns { employeeId: string | null; date: string | null; adjustmentId: string | null; runs: AffectedRun[] }
export interface ApproverStep {
	level: number; orgUnitId: string; orgUnitName: string; approverEmployeeId: string; code: string; fullName: string;
	managerEmployeeId: string | null; delegated: boolean; delegationId: string | null;
}
export interface ApproverChain { employeeId: string; date: string; orgUnitId: string; orgUnitName: string; approvers: ApproverStep[] }
export interface ScopeView { managerEmployeeId: string; from: string; to: string; employeeIds: string[] }

export interface SuccessionCandidate { employeeId: string; code: string; fullName: string; source: 'CHILD_UNIT_HEAD' | 'MEMBER' }
export interface SuccessionRisk {
	orgUnitId: string; orgUnitCode: string | null; orgUnitName: string | null; reason: 'NO_HEAD' | 'HEAD_INACTIVE' | 'HEAD_ON_LEAVE';
	headEmployeeId: string | null; headName: string | null; leaveFrom: string | null; leaveTo: string | null; candidates: SuccessionCandidate[];
}

export interface SimUnit { id: string; name: string | null }
export interface SimScopeChange { managerEmployeeId: string; managerName: string | null; viaUnit: SimUnit }
export interface MoveSimulation { unit: SimUnit; currentParent: SimUnit | null; newParent: SimUnit | null; movedUnits: number; movedEmployees: number; losing: SimScopeChange[]; gaining: SimScopeChange[] }

const graph = (tenantId: string) => `/graph/tenants/${tenantId}`;

export const graphApi = {
	/** Ngày công (hoặc chỉnh sửa công) ảnh hưởng tới kỳ lương nào. */
	affectedRuns: async (tenantId: string, employeeId: string, date: string) =>
		(await httpClient.get<AffectedRuns>(`${graph(tenantId)}/attendance/affected-runs`, { params: { employeeId, date } })).data,
	approvers: async (tenantId: string, employeeId: string, date?: string, levels = 3) =>
		(await httpClient.get<ApproverChain>(`${graph(tenantId)}/approvers`, { params: { employeeId, date, levels } })).data,
	succession: async (tenantId: string, date: string, leaveWithinDays: number) =>
		(await httpClient.get<SuccessionRisk[]>(`${graph(tenantId)}/org/succession`, { params: { date, leaveWithinDays } })).data,
	simulateMove: async (tenantId: string, unitId: string, newParentId: string | undefined, date: string) =>
		(await httpClient.get<MoveSimulation>(`${graph(tenantId)}/org/units/${unitId}/simulate-move`, { params: { newParentId, date } })).data,
	scopeOf: async (tenantId: string, managerEmployeeId: string, from: string, to: string) =>
		(await httpClient.get<ScopeView>(`${graph(tenantId)}/scope`, { params: { managerEmployeeId, from, to } })).data,
	myScope: async (tenantId: string, from: string, to: string) =>
		(await httpClient.get<ScopeView>(`${graph(tenantId)}/scope/me`, { params: { from, to } })).data,
};
