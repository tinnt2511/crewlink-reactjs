import axios from 'axios';
import { httpClient } from './httpClient';

export interface ContractTemplate {
	id: string; tenantId: string; code: string; version: number; name: string; body: string; termMonths?: number | null;
}
export interface ParsedContractTemplate { body: string }
export interface ContractDocument {
	id: string; tenantId: string; employeeId: string; templateId: string; parentContractId: string | null;
	kind: 'CONTRACT' | 'ADDENDUM'; effectiveFrom: string; effectiveTo: string | null;
	status: 'DRAFT' | 'PENDING_SIGNATURE' | 'SIGNED' | 'CANCELLED';
	generatedFileId: string; signedFileId: string | null; signatureRequestId: string | null;
}
export interface ContractAlert { id: string; tenantId: string; contractId: string; dueOn: string }
export interface SignatureRequest {
	id: string; tenantId: string; documentType: string; documentId: string; status: string;
	providerCode?: string | null; signedFileId?: string | null;
}
export const contractApi = {
	templates: async (tenantId: string) => (await httpClient.get<ContractTemplate[]>(`/contracts/tenants/${tenantId}/templates`)).data,
	createTemplate: async (tenantId: string, body: { code: string; name: string; body: string; termMonths?: number | null }) =>
		(await httpClient.post<ContractTemplate>(`/contracts/tenants/${tenantId}/templates`, body)).data,
	parseTemplate: async (tenantId: string, file: File) => {
		const form = new FormData();
		form.append('file', file);
		return (await httpClient.post<ParsedContractTemplate>(`/contracts/tenants/${tenantId}/templates/parse`, form)).data;
	},
	documents: async (tenantId: string, employeeId: string) =>
		(await httpClient.get<ContractDocument[]>(`/contracts/tenants/${tenantId}/documents`, { params: { employeeId } })).data,
	createDocument: async (tenantId: string, body: { employeeId: string; templateId: string; effectiveFrom: string; effectiveTo?: string | null; parentContractId?: string | null }) =>
		(await httpClient.post<ContractDocument>(`/contracts/tenants/${tenantId}/documents`, body)).data,
	document: async (tenantId: string, id: string) => (await httpClient.get<ContractDocument>(`/contracts/tenants/${tenantId}/documents/${id}`)).data,
	alerts: async (tenantId: string) => (await httpClient.get<ContractAlert[]>(`/contracts/tenants/${tenantId}/expiry-alerts`)).data,
	requestSignature: async (tenantId: string, id: string, signerUserId: string) =>
		(await httpClient.post<ContractDocument>(`/contracts/tenants/${tenantId}/documents/${id}/signature-requests`, { signerUserId })).data,
	activateManually: async (tenantId: string, id: string) =>
		(await httpClient.post<ContractDocument>(`/contracts/tenants/${tenantId}/documents/${id}/manual-signature`)).data,
	getSignature: async (tenantId: string, id: string) =>
		(await httpClient.get<SignatureRequest>(`/signatures/tenants/${tenantId}/requests/${id}`)).data,
	pollSignature: async (tenantId: string, id: string) =>
		(await httpClient.post<SignatureRequest>(`/signatures/tenants/${tenantId}/requests/${id}/poll`)).data,
};

export interface Shift {
	id: string; tenantId: string; code: string; name: string; mode: 'FIXED' | 'ROTATING'; shiftStart: string; shiftEnd: string; breakMinutes: number; toleranceMinutes: number; active: boolean;
}
export interface Schedule {
	id: string; tenantId: string; employeeId: string; workSiteId: string; shiftPatternId: string; workDate: string;
}
export interface Punch {
	id: string; employeeId: string; workSiteId: string; source: string; direction: 'IN' | 'OUT';
	externalEventId: string; occurredAt: string; actorUserId: string | null;
}
export interface Explanation {
	id: string; employeeId: string; workDate: string; reason: string; status: string; approvalRequestId: string;
}
export interface MonthLine {
	id: string; closureId: string; employeeId: string; workedMinutes: number; daysPresent: number; explanationDays: number;
}
export interface DailyAttendance {
	employeeId: string; employeeCode: string | null; employeeName: string | null; workDate: string; shiftPatternId: string | null;
	dayType: 'WORKDAY' | 'REST' | 'HOLIDAY'; status: string; workCode: string; firstIn: string | null; lastOut: string | null;
	workedMinutes: number; lateMinutes: number; earlyMinutes: number; nightMinutes: number; otWeekdayMinutes: number;
	otRestMinutes: number; otHolidayMinutes: number; paidUnits: number; anomalies: string[];
}
export interface TimesheetReview {
	orgUnitId: string; orgUnitName: string | null; year: number; month: number; status: 'PENDING_TEAM' | 'TEAM_CONFIRMED' | 'MANAGER_CONFIRMED';
	memberCount: number; anomalyCount: number; openDisputes: number; teamConfirmedAt: string | null; managerConfirmedAt: string | null;
	disputeUntil: string | null; returnReason: string | null; canTeamConfirm: boolean; canManagerConfirm: boolean;
}
export interface TimesheetDispute {
	id: string; orgUnitId: string; employeeId: string; employeeCode: string | null; employeeName: string | null; workDate: string;
	reason: string; status: 'OPEN' | 'ACCEPTED' | 'REJECTED'; resolutionNote: string | null; resolvedAt: string | null;
}
export interface PunchAdjustment {
	kind: 'MANUAL' | 'VOID'; punchId: string; replacesPunchId: string | null; employeeId: string; direction: 'IN' | 'OUT';
	occurredAt: string; reason: string; byUserId: string; at: string;
}
export interface PunchAnomalyPerson { employeeId: string; code: string | null; fullName: string | null }
export interface PunchAnomaly { kind: 'SAME_COORDINATES' | 'SITE_JUMP'; at: string; people: PunchAnomalyPerson[]; workSiteId: string | null; otherWorkSiteId: string | null; gapSeconds: number }

