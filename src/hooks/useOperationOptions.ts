import { useQuery } from '@tanstack/react-query';
import { employeeApi } from '../api/employeeApi';
import { organizationApi } from '../api/organizationApi';
import { useAuth } from '../auth/AuthContext';
import { useCompanyContext } from './useCompany';
import { PERMISSIONS } from '../constants/permissions';

export function useOperationOptions() {
	const { hasPermission, user } = useAuth();
	const tenants = useQuery({ queryKey: ['tenants'], queryFn: organizationApi.listTenants,
		enabled: hasPermission(PERMISSIONS.ORG_UNIT_READ) });
	const employees = useQuery({ queryKey: ['employees', 'operation-options'],
		queryFn: () => employeeApi.listEmployees(), enabled: hasPermission(PERMISSIONS.EMPLOYEE_READ) });
	const context = useCompanyContext().data;
	const allOptions = tenants.data?.map(t => ({ value: t.id, label: t.name, code: t.code })) ??
		[...new Set((employees.data ?? []).map(e => e.tenantId))].map(id => ({ value: id, code: id, label: `Công ty ${id.slice(0, 8)}` }));
	// Có công ty mặc định mà danh sách chưa có (tài khoản không xem được danh sách) → bổ sung để luôn chọn được.
	const withDefault = context?.companyId && !allOptions.some(o => o.value === context.companyId)
		? [{ value: context.companyId, code: context.companyCode ?? context.companyId, label: context.companyName ?? `Công ty ${context.companyId.slice(0, 8)}` }, ...allOptions]
		: allOptions;
	// Chế độ một công ty: chỉ còn công ty mặc định.
	const tenantOptions = context?.mode === 'SINGLE' && context.companyId
		? withDefault.filter(o => o.value === context.companyId) : withDefault;
	return { tenantOptions, employees: employees.data ?? [], selfEmployeeId: user?.employeeId,
		error: tenants.error ?? employees.error, loading: tenants.isPending && hasPermission(PERMISSIONS.ORG_UNIT_READ) };
}
