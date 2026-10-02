import { useQuery } from '@tanstack/react-query';
import { employeeApi } from '../api/employeeApi';
import { organizationApi } from '../api/organizationApi';
import { useAuth } from '../auth/AuthContext';

export function useOperationOptions() {
	const { hasPermission, user } = useAuth();
	const tenants = useQuery({ queryKey: ['tenants'], queryFn: organizationApi.listTenants,
		enabled: hasPermission('ORG_UNIT_READ') });
	const employees = useQuery({ queryKey: ['employees', 'operation-options'],
		queryFn: () => employeeApi.listEmployees(), enabled: hasPermission('EMPLOYEE_READ') });
	const tenantOptions = tenants.data?.map(t => ({ value: t.id, label: t.name, code: t.code })) ??
		[...new Set((employees.data ?? []).map(e => e.tenantId))].map(id => ({ value: id, code: id, label: `Công ty ${id.slice(0, 8)}` }));
	return { tenantOptions, employees: employees.data ?? [], selfEmployeeId: user?.employeeId,
		error: tenants.error ?? employees.error, loading: tenants.isPending && hasPermission('ORG_UNIT_READ') };
}