export type FraudKind = 'SHARED_DEVICE' | 'CO_PUNCH_PAIR' | 'CO_PUNCH_CLUSTER';
export type FraudStatus = 'OPEN' | 'RESOLVED' | 'DISMISSED';
export interface FraudSample { device: string; employeeA: string; employeeB: string; tsA: number; tsB: number; gapSeconds: number }
export interface FraudEvidence {
	rule?: string; employees?: string[]; members?: string[]; device?: string; devices?: string[]; punches?: number; count?: number; coPunches?: number;
	firstTs?: number; lastTs?: number; samples?: FraudSample[]; pairs?: { a: string; b: string; count: number; devices: string[] }[];
}
export interface FraudSuspect {
	id: string; kind: FraudKind; employeeIds: string[]; riskScore: number; windowFrom: string; windowTo: string; evidence: FraudEvidence;
	status: FraudStatus; resolutionNote: string | null; resolvedAt: string | null; detectedAt: string;
}
export interface FraudDetectReport { sharedDevices: number; pairs: number; clusters: number; coPunchEdges: number; newSuspects: number }

export const fraudApi = {
	list: async (tenantId: string, status?: FraudStatus) =>
		(await httpClient.get<FraudSuspect[]>(`/attendance/tenants/${tenantId}/fraud-suspects`, { params: { status } })).data,
	resolve: async (tenantId: string, id: string, status: 'RESOLVED' | 'DISMISSED', note?: string) =>
		(await httpClient.post<FraudSuspect>(`/attendance/tenants/${tenantId}/fraud-suspects/${id}/resolve`, { status, note })).data,
	detect: async (tenantId: string) => (await httpClient.post<FraudDetectReport>(`/graph/tenants/${tenantId}/fraud/detect`)).data,
};

