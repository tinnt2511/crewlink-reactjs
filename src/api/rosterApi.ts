import { httpClient } from './httpClient';

export interface RosterSkill { id: string; tenantId: string; code: string; name: string }
export interface RosterLine { id: string; tenantId: string; code: string; name: string; requirements: Record<string, number> }
export interface RosterSlot { id: string; tenantId: string; lineId: string; workDate: string; startAt: string; endAt: string; memberIds: string[]; minMembers?: number }
export interface SwapWant { id: string; tenantId: string; employeeId: string; slotId: string }

export interface SwapCycleStep { employeeId: string; code: string; fullName: string; givesSlotId: string; receivesSlotId: string }
export interface SwapCycleSuggestion { length: number; steps: SwapCycleStep[] }
export interface ReplacementCandidate { employeeId: string; code: string; fullName: string; otHoursMonth: number; otHoursAfter: number; skillScore: number }
export interface ReplacementSuggestion { slotId: string; workDate: string; slotHours: number; otCapHours: number; candidates: ReplacementCandidate[] }
export interface SkillRisk { skillId: string; code: string; name: string; holders: number; lines: number; minQualifiedHolders: number; betweenness: number; singlePoint: boolean }

export type SwapCycleStatus = 'PROPOSED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
export interface SwapCycleStepView {
	employeeId: string; employeeCode: string; employeeName: string;
	givesSlotId: string; givesDate: string; givesLineName: string; givesStartAt: string; givesEndAt: string;
	receivesSlotId: string; receivesDate: string; receivesLineName: string; receivesStartAt: string; receivesEndAt: string;
}
export interface SwapCycleParticipantView { employeeId: string; employeeCode: string; employeeName: string; status: 'PENDING' | 'ACCEPTED' | 'REJECTED'; respondedAt: string | null; reason: string | null }
export interface SwapCycleProposal {
	id: string; tenantId: string; status: SwapCycleStatus; proposerEmployeeId: string; createdAt: string; expiresAt: string;
	resolvedAt: string | null; reason: string | null; validationReasons: string[];
	steps: SwapCycleStepView[]; participants: SwapCycleParticipantView[];
}

export interface ShortageAbsent { employeeId: string; code: string | null; fullName: string | null; reason: 'ON_LEAVE' | 'INACTIVE' }
export interface Shortage {
	slotId: string; lineId: string; lineName: string | null; workDate: string; startAt: string; endAt: string;
	minMembers: number; assigned: number; available: number; missing: number; absent: ShortageAbsent[];
}

export interface PolicyAssignment { id: string; targetType: 'TENANT' | 'ORG_UNIT' | 'POSITION' | 'EMPLOYEE'; targetId: string | null; effectiveFrom: string; effectiveTo: string | null }
export interface Policy { id: string; tenantId: string; type: 'SALARY' | 'OVERTIME' | 'ALLOWANCE' | 'LEAVE'; name: string; value: Record<string, unknown> | null; assignments: PolicyAssignment[] }
export interface PolicyCandidate { policyId: string; policyName: string; level: string; targetId: string | null; depth: number; assignmentId: string; effectiveFrom: string; effectiveTo: string | null }
export interface PolicyResolution { policyId: string; type: string; name: string; value: Record<string, unknown> | null; candidates: PolicyCandidate[] }

export interface PolicyCoverage { type: string; date: string; activeEmployees: number; byLevel: Record<string, number>; uncovered: number; uncoveredEmployeeIds: string[] }
export interface CrossTrainingSuggestion {
	skillId: string; skillCode: string; skillName: string; singlePoint: boolean; lineId: string; lineName: string | null;
	requiredLevel: number; currentLevel: number; employeeId: string; employeeCode: string; employeeName: string;
}

export interface SyncLatency { windowMinutes: number; completed: number; incomplete: number; p50Seconds: number | null; p95Seconds: number | null; maxSeconds: number | null }
export interface ReconcileReport {
	tenantId: string | null; driftBefore: number; postgresNodes: number; postgresEdges: number;
	neo4jNodesBefore: number; neo4jEdgesBefore: number; neo4jNodesAfter: number; neo4jEdgesAfter: number;
	rebuiltRuns: number; tenants: ReconcileReport[] | null;
}

export interface PositionRequirement { skillId: string; skillCode: string; skillName: string; minLevel: number }
export interface PositionCandidate { employeeId: string; code: string; fullName: string; surplus: number; levels: Record<string, number> }
export interface PositionCandidates { positionId: string; positionTitle: string; requirementsConfigured: boolean; requirements: PositionRequirement[]; candidates: PositionCandidate[] }

const roster = (tenantId: string) => `/roster/tenants/${tenantId}`;
const graph = (tenantId: string) => `/graph/tenants/${tenantId}`;

