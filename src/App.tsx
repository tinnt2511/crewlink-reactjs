import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { TenantsPage } from './pages/TenantsPage';
import { PositionsPage } from './pages/PositionsPage';
import { RequirePermission } from './auth/RequirePermission';
import { RequireAuth } from './auth/RequireAuth';
import { AppLayout } from './layout/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { AccountPermissionsPage } from './pages/AccountPermissionsPage';
import { AccountSecurityPage } from './pages/AccountSecurityPage';
import { EmployeeReassignPage } from './pages/EmployeeReassignPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OrgStructurePage } from './pages/OrgStructurePage';
import { WorkSitesPage } from './pages/WorkSitesPage';
import { ContractsPage } from './pages/ContractsPage';
import { AttendancePage } from './pages/AttendancePage';
import { LeavePage } from './pages/LeavePage';
import { WorkflowPage } from './pages/WorkflowPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { AuditHubPage } from './pages/AuditHubPage';
import { GraphHealthPage } from './pages/GraphHealthPage';
import { JobsPage } from './pages/JobsPage';
import { PolicyPage } from './pages/PolicyPage';
import { CompanyDocumentsPage } from './pages/CompanyDocumentsPage';
import { GroupsPage } from './pages/GroupsPage';
import { EventsPage } from './pages/EventsPage';
import { RosterPage } from './pages/RosterPage';
import { TeamPage } from './pages/TeamPage';
import { MyPunchPage } from './pages/MyPunchPage';
import { FilesPage } from './pages/FilesPage';
import { CatalogPage } from './pages/CatalogPage';
import { SalaryPage } from './pages/SalaryPage';
import { FEATURES } from './config/features';
import { KioskPage } from './pages/KioskPage';
import { PayrollPage } from './pages/PayrollPage';
import { ReportsPage } from './pages/ReportsPage';
import { MyPayslipsPage } from './pages/MyPayslipsPage';
import { IamAdminPage } from './pages/IamAdminPage';
import { SettingsPage } from './pages/SettingsPage';
import { ChatPage } from './pages/ChatPage';
import { PostsPage } from './pages/PostsPage';
import { BlogCategoriesPage, BlogReviewPage, BlogsPage, MyBlogsPage } from './pages/BlogsPage';
import { PublicBlogPage, PublicBlogsPage } from './pages/PublicBlogPages';
import { ChatRealtimeProvider } from './components/chat/ChatRealtimeProvider';
import { PERMISSIONS } from './constants/permissions';

// Lazy: tránh thiếu deps wiki làm crash toàn bộ app sau login
const WikiPage = lazy(() => import('./pages/WikiPage').then((m) => ({ default: m.WikiPage })));