export const attendanceApi = {
	punchAnomalies: async (tenantId: string, from: string, to: string, jumpMinutes: number) =>
		(await httpClient.get<PunchAnomaly[]>(`/attendance/tenants/${tenantId}/punches/anomalies`, { params: { from, to, jumpMinutes } })).data,
	shifts: async (tenantId: string) => (await httpClient.get<Shift[]>(`/attendance/tenants/${tenantId}/shifts`)).data,
	createShift: async (tenantId: string, body: { code: string; name: string; mode: string; shiftStart: string; shiftEnd: string; breakMinutes?: number; toleranceMinutes?: number }) =>
		(await httpClient.post<Shift>(`/attendance/tenants/${tenantId}/shifts`, body)).data,
	updateShift: async (tenantId: string, id: string, body: { code: string; name: string; mode: string; shiftStart: string; shiftEnd: string; breakMinutes?: number; toleranceMinutes?: number }) =>
		(await httpClient.put<Shift>(`/attendance/tenants/${tenantId}/shifts/${id}`, body)).data,
	setShiftActive: async (tenantId: string, id: string, active: boolean) =>
		(await httpClient.put<Shift>(`/attendance/tenants/${tenantId}/shifts/${id}/active`, { active })).data,
	schedules: async (tenantId: string, employeeId: string, from: string, to: string) =>
		(await httpClient.get<Schedule[]>(`/attendance/tenants/${tenantId}/schedules`, { params: { employeeId, from, to } })).data,
	createSchedule: async (tenantId: string, body: { employeeId: string; from: string; to: string; shiftPatternIds: string[] }) =>
		(await httpClient.post<Schedule[]>(`/attendance/tenants/${tenantId}/schedules`, body)).data,
	punches: async (tenantId: string, employeeId: string, from: string, to: string) =>
		(await httpClient.get<Punch[]>(`/attendance/tenants/${tenantId}/punches`, { params: { employeeId, from, to } })).data,
	/** Chấm công trên web, không kiểm tra khoảng cách; employeeId khác bản thân là chấm hộ. */
	webPunch: async (tenantId: string, body: { employeeId?: string; workSiteId?: string; eventId: string; direction: 'IN' | 'OUT' }) =>
		(await httpClient.post<Punch>(`/attendance/tenants/${tenantId}/punches/web`, body)).data,
	gpsPunch: async (tenantId: string, body: { workSiteId: string; eventId: string; direction: 'IN' | 'OUT'; latitude: number; longitude: number }) =>
		(await httpClient.post<Punch>(`/attendance/tenants/${tenantId}/punches/gps`, body)).data,
	explanations: async (tenantId: string, from: string, to: string) =>
		(await httpClient.get<Explanation[]>(`/attendance/tenants/${tenantId}/explanations`, { params: { from, to } })).data,
	explain: async (tenantId: string, body: { workDate: string; reason: string; employeeId?: string }) =>
		(await httpClient.post<Explanation>(`/attendance/tenants/${tenantId}/explanations`, body)).data,
	closeMonth: async (tenantId: string, year: number, month: number) =>
		(await httpClient.post(`/attendance/tenants/${tenantId}/month-closures`, { year, month })).data,
	daily: async (tenantId: string, employeeId: string, from: string, to: string) =>
		(await httpClient.get<DailyAttendance[]>(`/attendance/tenants/${tenantId}/daily`, { params: { employeeId, from, to } })).data,
	anomalies: async (tenantId: string, from: string, to: string) =>
		(await httpClient.get<DailyAttendance[]>(`/attendance/tenants/${tenantId}/anomalies`, { params: { from, to } })).data,
	recalculate: async (tenantId: string, body: { from: string; to: string; employeeId?: string }) =>
		(await httpClient.post<{ days: number; skippedClosedDays: number }>(`/attendance/tenants/${tenantId}/daily/recalculate`, body)).data,
	reviews: async (tenantId: string, year: number, month: number) =>
		(await httpClient.get<TimesheetReview[]>(`/attendance/tenants/${tenantId}/reviews`, { params: { year, month } })).data,
	reviewTimesheet: async (tenantId: string, orgUnitId: string, year: number, month: number) =>
		(await httpClient.get<DailyAttendance[]>(`/attendance/tenants/${tenantId}/reviews/${orgUnitId}/${year}/${month}/timesheet`)).data,
	reviewAction: async (tenantId: string, orgUnitId: string, year: number, month: number, action: 'team-confirm' | 'manager-confirm' | 'return', body: { onBehalfReason?: string; reason?: string }) =>
		(await httpClient.post<TimesheetReview>(`/attendance/tenants/${tenantId}/reviews/${orgUnitId}/${year}/${month}/${action}`, body)).data,
	disputes: async (tenantId: string, year: number, month: number) =>
		(await httpClient.get<TimesheetDispute[]>(`/attendance/tenants/${tenantId}/disputes`, { params: { year, month } })).data,
	dispute: async (tenantId: string, body: { workDate: string; reason: string }) =>
		(await httpClient.post<TimesheetDispute>(`/attendance/tenants/${tenantId}/disputes`, body)).data,
	resolveDispute: async (tenantId: string, id: string, body: { outcome: 'ACCEPTED' | 'REJECTED'; note: string }) =>
		(await httpClient.post<TimesheetDispute>(`/attendance/tenants/${tenantId}/disputes/${id}/resolve`, body)).data,
	manualPunch: async (tenantId: string, body: { employeeId: string; direction: 'IN' | 'OUT'; occurredAt: string; reason: string }) =>
		(await httpClient.post<Punch>(`/attendance/tenants/${tenantId}/punches/manual`, body)).data,
	correctPunch: async (tenantId: string, punchId: string, body: { direction?: 'IN' | 'OUT'; occurredAt: string; reason: string }) =>
		(await httpClient.post<Punch>(`/attendance/tenants/${tenantId}/punches/${punchId}/correct`, body)).data,
	voidPunch: async (tenantId: string, punchId: string, reason: string) => { await httpClient.post(`/attendance/tenants/${tenantId}/punches/${punchId}/void`, { reason }); },
	adjustments: async (tenantId: string, employeeId: string | undefined, from: string, to: string) =>
		(await httpClient.get<PunchAdjustment[]>(`/attendance/tenants/${tenantId}/punch-adjustments`, { params: { employeeId, from, to } })).data,
	wifi: async (tenantId: string, siteId: string) =>
		(await httpClient.get<import('../types/api').SiteWifi[]>(`/attendance/tenants/${tenantId}/worksites/${siteId}/wifi`)).data,
	addWifi: async (tenantId: string, siteId: string, body: { bssid: string; ssid?: string }) =>
		(await httpClient.post<import('../types/api').SiteWifi>(`/attendance/tenants/${tenantId}/worksites/${siteId}/wifi`, body)).data,
	removeWifi: async (tenantId: string, id: string) => { await httpClient.delete(`/attendance/tenants/${tenantId}/wifi/${id}`); },
	kiosks: async (tenantId: string) => (await httpClient.get<import('../types/api').Kiosk[]>(`/attendance/tenants/${tenantId}/kiosks`)).data,
	createKiosk: async (tenantId: string, body: { name: string; workSiteId: string }) =>
		(await httpClient.post<import('../types/api').KioskWithKey>(`/attendance/tenants/${tenantId}/kiosks`, body)).data,
	updateKiosk: async (tenantId: string, id: string, body: { name: string; enabled: boolean }) =>
		(await httpClient.put<import('../types/api').Kiosk>(`/attendance/tenants/${tenantId}/kiosks/${id}`, body)).data,
	rotateKiosk: async (tenantId: string, id: string) =>
		(await httpClient.post<import('../types/api').KioskWithKey>(`/attendance/tenants/${tenantId}/kiosks/${id}/rotate-key`)).data,
	qrPunch: async (tenantId: string, body: { token: string; eventId: string; direction: 'IN' | 'OUT' }) =>
		(await httpClient.post<Punch>(`/attendance/tenants/${tenantId}/punches/qr`, body)).data,
	monthLines: async (tenantId: string, year: number, month: number) =>
		(await httpClient.get<MonthLine[]>(`/attendance/tenants/${tenantId}/month-closures/${year}/${month}/lines`)).data,
};

