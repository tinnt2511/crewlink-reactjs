import { useQuery } from '@tanstack/react-query';
import { Alert, Card, Col, DatePicker, Flex, Row, Statistic, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { employeeApi } from '../api/employeeApi';
import { graphApi } from '../api/graphApi';
import { attendanceApi, iamDirectoryApi } from '../api/operationsApi';
import { useAuth } from '../auth/AuthContext';
import { MessageButton } from '../components/MessageButton';
import { EmployeeSelect, OperationHeader, TenantPicker } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { statusLabel } from '../constants/labels';
import { PERMISSIONS } from '../constants/permissions';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';
import type { EmployeeResponse } from '../types/api';

/** Đội của tôi: những nhân viên nằm trong phạm vi quản lý theo cây tổ chức (đồ thị), kèm bất thường chấm công trong khoảng ngày. */
export function TeamPage() {
	const { hasPermission, user } = useAuth();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const canAny = hasPermission(PERMISSIONS.GRAPH_SCOPE_QUERY);
	const [managerId, setManagerId] = useState<string | undefined>(undefined);
	const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf('month'), dayjs()]);
	const from = range[0].format('YYYY-MM-DD'), to = range[1].format('YYYY-MM-DD');
	const viewingOther = canAny && !!managerId && managerId !== user?.employeeId;

	const scope = useQuery({
		queryKey: ['team-scope', tenantId, viewingOther ? managerId : 'me', from, to], retry: false, enabled: !!tenantId && (viewingOther || hasPermission(PERMISSIONS.GRAPH_SCOPE_SELF)),
		queryFn: () => viewingOther ? graphApi.scopeOf(tenantId!, managerId!, from, to) : graphApi.myScope(tenantId!, from, to),
	});
	const employees = useQuery({ queryKey: ['team-employees', tenantId], queryFn: () => employeeApi.listEmployees({ tenantId }), enabled: !!tenantId && hasPermission(PERMISSIONS.EMPLOYEE_READ) });
	const memberIds = useMemo(() => scope.data?.employeeIds ?? [], [scope.data]);
	const accounts = useQuery({ queryKey: ['team-accounts', memberIds.join(',')], queryFn: () => iamDirectoryApi.usersOfEmployees(memberIds), enabled: memberIds.length > 0, staleTime: 60_000 });
	const canAnomalies = hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE) || hasPermission(PERMISSIONS.ATTENDANCE_CLOSE);
	const anomalies = useQuery({ queryKey: ['team-anomalies', tenantId, from, to], queryFn: () => attendanceApi.anomalies(tenantId!, from, to), enabled: !!tenantId && canAnomalies && memberIds.length > 0 });

	const anomalyCount = useMemo(() => {
		const map = new Map<string, number>();
		(anomalies.data ?? []).forEach(a => map.set(a.employeeId, (map.get(a.employeeId) ?? 0) + 1));
		return map;
	}, [anomalies.data]);
	const rows = useMemo(() => {
		const byId = new Map((employees.data ?? []).map(e => [e.id, e]));
		return memberIds.map(id => byId.get(id) ?? ({ id, code: '', fullName: 'Nhân viên ngoài quyền xem hồ sơ', phone: null, status: '' } as unknown as EmployeeResponse));
	}, [employees.data, memberIds]);
	const withAnomalies = rows.filter(r => anomalyCount.has(r.id)).length;
	const noAccount = !hasPermission(PERMISSIONS.GRAPH_SCOPE_SELF) && !canAny;

	return <>
		<OperationHeader eyebrow="NHÂN SỰ" title="Đội của tôi" description="Nhân viên thuộc phạm vi quản lý của bạn theo cây tổ chức, kèm bất thường chấm công." />
		<Flex gap={16} wrap align="end" style={{ marginBottom: 16 }}>
			<TenantPicker value={tenantId} onChange={id => { setTenantId(id); setManagerId(undefined); }} options={options.tenantOptions} error={options.error} />
			<div><div style={{ fontWeight: 600, marginBottom: 4 }}>Khoảng ngày</div><DatePicker.RangePicker value={range} allowClear={false} format="DD/MM/YYYY" onChange={v => v?.[0] && v[1] && setRange([v[0], v[1]])} /></div>
			{canAny && <div><div style={{ fontWeight: 600, marginBottom: 4 }}>Xem đội của quản lý</div><EmployeeSelect tenantId={tenantId} value={managerId} onChange={setManagerId} placeholder="Chính tôi (mặc định)" /></div>}
		</Flex>
		{noAccount && <Alert type="info" showIcon title="Tài khoản chưa có quyền xem phạm vi quản lý." />}
		<QueryError error={scope.error} retry={() => scope.refetch()} />
		{scope.error ? <Alert type="info" showIcon style={{ marginBottom: 12 }} title="Nếu bạn không phải trưởng đơn vị hoặc tài khoản chưa gắn nhân viên, hệ thống không có đội để hiển thị." /> : null}
		<Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
			<Col xs={12} md={8}><Card loading={scope.isLoading}><Statistic title="Số người trong đội" value={rows.length} /></Card></Col>
			<Col xs={12} md={8}><Card loading={scope.isLoading || employees.isLoading}><Statistic title="Đang hoạt động" value={rows.filter(r => r.status === 'ACTIVE').length} /></Card></Col>
			{canAnomalies && <Col xs={24} md={8}><Card loading={anomalies.isLoading}><Statistic title="Người có bất thường chấm công" value={withAnomalies} styles={{ content: withAnomalies ? { color: '#b45309' } : undefined }} /></Card></Col>}
		</Row>
		<Table<EmployeeResponse> rowKey="id" loading={scope.isLoading || employees.isLoading} dataSource={rows} scroll={{ x: 720 }} locale={{ emptyText: 'Chưa có nhân viên nào trong phạm vi quản lý' }}
			columns={[
				{ title: 'Mã NV', dataIndex: 'code' }, { title: 'Họ tên', dataIndex: 'fullName' }, { title: 'Điện thoại', dataIndex: 'phone' },
				{ title: 'Trạng thái', dataIndex: 'status', render: (v: string) => v ? <Tag color={v === 'ACTIVE' ? 'green' : 'default'}>{statusLabel(v) || v}</Tag> : '' },
				...(canAnomalies ? [{ title: 'Bất thường', align: 'right' as const, render: (_: unknown, r: EmployeeResponse) => anomalyCount.get(r.id) ? <Tag color="orange">{anomalyCount.get(r.id)}</Tag> : 0 }] : []),
				{ title: '', render: (_, r) => r.id !== user?.employeeId ? <MessageButton size="small" userId={accounts.data?.[r.id]} /> : null },
			]} />
	</>;
}
