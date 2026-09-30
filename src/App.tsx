import { Navigate, Route, Routes } from 'react-router-dom';

import { TenantsPage } from './pages/TenantsPage';
import { PositionsPage } from './pages/PositionsPage';
import { RequirePermission } from './auth/RequirePermission';
import { RequireAuth } from './auth/RequireAuth';
import { AppLayout } from './layout/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { EmployeeReassignPage } from './pages/EmployeeReassignPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OrgStructurePage } from './pages/OrgStructurePage';
import { WorkSitesPage } from './pages/WorkSitesPage';

export default function App() {
	return (
		<Routes>
			<Route path="/login" element={<LoginPage />} />
			<Route element={<RequireAuth />}>
				<Route element={<AppLayout />}>
					<Route path="/" element={<DashboardPage />} />
					<Route path="/organizations/structure" element={<RequirePermission permission="ORG_UNIT_READ"><OrgStructurePage /></RequirePermission>} />
					<Route path="/organizations/worksites" element={<RequirePermission permission="WORKSITE_READ"><WorkSitesPage /></RequirePermission>} />
					<Route path="/organizations/tenants" element={<RequirePermission permission="ORG_UNIT_READ"><TenantsPage /></RequirePermission>} />
					<Route path="/employees/positions" element={<RequirePermission permission="EMPLOYEE_READ"><PositionsPage /></RequirePermission>} />
					<Route path="/employees" element={<RequirePermission permission="EMPLOYEE_READ"><EmployeesPage /></RequirePermission>} />
					<Route path="/employees/reassign" element={<RequirePermission permission="EMPLOYEE_ASSIGNMENT_WRITE"><EmployeeReassignPage /></RequirePermission>} />
				</Route>
			</Route>
			<Route path="/404" element={<NotFoundPage />} />
			<Route path="*" element={<Navigate to="/404" replace />} />
		</Routes>
	);
}