export type LeaveKind = 'ANNUAL' | 'UNPAID' | 'STATUTORY' | 'OVERTIME' | 'BUSINESS_TRIP' | 'LATE' | 'EARLY';
export interface LeaveRequest {
	id: string; employeeId: string; kind: LeaveKind; startDate: string; endDate: string;
	requestedMinutes: number | null; reason: string; status: string; approvalRequestId: string;
}
export interface LeaveBalance {
	year: number; annualDays: number; seniorityDays: number; carriedDays: number;
	usedDays: number; pendingDays: number; remainingDays: number;
}
export const leaveApi = {
	requests: async (tenantId: string, employeeId: string, year: number) =>
		(await httpClient.get<LeaveRequest[]>(`/leave/tenants/${tenantId}/employees/${employeeId}/requests`, { params: { year } })).data,
	balance: async (tenantId: string, employeeId: string, year: number) =>
		(await httpClient.get<LeaveBalance>(`/leave/tenants/${tenantId}/employees/${employeeId}/balance`, { params: { year } })).data,
	submit: async (tenantId: string, body: { kind: LeaveKind; startDate: string; endDate: string; requestedMinutes?: number; reason: string; employeeId?: string }) =>
		(await httpClient.post<LeaveRequest>(`/leave/tenants/${tenantId}/requests`, body)).data,
};

export interface ApprovalRequest {
	id: string; tenantId: string; flowId: string; documentType: string; documentId: string;
	requesterUserId: string; currentStep: number; status: string; createdAt: string; completedAt: string | null;
	/** Người duyệt cấp đang chờ và việc người đang đăng nhập duyệt được (trực tiếp hoặc ủy quyền). */
	currentApproverUserId?: string | null; canDecide?: boolean;
}
export interface ApprovalDecision {
	id: string; requestId: string; stepOrder: number; approverUserId: string; actorUserId: string;
	decision: string; comment: string | null; decidedAt: string;
}
export interface ApprovalFlow {
	id: string; tenantId: string; documentType: string; version: number; status: string;
	effectiveFrom: string | null; effectiveTo: string | null; approverUserIds: string[];
}
export const workflowApi = {
	requests: async (tenantId: string) => (await httpClient.get<ApprovalRequest[]>(`/workflow/tenants/${tenantId}/requests`)).data,
	history: async (tenantId: string, id: string) =>
		(await httpClient.get<ApprovalDecision[]>(`/workflow/tenants/${tenantId}/requests/${id}/history`)).data,
	decide: async (tenantId: string, id: string, decision: 'APPROVED' | 'REJECTED', comment: string) =>
		(await httpClient.post<ApprovalRequest>(`/workflow/tenants/${tenantId}/requests/${id}/decisions`, { decision, comment })).data,
	flows: async (tenantId: string) => (await httpClient.get<ApprovalFlow[]>(`/workflow/tenants/${tenantId}/flows`)).data,
	createFlow: async (tenantId: string, documentType: string, approverUserIds: string[]) =>
		(await httpClient.post<ApprovalFlow>(`/workflow/tenants/${tenantId}/flows`, { documentType, approverUserIds })).data,
	activateFlow: async (tenantId: string, id: string, effectiveFrom: string) =>
		(await httpClient.put<ApprovalFlow>(`/workflow/tenants/${tenantId}/flows/${id}/activate`, { effectiveFrom })).data,
	delegations: async (tenantId: string) => (await httpClient.get<Delegation[]>(`/workflow/tenants/${tenantId}/delegations`)).data,
	createDelegation: async (tenantId: string, body: { delegateUserId: string; effectiveFrom: string; effectiveTo?: string; reason?: string }) =>
		(await httpClient.post<Delegation>(`/workflow/tenants/${tenantId}/delegations`, body)).data,
	revokeDelegation: async (tenantId: string, id: string) => (await httpClient.delete(`/workflow/tenants/${tenantId}/delegations/${id}`)).data,
};