export const rosterApi = {
	skills: async (t: string) => (await httpClient.get<RosterSkill[]>(`${roster(t)}/skills`)).data,
	lines: async (t: string) => (await httpClient.get<RosterLine[]>(`${roster(t)}/lines`)).data,
	createSkill: async (t: string, body: { code: string; name: string }) => (await httpClient.post<RosterSkill>(`${roster(t)}/skills`, body)).data,
	createLine: async (t: string, body: { code: string; name: string; requirements: { skillId: string; minLevel: number }[] }) => (await httpClient.post<RosterLine>(`${roster(t)}/lines`, body)).data,
	setEmployeeSkills: async (t: string, employeeId: string, levels: Record<string, number>) => (await httpClient.put<{ employeeId: string; levels: Record<string, number> }>(`${roster(t)}/employees/${employeeId}/skills`, { levels })).data,
	createSlot: async (t: string, body: { lineId: string; workDate: string; startAt: string; endAt: string; memberIds: string[]; minMembers?: number }) => (await httpClient.post<RosterSlot>(`${roster(t)}/slots`, body)).data,
	setMinMembers: async (t: string, slotId: string, minMembers: number) => (await httpClient.put<RosterSlot>(`${roster(t)}/slots/${slotId}/min-members`, { minMembers })).data,
	shortages: async (t: string, from: string, to: string) => (await httpClient.get<Shortage[]>(`${graph(t)}/roster/shortages`, { params: { from, to } })).data,
	setSlotMembers: async (t: string, slotId: string, memberIds: string[]) => (await httpClient.put<RosterSlot>(`${roster(t)}/slots/${slotId}/members`, { memberIds })).data,
	slots: async (t: string, from: string, to: string) => (await httpClient.get<RosterSlot[]>(`${roster(t)}/slots`, { params: { from, to } })).data,
	createSwapWant: async (t: string, employeeId: string, slotId: string) => (await httpClient.post<SwapWant>(`${roster(t)}/swap-wants`, { employeeId, slotId })).data,
	removeSwapWant: async (t: string, id: string) => { await httpClient.delete(`${roster(t)}/swap-wants/${id}`); },
	proposals: async (t: string, employeeId?: string) => (await httpClient.get<SwapCycleProposal[]>(`${roster(t)}/swap-cycles/proposals`, { params: { employeeId } })).data,
	propose: async (t: string, body: { proposerEmployeeId: string; steps: { employeeId: string; givesSlotId: string; receivesSlotId: string }[]; expiryHours?: number }) =>
		(await httpClient.post<SwapCycleProposal>(`${roster(t)}/swap-cycles/proposals`, body)).data,
	respond: async (t: string, id: string, employeeId: string, decision: 'ACCEPT' | 'REJECT', reason?: string) =>
		(await httpClient.post<SwapCycleProposal>(`${roster(t)}/swap-cycles/proposals/${id}/responses`, { employeeId, decision, reason })).data,
	cancel: async (t: string, id: string, employeeId: string) =>
		(await httpClient.post<SwapCycleProposal>(`${roster(t)}/swap-cycles/proposals/${id}/cancel`, null, { params: { employeeId } })).data,
	replacements: async (t: string, slotId: string, absentEmployeeId?: string) =>
		(await httpClient.get<ReplacementSuggestion>(`${graph(t)}/roster/slots/${slotId}/replacements`, { params: { absentEmployeeId, limit: 5 } })).data,
	swapCycles: async (t: string, from: string, to: string, employeeId?: string) =>
		(await httpClient.get<SwapCycleSuggestion[]>(`${graph(t)}/roster/swap-cycles`, { params: { from, to, employeeId } })).data,
	crossTraining: async (t: string) => (await httpClient.get<CrossTrainingSuggestion[]>(`${graph(t)}/roster/cross-training`)).data,
	positionRequirements: async (t: string, positionId: string) => (await httpClient.get<PositionRequirement[]>(`${roster(t)}/positions/${positionId}/requirements`)).data,
	setPositionRequirements: async (t: string, positionId: string, minLevels: Record<string, number>) =>
		(await httpClient.put<PositionRequirement[]>(`${roster(t)}/positions/${positionId}/requirements`, { minLevels })).data,
	positionCandidates: async (t: string, positionId: string, leaveWithinDays = 14, limit = 10) =>
		(await httpClient.get<PositionCandidates>(`${graph(t)}/org/positions/${positionId}/candidates`, { params: { leaveWithinDays, limit } })).data,
	skillRisks: async (t: string) => (await httpClient.get<SkillRisk[]>(`${graph(t)}/roster/skill-risks`)).data,
};

export const policyApi = {
	coverage: async (t: string, type: string, date: string) => (await httpClient.get<PolicyCoverage>(`${graph(t)}/policies/coverage`, { params: { type, date } })).data,
	create: async (t: string, body: { type: string; name: string; value: Record<string, unknown> | null }) => (await httpClient.post<Policy>(`/policy/tenants/${t}/policies`, body)).data,
	assign: async (t: string, id: string, body: { targetType: string; targetId: string | null; effectiveFrom: string; effectiveTo: string | null }) =>
		(await httpClient.post<Policy>(`/policy/tenants/${t}/policies/${id}/assignments`, body)).data,
	endAssignment: async (t: string, id: string, assignmentId: string, effectiveTo: string) =>
		(await httpClient.put<Policy>(`/policy/tenants/${t}/policies/${id}/assignments/${assignmentId}/end`, { effectiveTo })).data,
	list: async (t: string) => (await httpClient.get<Policy[]>(`/policy/tenants/${t}/policies`)).data,
	resolve: async (t: string, employeeId: string, type: string, date: string) =>
		(await httpClient.get<PolicyResolution>(`${graph(t)}/policies/resolve`, { params: { employeeId, type, date } })).data,
};

export const graphAdminApi = {
	syncLatency: async (minutes = 60) => (await httpClient.get<SyncLatency>('/graph/sync-latency', { params: { minutes } })).data,
	reconcile: async (tenantId: string) => (await httpClient.post<ReconcileReport>('/graph/reconcile', null, { params: { tenantId } })).data,
};
