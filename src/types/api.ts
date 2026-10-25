import type { SettingResponse } from '../api/settingsApi';

export interface LoginRequest {
	phone: string;
	password: string;
}

export interface RefreshRequest {
	refreshToken: string;
}

export interface TokenPairResponse {
	accessToken: string;
	refreshToken: string;
	tokenType: string;
	expiresIn: number;
}

export interface MfaChallengeResponse {
	mfaRequired: true;
	challengeToken: string;
	expiresAt: string;
}

export type AuthLoginResponse = TokenPairResponse | MfaChallengeResponse;

export interface MfaSetupResponse {
	secret: string;
	otpauthUri: string;
	expiresAt: string;
}

// Claims phát hành bởi JwtService.generateAccessToken
export interface JwtClaims {
	sub: string;
	phone: string;
	permissions: string[];
	employeeId?: string;
	iat: number;
	exp: number;
	iss: string;
}

// Phản hồi GET /api/me/session — nguồn duy nhất cho quyền (kèm nhãn/module), role và settings của phiên hiện tại
export interface SessionPermission {
	code: string;
	label: string;
	module: string | null;
}

export interface SessionResponse {
	user: { id: string; employeeId: string | null; phone: string };
	roles: string[];
	permissions: SessionPermission[];
	settings: SettingResponse[];
}

// ================= Organization Module Types =================

export interface TenantLegalDetails {
	taxCode?: string | null;
	address?: string | null;
	legalRepresentative?: string | null;
}

export interface TenantResponse extends TenantLegalDetails {
	id: string;
	code: string;
	name: string;
}

export interface CreateTenantRequest extends TenantLegalDetails {
	code: string;
	name: string;
}

export interface OrgUnitResponse {
	id: string;
	tenantId: string;
	code: string;
	versionId: string | null;
	name: string;
	parentId: string | null;
	headEmployeeId: string | null;
	effectiveFrom: string | null;
	effectiveTo: string | null;
}

export interface OrgUnitTreeNode {
	id: string;
	tenantId: string;
	code: string;
	name: string;
	parentId: string | null;
	headEmployeeId: string | null;
	effectiveFrom: string;
	effectiveTo: string | null;
	children: OrgUnitTreeNode[];
}