export interface Delegation {
	id: string; tenantId: string; principalUserId: string; delegateUserId: string;
	effectiveFrom: string; effectiveTo: string | null; reason: string | null; revokedAt: string | null;
}

export type CatalogKind = 'CONTRACT_TYPE' | 'LEAVE_TYPE' | 'WORK_SHIFT' | 'HOLIDAY';
export interface CatalogItem {
	id: string; tenantId: string; kind: CatalogKind; code: string; name: string;
	holidayDate: string | null; shiftStart: string | null; shiftEnd: string | null; active: boolean;
}
export type LegalParameterCode = 'SOCIAL_INSURANCE_EMPLOYEE_RATE' | 'SOCIAL_INSURANCE_EMPLOYER_RATE' | 'REGIONAL_MINIMUM_WAGE' | 'PERSONAL_INCOME_TAX_BRACKET';
export type LegalParameterUnit = 'PERCENT' | 'VND';
export interface LegalParameter {
	id: string; tenantId: string; code: LegalParameterCode; regionCode: string | null;
	bracketFrom: number | null; bracketTo: number | null; value: number; unit: LegalParameterUnit;
	effectiveFrom: string; effectiveTo: string | null; legalReference: string; sourceUrl: string;
}
export const catalogApi = {
	items: async (tenantId: string, kind?: CatalogKind) => (await httpClient.get<CatalogItem[]>(`/catalog/tenants/${tenantId}/items`, { params: kind ? { kind } : undefined })).data,
	createItem: async (tenantId: string, body: Partial<CatalogItem> & { kind: CatalogKind; code: string; name: string; active: boolean }) =>
		(await httpClient.post<CatalogItem>(`/catalog/tenants/${tenantId}/items`, body)).data,
	updateItem: async (tenantId: string, id: string, body: Partial<CatalogItem> & { kind: CatalogKind; code: string; name: string; active: boolean }) =>
		(await httpClient.put<CatalogItem>(`/catalog/tenants/${tenantId}/items/${id}`, body)).data,
	legal: async (tenantId: string, atDate: string) => (await httpClient.get<LegalParameter[]>(`/catalog/tenants/${tenantId}/legal-parameters`, { params: { atDate } })).data,
	legalHistory: async (tenantId: string) => (await httpClient.get<LegalParameter[]>(`/catalog/tenants/${tenantId}/legal-parameters/history`)).data,
	createLegal: async (tenantId: string, body: Omit<LegalParameter, 'id' | 'tenantId'>) =>
		(await httpClient.post<LegalParameter>(`/catalog/tenants/${tenantId}/legal-parameters`, body)).data,
};

export interface AuditEntry {
	id: string; tenantId: string; aggregateType: string; aggregateId: string;
	action: string; changedFields: string; actorUserId: string | null; occurredAt: string;
}
export interface AuditRecordSummary { aggregateId: string; changeCount: number; lastOccurredAt: string; lastAction: string; label: string | null }
export const auditApi = {
	records: async (tenantId: string, type: string) =>
		(await httpClient.get<AuditRecordSummary[]>(`/audit/tenants/${tenantId}/records/${encodeURIComponent(type)}`)).data,
	history: async (tenantId: string, type: string, id: string) =>
		(await httpClient.get<AuditEntry[]>(`/audit/tenants/${tenantId}/records/${encodeURIComponent(type)}/${id}`)).data,
	search: async (tenantId: string, params: { type?: string; action?: string; actorUserId?: string; from?: string; to?: string; page?: number; size?: number }) =>
		(await httpClient.get<{ items: AuditEntry[]; total: number; page: number; size: number }>(`/audit/tenants/${tenantId}/records`, { params })).data,
};

