import { Navigate, Route, Routes } from 'react-router-dom';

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
					<Route path="/organizations/structure" element={<OrgStructurePage />} />
					<Route path="/organizations/worksites" element={<WorkSitesPage />} />
					<Route path="/employees" element={<EmployeesPage />} />
					<Route path="/employees/reassign" element={<EmployeeReassignPage />} />
				</Route>
			</Route>
			<Route path="/404" element={<NotFoundPage />} />
			<Route path="*" element={<Navigate to="/404" replace />} />
		</Routes>
	);
}