export interface OrgUnitVersion {
	id: string;
	orgUnitId: string;
	parentId: string | null;
	name: string;
	headEmployeeId: string | null;
	effectiveFrom: string;
	effectiveTo: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface CreateOrgUnitRequest {
	tenantId: string;
	code: string;
	name: string;
	parentId?: string | null;
	headEmployeeId?: string | null;
	effectiveFrom: string;
}

export interface UpdateOrgUnitVersionRequest {
	name: string;
	parentId?: string | null;
	headEmployeeId?: string | null;
	effectiveFrom: string;
}

export interface WorkSiteResponse {
	id: string;
	tenantId: string;
	name: string;
	address: string | null;
	lat: number | null;
	lng: number | null;
	radiusM: number | null;
	status: string;
}

export interface CreateWorkSiteRequest {
	tenantId: string;
	name: string;
	address?: string | null;
	lat?: number | null;
	lng?: number | null;
	radiusM?: number | null;
}

export interface UpdateWorkSiteRequest {
	name: string;
	address?: string | null;
	lat?: number | null;
	lng?: number | null;
	radiusM?: number | null;
	status?: string;
}

// ================= Employee Module Types =================

export type AssignmentType = 'PRIMARY' | 'TEMPORARY_TRANSFER';

export interface EmployeeResponse {
	id: string;
	tenantId: string;
	code: string;
	fullName: string;
	birthDate: string | null;
	phone: string | null;
	email: string | null;
	avatarUrl: string | null;
	address: string | null;
	nationalId: string | null;
	hiredAt: string;
	terminatedAt: string | null;
	status: string;
}

export interface EmergencyContactResponse {
	id: string;
	employeeId: string;
	fullName: string;
	relationship: string;
	phone: string;
	alternatePhone: string | null;
	notes: string | null;
	primary: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface EmergencyContactRequest {
	fullName: string;
	relationship: string;
	phone: string;
	alternatePhone?: string | null;
	notes?: string | null;
	primary?: boolean;
}

export interface SocialVisibility {
	phone: boolean;
	email: boolean;
	birthDate: boolean;
}

export interface SocialEmployeeProfile {
	id: string;
	fullName: string;
	avatarUrl?: string;
	phone?: string;
	email?: string;
	birthDate?: string;
}

export interface BankAccountResponse {
	id: string;
	employeeId: string;
	bankName: string;
	bankCode: string | null;
	branchName: string | null;
	accountHolderName: string;
	accountNumber: string;
	primary: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface CreateBankAccountRequest {
	bankName: string;
	bankCode?: string | null;
	branchName?: string | null;
	accountHolderName: string;
	accountNumber: string;
	primary?: boolean;
}

export interface UpdateBankAccountRequest {
	bankName: string;
	bankCode?: string | null;
	branchName?: string | null;
	accountHolderName: string;
	accountNumber?: string | null;
}

export type DependentRelationship = 'CHILD' | 'SPOUSE' | 'PARENT' | 'OTHER';

export interface DependentResponse {
	id: string;
	employeeId: string;
	fullName: string;
	relationship: DependentRelationship;
	birthDate: string;
	identityNumber: string | null;
	taxCode: string | null;
	deductionFrom: string;
	deductionTo: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface DependentRequest {
	fullName: string;
	relationship: DependentRelationship;
	birthDate: string;
	identityNumber?: string | null;
	taxCode?: string | null;
	deductionFrom: string;
	deductionTo?: string | null;
}

export interface CreateEmployeeRequest {
	tenantId: string;
	code: string;
	fullName: string;
	birthDate?: string | null;
	phone?: string | null;
	email?: string | null;
	avatarUrl?: string | null;
	address?: string | null;
	nationalId?: string | null;
	hiredAt: string;
}

export interface UpdateEmployeeRequest {
	fullName: string;
	birthDate?: string | null;
	phone?: string | null;
	email?: string | null;
	avatarUrl?: string | null;
	address?: string | null;
	nationalId?: string | null;
	status?: string;
}

export interface ReassignEmployeeRequest {
	orgUnitId: string;
	positionId: string;
	workSiteId?: string | null;
	managerId?: string | null;
	assignmentType: AssignmentType;
	effectiveFrom: string; // ISO date yyyy-MM-dd
	reason?: string | null;
}

export interface EmployeeAssignmentResponse {
	id: string;
	employeeId: string;
	orgUnitId: string;
	positionId: string | null;
	workSiteId: string | null;
	managerId: string | null;
	assignmentType: AssignmentType;
	effectiveFrom: string;
	effectiveTo: string | null;
	reason: string | null;
	status: 'ACTIVE' | 'CANCELED';
	canceledAt: string | null;
	canceledBy: string | null;
	cancellationReason: string | null;
}

export interface SalaryRecordView {
	id: string; tenantId: string; employeeId: string; baseSalary: number; allowance: number;
	currency: string; effectiveFrom: string; effectiveTo: string | null; reason: string | null;
}

export interface PositionResponse {
	id: string;
	orgUnitId: string;
	jobLevelId: string;
	title: string;
	headcount: number;
}

export interface JobLevelResponse {
	id: string;
	code: string;
	name: string;
	rank: number;
}

export interface CreatePositionRequest {
	orgUnitId: string;
	jobLevelId: string;
	title: string;
	headcount?: number;
}

export type UpdateTenantRequest = Omit<CreateTenantRequest, 'code'>;
export type UpdatePositionRequest = Omit<CreatePositionRequest, 'orgUnitId' | 'headcount'> & { headcount: number };
export type JobLevelRequest = Omit<JobLevelResponse, 'id'>;
export interface StaffingResponse {
	positionId: string;
	atDate: string;
	headcount: number;
	occupied: number;
	vacant: number;
	overstaffed: number;
}

export interface PayrollVersion { version: number; formula: string; effectiveFrom: string; effectiveTo: string | null }
export interface PayrollComponent { id: string; code: string; name: string; kind: 'EARNING' | 'DEDUCTION' | 'INFO'; sortOrder: number; versions: PayrollVersion[] }
export interface PayrollVariable { name: string; description: string }
export interface FormulaStep { code: string; name: string | null; kind: 'EARNING' | 'DEDUCTION' | 'INFO' | null; sortOrder: number; dependsOn: string[] }
export interface FormulaOrder { date: string; order: FormulaStep[]; unresolvedReferences: string[] }
export interface FormulaCycle { path: string[] }
export interface ImpactedComponent { code: string; name: string | null; kind: 'EARNING' | 'DEDUCTION' | 'INFO' | null; depth: number }
export interface ImpactedGroup { policyType: string; policyId: string; policyName: string; level: 'EMPLOYEE' | 'POSITION' | 'ORG_UNIT' | 'TENANT'; targetId: string; employees: number }
export interface FormulaImpact {
	code: string; kind: 'PayComponent' | 'Variable'; date: string; components: ImpactedComponent[]; employeesAffected: number;
	scope: 'TENANT' | 'POLICY' | 'NONE'; policyType: string | null; groups: ImpactedGroup[];
}
export interface PayrollRun {
	id: string; year: number; month: number; status: 'DRAFT' | 'LOCKED'; standardDays: number; varianceThreshold: number;
	employeeCount: number; errorCount: number; flaggedCount: number; totalGross: number; totalDeductions: number; totalNet: number;
	calculatedBy: string; calculatedAt: string; lockedBy: string | null; lockedAt: string | null; warnings: string[];
}
export interface PayslipRow {
	employeeId: string; employeeCode: string | null; employeeName: string | null; status: 'OK' | 'ERROR'; errorMessage: string | null;
	note: string | null; gross: number; deductions: number; net: number; previousNet: number | null; variancePercent: number | null; flagged: boolean;
}
export interface PayslipLine {
	id: string; componentCode: string; componentName: string; kind: 'EARNING' | 'DEDUCTION' | 'INFO'; value: number;
	formula: string; formulaVersion: number; inputs: Record<string, string>;
}
export interface LineageNode { kind: string; id: string; detail: Record<string, string | number | string[] | null>; children: LineageNode[] }
export interface PayslipLineLineage { lineId: string; employeeId: string; componentCode: string; formulaVersion: number; runId: string | null; year: number | null; month: number | null; depth: number; tree: LineageNode }
export interface PayslipDetail { runId: string; year: number; month: number; runStatus: string; summary: PayslipRow; lines: PayslipLine[] }


export interface ZkDevice {
	id: string; serialNumber: string; name: string; workSiteId: string; directionMode: 'STATUS' | 'AUTO_TOGGLE'; timezone: string | null;
	allowedIps: string | null; enabled: boolean; online: boolean; lastSeenAt: string | null; lastAttlogAt: string | null;
}
export interface ZkPin { pin: string; employeeId: string }
export interface ZkEvent {
	id: string; deviceId: string; pin: string; occurredAt: string; statusCode: number; verifyMode: number;
	employeeId: string | null; punchId: string | null; result: 'ACCEPTED' | 'UNMATCHED' | 'REJECTED'; detail: string | null;
}

export interface SiteWifi { id: string; workSiteId: string; bssid: string; ssid: string | null }
export interface Kiosk { id: string; workSiteId: string; name: string; enabled: boolean; keyVersion: number; online: boolean; lastSeenAt: string | null }
export interface KioskWithKey { kiosk: Kiosk; key: string }
export interface KioskQr { token: string; secondsLeft: number; windowSeconds: number; kioskName: string }

export interface WorkforceMonthRow { month: string; hires: number; terminations: number; headcountEnd: number }
export interface WorkforceCountRow { key: string; label: string; headcount: number }
export interface WorkforceReport {
	from: string; to: string; headcountStart: number; headcountEnd: number; hires: number; terminations: number; turnoverPercent: number;
	months: WorkforceMonthRow[]; byOrgUnit: WorkforceCountRow[]; byJobLevel: WorkforceCountRow[]; bySeniority: WorkforceCountRow[];
}
export interface PayrollCostRow {
	key: string; label: string; employees: number; gross: number; deductions: number; net: number; employerInsurance: number; totalCost: number;
}
export interface PayrollCostReport {
	runId: string; year: number; month: number; runStatus: 'DRAFT' | 'LOCKED'; payslips: number; skippedErrors: number;
	byOrgUnit: PayrollCostRow[]; byWorkSite: PayrollCostRow[]; total: PayrollCostRow;
}
export interface BhxhRow { employeeId: string; code: string; fullName: string; salaryBase: number | null; employeeAmount: number; employerAmount: number; total: number }
export interface BhxhReport {
	runId: string; year: number; month: number; runStatus: 'DRAFT' | 'LOCKED'; rows: BhxhRow[];
	employeeTotal: number; employerTotal: number; total: number; warnings: string[];
}
export interface BankFileMissing { employeeId: string; code: string; fullName: string; net: number; reason: string }
export interface BankFilePreview {
	runId: string; year: number; month: number; payable: number; totalAmount: number; totalNet: number; roundingDifference: number; excluded: BankFileMissing[];
}
