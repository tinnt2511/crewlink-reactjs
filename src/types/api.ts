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