export interface Webhook {
	id: string; eventType: string; targetUrl: string; enabled: boolean;
}
export interface WebhookDelivery {
	id: string; eventId: string; status: string; attempts: number;
}
export const integrationApi = {
	ingest: async (tenantId: string, body: { employeeId: string; workSiteId: string; source: string; direction: string; externalEventId: string; occurredAt: string }) =>
		(await httpClient.post<{ id: string }>(`/integrations/tenants/${tenantId}/attendance/events`, body)).data,
	importAttendance: async (tenantId: string, file: File) => {
		const data = new FormData(); data.append('file', file);
		return (await httpClient.post<{ id: string }[]>(`/integrations/tenants/${tenantId}/attendance/import`, data)).data;
	},
	exportAttendance: async (tenantId: string, from: string, to: string) =>
		(await httpClient.get<Blob>(`/integrations/tenants/${tenantId}/attendance/export`, { params: { from, to }, responseType: 'blob' })).data,
	webhooks: async (tenantId: string) => (await httpClient.get<Webhook[]>(`/integrations/tenants/${tenantId}/webhooks`)).data,
	registerWebhook: async (tenantId: string, targetUrl: string) =>
		(await httpClient.post<Webhook & { secret: string }>(`/integrations/tenants/${tenantId}/webhooks`, { eventType: 'attendance.punch.accepted', targetUrl })).data,
	disableWebhook: async (tenantId: string, id: string) =>
		(await httpClient.put<Webhook>(`/integrations/tenants/${tenantId}/webhooks/${id}/disable`)).data,
	deliveries: async (tenantId: string, id: string) =>
		(await httpClient.get<WebhookDelivery[]>(`/integrations/tenants/${tenantId}/webhooks/${id}/deliveries`)).data,
};

export interface StoredFile {
	id: string; filename: string; contentType: string; sizeBytes: number; accessType: string;
	category: string; url: string | null; ownerModule?: string | null; ownerRecordId?: string | null;
}
export const storageApi = {
	upload: async (tenantId: string, file: File, category: string, accessType: string) => {
		const data = new FormData(); data.append('file', file); data.append('tenantId', tenantId);
		data.append('category', category); data.append('accessType', accessType);
		return (await httpClient.post<StoredFile>('/storage/files/upload', data)).data;
	},
	signedUrl: async (fileId: string) =>
		(await httpClient.get<{ signedUrl: string }>(`/storage/files/${fileId}/signed-url`, { params: { ttlMinutes: 5 } })).data.signedUrl,
	bind: async (fileId: string, body: { tenantId: string; ownerModule: string; ownerRecordId: string }) =>
		(await httpClient.post<StoredFile>(`/storage/files/${fileId}/binding`, body)).data,
};

export const iamDirectoryApi = {
	/** Nhân viên → tài khoản đăng nhập ACTIVE; nhân viên không có tài khoản vắng mặt trong kết quả. */
	employeesOfUsers: async (userIds: string[]) => (await httpClient.post<Record<string, string>>('/iam/directory/employees-of-users', { userIds })).data,
	usersOfEmployees: async (employeeIds: string[]) => (await httpClient.post<Record<string, string>>('/iam/directory/users-of-employees', { employeeIds })).data,
};

/** Đổi danh sách nhân viên đã chọn thành userId, báo rõ nhân viên nào chưa có tài khoản. */
export async function resolveUserIds(employeeIds: string[], employeeLabel: (id: string) => string): Promise<string[]> {
	const map = await iamDirectoryApi.usersOfEmployees(employeeIds);
	const missing = employeeIds.filter(id => !map[id]);
	if (missing.length) throw new Error(`Chưa có tài khoản đăng nhập: ${missing.map(employeeLabel).join(', ')}`);
	return employeeIds.map(id => map[id]);
}

export const salaryApi = {
	current: async (tenantId: string) => (await httpClient.get<import('../types/api').SalaryRecordView[]>(`/salary/tenants/${tenantId}/current`)).data,
	history: async (tenantId: string, employeeId: string) =>
		(await httpClient.get<import('../types/api').SalaryRecordView[]>(`/salary/tenants/${tenantId}/employees/${employeeId}/history`)).data,
	cancel: async (tenantId: string, employeeId: string, recordId: string) =>
		void (await httpClient.delete(`/salary/tenants/${tenantId}/employees/${employeeId}/history/${recordId}`)),
	add: async (tenantId: string, employeeId: string, body: { baseSalary: number; allowance: number; currency: string; effectiveFrom: string; reason?: string }) =>
		(await httpClient.post<import('../types/api').SalaryRecordView>(`/salary/tenants/${tenantId}/employees/${employeeId}/history`, body)).data,
};