export default function App() {
	return (
		<Routes>
			<Route path="/login" element={<LoginPage />} />
			{FEATURES.kioskQr && <Route path="/kiosk" element={<KioskPage />} />}
			<Route path="/login/sso" element={<LoginPage />} />
			{/* Link chia sẻ blog: người ngoài đọc bài công khai không cần đăng nhập, nên nằm ngoài RequireAuth. */}
			<Route path="/blog" element={<PublicBlogsPage />} />
			<Route path="/blog/:slug" element={<PublicBlogPage />} />
			<Route element={<RequireAuth />}>
				<Route element={<ChatRealtimeProvider><AppLayout /></ChatRealtimeProvider>}>
					<Route path="/" element={<DashboardPage />} />
					<Route path="/account/security" element={<AccountSecurityPage />} />
					<Route path="/account/permissions" element={<AccountPermissionsPage />} />
					<Route path="/chat" element={<ChatPage />} />
					<Route path="/chat/:conversationId" element={<ChatPage />} />
					<Route path="/posts" element={<RequirePermission permission={PERMISSIONS.POST_READ}><PostsPage /></RequirePermission>} />
					<Route path="/blogs" element={<RequirePermission permission={[PERMISSIONS.BLOG_READ, PERMISSIONS.BLOG_CREATE]}><BlogsPage /></RequirePermission>} />
					<Route path="/blogs/review" element={<RequirePermission permission={PERMISSIONS.BLOG_REVIEW}><BlogReviewPage /></RequirePermission>} />
					<Route path="/blogs/mine" element={<RequirePermission permission={PERMISSIONS.BLOG_CREATE}><MyBlogsPage /></RequirePermission>} />
					<Route path="/blogs/categories" element={<RequirePermission permission={PERMISSIONS.BLOG_MANAGE}><BlogCategoriesPage /></RequirePermission>} />
					<Route path="/organizations/structure" element={<RequirePermission permission={PERMISSIONS.ORG_UNIT_READ}><OrgStructurePage /></RequirePermission>} />
					<Route path="/organizations/worksites" element={<RequirePermission permission={PERMISSIONS.WORKSITE_READ}><WorkSitesPage /></RequirePermission>} />
					<Route path="/organizations/tenants" element={<RequirePermission permission={PERMISSIONS.ORG_UNIT_READ}><TenantsPage /></RequirePermission>} />
					<Route path="/employees/positions" element={<RequirePermission permission={PERMISSIONS.EMPLOYEE_READ}><PositionsPage /></RequirePermission>} />
					<Route path="/employees" element={<RequirePermission permission={PERMISSIONS.EMPLOYEE_READ}><EmployeesPage /></RequirePermission>} />
					<Route path="/employees/reassign" element={<RequirePermission permission={PERMISSIONS.EMPLOYEE_ASSIGNMENT_WRITE}><EmployeeReassignPage /></RequirePermission>} />
					<Route path="/contracts" element={<RequirePermission permission={PERMISSIONS.CONTRACT_READ}><ContractsPage /></RequirePermission>} />
					<Route path="/attendance" element={<RequirePermission permission={PERMISSIONS.ATTENDANCE_READ}><AttendancePage /></RequirePermission>} />
					<Route path="/leave" element={<RequirePermission permission={PERMISSIONS.LEAVE_READ}><LeavePage /></RequirePermission>} />
					<Route path="/workflow" element={<RequirePermission permission={PERMISSIONS.WORKFLOW_READ}><WorkflowPage /></RequirePermission>} />
					<Route path="/integrations" element={<RequirePermission permission={[PERMISSIONS.INTEGRATION_INGEST, PERMISSIONS.INTEGRATION_EXPORT, PERMISSIONS.INTEGRATION_MANAGE]}><IntegrationsPage /></RequirePermission>} />
					<Route path="/audit" element={<RequirePermission permission={PERMISSIONS.AUDIT_READ}><AuditHubPage /></RequirePermission>} />
					<Route path="/audit/search" element={<RequirePermission permission={PERMISSIONS.AUDIT_READ}><AuditHubPage /></RequirePermission>} />
					<Route path="/files" element={<RequirePermission permission={[PERMISSIONS.STORAGE_READ, PERMISSIONS.STORAGE_WRITE]}><FilesPage /></RequirePermission>} />
					<Route path="/catalog" element={<RequirePermission permission={[PERMISSIONS.CATALOG_READ, PERMISSIONS.LEGAL_PARAMETER_READ]}><CatalogPage /></RequirePermission>} />
					<Route path="/salary" element={<RequirePermission permission={PERMISSIONS.SALARY_READ}><SalaryPage /></RequirePermission>} />
					<Route path="/payroll" element={<RequirePermission permission={PERMISSIONS.PAYROLL_READ}><PayrollPage /></RequirePermission>} />
					<Route path="/reports" element={<RequirePermission permission={[PERMISSIONS.EMPLOYEE_REPORT, PERMISSIONS.PAYROLL_REPORT]}><ReportsPage /></RequirePermission>} />
					<Route path="/payslips" element={<RequirePermission permission={PERMISSIONS.PAYSLIP_VIEW}><MyPayslipsPage /></RequirePermission>} />
					<Route path="/iam/admin" element={<RequirePermission permission={PERMISSIONS.IAM_ADMIN}><IamAdminPage /></RequirePermission>} />
					<Route path="/wiki" element={<Suspense fallback={null}><WikiPage /></Suspense>} />
					<Route path="/punch" element={<RequirePermission permission={PERMISSIONS.ATTENDANCE_PUNCH}><MyPunchPage /></RequirePermission>} />
					<Route path="/team" element={<RequirePermission permission={[PERMISSIONS.GRAPH_SCOPE_SELF, PERMISSIONS.GRAPH_SCOPE_QUERY]}><TeamPage /></RequirePermission>} />
					<Route path="/roster" element={<RequirePermission permission={PERMISSIONS.ROSTER_READ}><RosterPage /></RequirePermission>} />
					<Route path="/groups" element={<RequirePermission permission={PERMISSIONS.GROUP_READ}><GroupsPage /></RequirePermission>} />
					<Route path="/events" element={<RequirePermission permission={PERMISSIONS.EVENT_READ}><EventsPage /></RequirePermission>} />
					<Route path="/documents" element={<RequirePermission permission={PERMISSIONS.DOCUMENT_READ}><CompanyDocumentsPage /></RequirePermission>} />
					<Route path="/policy" element={<RequirePermission permission={PERMISSIONS.POLICY_READ}><PolicyPage /></RequirePermission>} />
					<Route path="/admin/graph" element={<RequirePermission permission={PERMISSIONS.GRAPH_RECONCILE}><GraphHealthPage /></RequirePermission>} />
					<Route path="/admin/jobs" element={<RequirePermission permission={PERMISSIONS.JOB_READ}><JobsPage /></RequirePermission>} />
					<Route path="/settings" element={<RequirePermission permission={PERMISSIONS.ORG_UNIT_READ}><SettingsPage /></RequirePermission>} />
				</Route>
			</Route>
			<Route path="/404" element={<NotFoundPage />} />
			<Route path="*" element={<Navigate to="/404" replace />} />
		</Routes>
	);
}
