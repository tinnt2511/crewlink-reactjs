import { useQuery } from '@tanstack/react-query';
import { iamDirectoryApi } from '../api/operationsApi';
import { useEmployeeLabel } from '../components/OperationScope';

/** Đổi userId (người thực hiện trong nhật ký) thành "mã · họ tên" khi tài khoản gắn với nhân viên; không thì ghi chung "Tài khoản hệ thống". */
export function useActorLabel(tenantId: string | undefined, userIds: (string | null)[]) {
	const ids = [...new Set(userIds.filter((id): id is string => !!id))];
	const employees = useQuery({ queryKey: ['actor-employees', ids.join(',')], queryFn: () => iamDirectoryApi.employeesOfUsers(ids), enabled: ids.length > 0, staleTime: 60_000 });
	const employeeLabel = useEmployeeLabel(tenantId);
	return (userId: string | null) => {
		if (!userId) return 'Hệ thống';
		const employeeId = employees.data?.[userId];
		return employeeId ? employeeLabel(employeeId) : 'Tài khoản chưa gắn nhân viên';
	};
}