export interface AdminUser { id: string; employeeId: string | null; phone: string; status: string; roleNames: string[] }
export interface AdminEmployeeLink { userId: string; employeeId: string }
export interface CreateAdminUserRequest { employeeId?: string | null; phone: string; password: string }
export interface PermissionItem { id: string; code: string; name: string }
export interface RoleWithPermissions { id: string; code: string; name: string; permissions: PermissionItem[] }
export interface RoleAssignmentView { id: string; userId: string; roleId: string; scopeType: string; scopeId: string | null; validFrom: string; validTo: string | null }
export interface ScopeGrant { type: string; scopeId: string | null; employeeId: string | null }
export const iamAdminApi = {
	users: async () => (await httpClient.get<AdminUser[]>('/iam/admin/users')).data,
	createUser: async (body: CreateAdminUserRequest) => (await httpClient.post<AdminUser>('/iam/admin/users', body)).data,
	setStatus: async (id: string, status: string) => (await httpClient.put<AdminUser>(`/iam/admin/users/${id}/status`, { status })).data,
	updatePassword: async (id: string, password: string) => (await httpClient.put<AdminUser>(`/iam/admin/users/${id}/password`, { password })).data,
	linkEmployee: async (id: string, employeeId: string) =>
		(await httpClient.put<AdminEmployeeLink>(`/iam/admin/users/${id}/employee`, { employeeId })).data,
	unlinkEmployee: async (id: string) => { await httpClient.delete(`/iam/admin/users/${id}/employee`); },
	roles: async () => (await httpClient.get<{ id: string; code: string; name: string }[]>('/iam/admin/roles')).data,
	permissions: async () => (await httpClient.get<{ id: string; code: string; name: string }[]>('/iam/admin/permissions')).data,
	createRole: async (body: { code: string; name: string }) => (await httpClient.post('/iam/admin/roles', body)).data,
	rolesWithPermissions: async () => (await httpClient.get<RoleWithPermissions[]>('/iam/admin/roles')).data,
	setRolePermissions: async (roleId: string, permissionCodes: string[]) => (await httpClient.put<RoleWithPermissions>(`/iam/admin/roles/${roleId}/permissions`, { permissionCodes })).data,
	assignments: async (userId: string) => (await httpClient.get<RoleAssignmentView[]>(`/iam/admin/users/${userId}/assignments`)).data,
	assign: async (userId: string, body: { roleId: string; scopeType: string; scopeId?: string; validFrom: string }) => (await httpClient.post<RoleAssignmentView>(`/iam/admin/users/${userId}/assignments`, body)).data,
	revoke: async (userId: string, assignmentId: string) => { await httpClient.delete(`/iam/admin/users/${userId}/assignments/${assignmentId}`); },
	scopes: async (permission: string) => (await httpClient.get<ScopeGrant[]>('/iam/admin/scopes', { params: { permission } })).data,
};

export const payrollApi = {
	variables: async (tenantId: string) => (await httpClient.get<import('../types/api').PayrollVariable[]>(`/payroll/tenants/${tenantId}/variables`)).data,
	components: async (tenantId: string) => (await httpClient.get<import('../types/api').PayrollComponent[]>(`/payroll/tenants/${tenantId}/components`)).data,
	createComponent: async (tenantId: string, body: { code: string; name: string; kind: string; sortOrder?: number; formula: string; effectiveFrom: string }) =>
		(await httpClient.post<import('../types/api').PayrollComponent>(`/payroll/tenants/${tenantId}/components`, body)).data,
	addVersion: async (tenantId: string, componentId: string, body: { formula: string; effectiveFrom: string }) =>
		(await httpClient.post<import('../types/api').PayrollComponent>(`/payroll/tenants/${tenantId}/components/${componentId}/versions`, body)).data,
	standardTemplate: async (tenantId: string, effectiveFrom: string) =>
		(await httpClient.post<import('../types/api').PayrollComponent[]>(`/payroll/tenants/${tenantId}/components/standard-template`, { effectiveFrom })).data,
	runs: async (tenantId: string) => (await httpClient.get<import('../types/api').PayrollRun[]>(`/payroll/tenants/${tenantId}/runs`)).data,
	calculate: async (tenantId: string, body: { year: number; month: number; standardDays?: number; varianceThreshold?: number }) =>
		(await httpClient.post<import('../types/api').PayrollRun>(`/payroll/tenants/${tenantId}/runs`, body)).data,
	lock: async (tenantId: string, runId: string) => (await httpClient.post<import('../types/api').PayrollRun>(`/payroll/tenants/${tenantId}/runs/${runId}/lock`)).data,
	payslips: async (tenantId: string, runId: string) => (await httpClient.get<import('../types/api').PayslipRow[]>(`/payroll/tenants/${tenantId}/runs/${runId}/payslips`)).data,
	payslip: async (tenantId: string, runId: string, employeeId: string) =>
		(await httpClient.get<import('../types/api').PayslipDetail>(`/payroll/tenants/${tenantId}/runs/${runId}/payslips/${employeeId}`)).data,
	ofEmployee: async (tenantId: string, employeeId: string, year: number) => (await httpClient.get<import('../types/api').PayslipDetail[]>(`/payroll/tenants/${tenantId}/employees/${employeeId}/payslips`, { params: { year } })).data,
	mine: async (tenantId: string, year: number) => (await httpClient.get<import('../types/api').PayslipDetail[]>(`/payroll/tenants/${tenantId}/me/payslips`, { params: { year } })).data,
	costReport: async (tenantId: string, runId: string) => (await httpClient.get<import('../types/api').PayrollCostReport>(`/payroll/tenants/${tenantId}/runs/${runId}/reports/cost`)).data,
	bhxhReport: async (tenantId: string, runId: string) => (await httpClient.get<import('../types/api').BhxhReport>(`/payroll/tenants/${tenantId}/runs/${runId}/reports/bhxh`)).data,
	bankFilePreview: async (tenantId: string, runId: string) => (await httpClient.get<import('../types/api').BankFilePreview>(`/payroll/tenants/${tenantId}/runs/${runId}/bank-file/preview`)).data,
	/** Tải file dạng blob; `path` là phần sau `/payroll/tenants/{id}/runs/{runId}`. */
	download: async (tenantId: string, runId: string, path: string, params?: Record<string, string>) =>
		(await httpClient.get<Blob>(`/payroll/tenants/${tenantId}/runs/${runId}${path}`, { params, responseType: 'blob' })).data,
};

export const employeeReportApi = {
	workforce: async (tenantId: string, from: string, to: string) =>
		(await httpClient.get<import('../types/api').WorkforceReport>(`/employees/tenants/${tenantId}/reports/workforce`, { params: { from, to } })).data,
	exportWorkforce: async (tenantId: string, from: string, to: string) =>
		(await httpClient.get<Blob>(`/employees/tenants/${tenantId}/reports/workforce/export`, { params: { from, to }, responseType: 'blob' })).data,
};

/** Lưu blob thành file tải về; thu hồi URL sau 1 phút như các màn hình xuất khác. */
export function saveBlob(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
	anchor.href = url; anchor.download = filename; anchor.click();
	window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export const zkApi = {
	devices: async (tenantId: string) => (await httpClient.get<import('../types/api').ZkDevice[]>(`/integrations/tenants/${tenantId}/zk/devices`)).data,
	createDevice: async (tenantId: string, body: { serialNumber: string; name: string; workSiteId: string; directionMode: string; timezone?: string; allowedIps?: string }) =>
		(await httpClient.post<import('../types/api').ZkDevice>(`/integrations/tenants/${tenantId}/zk/devices`, body)).data,
	updateDevice: async (tenantId: string, id: string, body: { name: string; directionMode: string; timezone?: string; allowedIps?: string; enabled: boolean }) =>
		(await httpClient.put<import('../types/api').ZkDevice>(`/integrations/tenants/${tenantId}/zk/devices/${id}`, body)).data,
	pins: async (tenantId: string) => (await httpClient.get<import('../types/api').ZkPin[]>(`/integrations/tenants/${tenantId}/zk/pins`)).data,
	mapPin: async (tenantId: string, body: { pin: string; employeeId: string }) => (await httpClient.post<import('../types/api').ZkPin>(`/integrations/tenants/${tenantId}/zk/pins`, body)).data,
	unmapPin: async (tenantId: string, pin: string) => { await httpClient.delete(`/integrations/tenants/${tenantId}/zk/pins/${encodeURIComponent(pin)}`); },
	events: async (tenantId: string, from: string, to: string, result?: string) =>
		(await httpClient.get<import('../types/api').ZkEvent[]>(`/integrations/tenants/${tenantId}/zk/events`, { params: { from, to, result } })).data,
	reprocess: async (tenantId: string) => (await httpClient.post<{ accepted: number }>(`/integrations/tenants/${tenantId}/zk/events/reprocess`)).data,
};

/** Cây nguồn gốc ("Vì sao?") của một dòng phiếu lương: `mine` dùng đường dẫn của chính nhân viên, ngược lại dùng quyền HR/kiểm toán. */
export const lineageApi = {
	ofLine: async (tenantId: string, lineId: string, mine: boolean) =>
		(await httpClient.get<import('../types/api').PayslipLineLineage>(`/graph/tenants/${tenantId}${mine ? '/me' : ''}/payslip-lines/${lineId}/lineage`)).data,
};

/** Phân tích đồ thị công thức lương (read model Neo4j): thứ tự tính, vòng lặp, tác động của một biến/thành phần. */
export const formulaGraphApi = {
	order: async (tenantId: string, date?: string) => (await httpClient.get<import('../types/api').FormulaOrder>(`/graph/tenants/${tenantId}/payroll/order`, { params: { date } })).data,
	cycles: async (tenantId: string, date?: string) => (await httpClient.get<import('../types/api').FormulaCycle[]>(`/graph/tenants/${tenantId}/payroll/cycles`, { params: { date } })).data,
	impact: async (tenantId: string, code: string, date?: string) => (await httpClient.get<import('../types/api').FormulaImpact>(`/graph/tenants/${tenantId}/payroll/impact`, { params: { code, date } })).data,
};

/** Màn hình kiosk không có JWT: gọi bằng axios trần với key của kiosk, tránh interceptor đăng nhập/refresh. */
export const kioskApi = {
	qr: async (key: string) => (await axios.get<import('../types/api').KioskQr>('/api/kiosk/qr', { headers: { 'X-Kiosk-Key': key } })).data,
};
