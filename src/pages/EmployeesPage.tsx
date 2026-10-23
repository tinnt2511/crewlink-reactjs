import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageButton } from '../components/MessageButton';
import { iamDirectoryApi } from '../api/operationsApi';
import { App, Button, Card, Checkbox, Col, DatePicker, Descriptions, Drawer, Flex, Form, Input, Modal, Row, Select, Space, Table, Tabs } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BankAccountsPanel } from './BankAccountsPanel';
import { DependentsPanel } from './DependentsPanel';
import { EmergencyContactsPanel } from './EmergencyContactsPanel';
import { SocialVisibilityPanel } from './SocialVisibilityPanel';
import { employeeApi } from '../api/employeeApi';
import { assignmentsApi } from '../api/assignmentsApi';
import { organizationApi } from '../api/organizationApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import type { EmployeeResponse, TenantResponse } from '../types/api';
import { useCompanyState } from '../hooks/useCompany';
import { useResponsiveDrawerSize } from '../hooks/useResponsiveDrawerSize';
import { PERMISSIONS } from '../constants/permissions';
import { PageHeader } from '../layout/PageHeader';

const statuses = [{ value: 'ACTIVE', label: 'Đang làm việc' }, { value: 'INACTIVE', label: 'Ngừng hoạt động' }, { value: 'TERMINATED', label: 'Đã thôi việc' }];
interface ProfileValues {
	tenantId: string; code: string; fullName: string; birthDate?: dayjs.Dayjs; hiredAt: dayjs.Dayjs;
	phone?: string; email?: string; avatarUrl?: string; address?: string; nationalId?: string; clearNationalId?: boolean; status?: string;
}

function EmployeeDetail({ id }: { id: string }) {
	const { hasPermission, user } = useAuth();
	const account = useQuery({ queryKey: ['employee-account', id], queryFn: () => iamDirectoryApi.usersOfEmployees([id]), staleTime: 60_000, retry: false });
	const accountUserId = account.data?.[id];
	const query = useQuery({ queryKey: ['employee-detail', id], queryFn: () => employeeApi.getEmployee(id), gcTime: 0, retry: false });
	const history = useQuery({ queryKey: ['assignment-history', id], queryFn: () => assignmentsApi.history(id), enabled: !!id });
	const orgUnits = useQuery({ queryKey: ['employee-org-units', query.data?.tenantId], queryFn: () => organizationApi.listOrgUnits(query.data?.tenantId), enabled: !!query.data });
	return <><QueryError error={query.error} retry={() => query.refetch()} /><Card loading={query.isPending}>
		{query.data && accountUserId && accountUserId !== user?.id && <div style={{ marginBottom: 12 }}><MessageButton userId={accountUserId}>Nhắn tin cho {query.data.fullName}</MessageButton></div>}
		{query.data && <Tabs items={[
			{ key: 'info', label: 'Thông tin', children: <><Descriptions column={1} items={[
			{ key: 'code', label: 'Mã nhân viên', children: query.data.code },
			{ key: 'name', label: 'Họ tên', children: query.data.fullName },
			{ key: 'birth', label: 'Ngày sinh', children: query.data.birthDate ? dayjs(query.data.birthDate).format('DD/MM/YYYY') : '—' },
			{ key: 'nationalId', label: 'CCCD / CMND', children: query.data.nationalId ? <Input.Password aria-label="CCCD / CMND" value={query.data.nationalId} readOnly autoComplete="off" /> : 'Chưa có' },
			{ key: 'address', label: 'Địa chỉ', children: query.data.address ?? '—' },
			{ key: 'phone', label: 'Điện thoại', children: query.data.phone ?? '—' },
			{ key: 'email', label: 'Email', children: query.data.email ?? '—' },
			{ key: 'status', label: 'Trạng thái', children: statuses.find(s => s.value === query.data?.status)?.label ?? query.data.status },
		]} />{hasPermission(PERMISSIONS.EMPLOYEE_WRITE) && <SocialVisibilityPanel employeeId={id} />}</> },
			{ key: 'family', label: 'Gia đình & liên hệ', children: <><DependentsPanel employeeId={id} />{hasPermission(PERMISSIONS.EMPLOYEE_EMERGENCY_CONTACT_READ) && <EmergencyContactsPanel employeeId={id} />}</> },
			...(hasPermission(PERMISSIONS.EMPLOYEE_BANK_ACCOUNT_READ) ? [{ key: 'bank', label: 'Ngân hàng', children: <BankAccountsPanel employeeId={id} employeeName={query.data.fullName} /> }] : []),
			{ key: 'assignments', label: 'Công tác', children: <Card title="Lịch sử điều chuyển" size="small" style={{ marginTop: 16 }}><Table rowKey="id" dataSource={history.data ?? []} loading={history.isLoading} pagination={false} scroll={{ x: 'max-content' }} columns={[{ title: 'Từ ngày', dataIndex: 'effectiveFrom' }, { title: 'Đến ngày', dataIndex: 'effectiveTo', render: v => v ?? 'Hiện tại' }, { title: 'Loại', dataIndex: 'assignmentType', render: (v: string) => v === 'PRIMARY' ? 'Chính thức' : v === 'TEMPORARY_TRANSFER' ? 'Biệt phái / Tạm thời' : v }, { title: 'Đơn vị', dataIndex: 'orgUnitId', render: (v: string) => orgUnits.data?.find(u => u.id === v)?.name ?? 'Đơn vị đã ngừng hoạt động' }, { title: 'Lý do', dataIndex: 'reason' }]} /></Card> },
		]} />}
	</Card></>;
}

function EmployeeEditor({ employee, tenants, tenantId, onClose }: { employee: EmployeeResponse | null; tenants: TenantResponse[]; tenantId?: string; onClose: () => void }) {
	const [form] = Form.useForm<ProfileValues>();
	const clear = Form.useWatch('clearNationalId', form);
	const client = useQueryClient();
	const { message } = App.useApp();
	const save = useMutation({
		gcTime: 0,
		mutationFn: (values: ProfileValues) => {
			const body = { fullName: values.fullName, birthDate: values.birthDate?.format('YYYY-MM-DD') ?? null,
				phone: values.phone || null, email: values.email || null, avatarUrl: values.avatarUrl || null, address: values.address || null,
				nationalId: values.clearNationalId ? '' : values.nationalId || null, status: values.status };
			return employee ? employeeApi.updateEmployee(employee.id, body) : employeeApi.createEmployee({ ...body, tenantId: values.tenantId, code: values.code, hiredAt: values.hiredAt.format('YYYY-MM-DD') });
		},
		onSuccess: () => { client.invalidateQueries({ queryKey: ['employees'] }); client.removeQueries({ queryKey: ['employee-detail'] }); message.success('Đã lưu hồ sơ nhân viên'); onClose(); },
		onError: (error) => message.error(getApiErrorMessage(error)),
	});
	const itemStyle = { marginBottom: 8 };
	return <Modal
		open
		centered
		width={800}
		title={employee ? `Chỉnh sửa: ${employee.fullName}` : 'Thêm nhân viên'}
		onCancel={() => !save.isPending && onClose()}
		onOk={() => form.submit()}
		confirmLoading={save.isPending}
		cancelButtonProps={{ disabled: save.isPending }}
	>
		<Form form={form} layout="vertical" disabled={save.isPending} onFinish={values => save.mutate(values)} initialValues={employee ? { ...employee, nationalId: undefined, birthDate: employee.birthDate ? dayjs(employee.birthDate) : undefined } : { tenantId, hiredAt: dayjs() }}>
			<Row gutter={[16, 0]}>
				{!employee && <>
					<Col xs={24} sm={12}><Form.Item name="tenantId" label="Công ty" rules={[{ required: true }]} style={itemStyle}><Select options={tenants.map(t => ({ label: t.name, value: t.id }))} /></Form.Item></Col>
					<Col xs={24} sm={12}><Form.Item name="code" label="Mã nhân viên" rules={[{ required: true, whitespace: true }]} style={itemStyle}><Input maxLength={50} /></Form.Item></Col>
				</>}
				<Col xs={24} sm={12}><Form.Item name="fullName" label="Họ tên" rules={[{ required: true, whitespace: true }]} style={itemStyle}><Input maxLength={255} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="birthDate" label="Ngày sinh" style={itemStyle}><DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" disabledDate={date => date.isAfter(dayjs(), 'day')} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="phone" label="Số điện thoại" style={itemStyle}><Input maxLength={30} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="email" label="Email" rules={[{ type: 'email' }]} style={itemStyle}><Input maxLength={255} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="address" label="Địa chỉ" style={itemStyle}><Input maxLength={500} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="avatarUrl" label="Đường dẫn ảnh đại diện" rules={[{ type: 'url' }]} style={itemStyle}><Input maxLength={500} /></Form.Item></Col>
				<Col xs={24} sm={12}><Form.Item name="nationalId" label="CCCD / CMND" extra={employee ? 'Để trống để giữ nguyên số hiện tại.' : undefined} rules={[{ pattern: /^(?:\d{9}|\d{12})?$/, message: 'Nhập 9 hoặc 12 chữ số' }]} style={itemStyle}><Input.Password disabled={clear || save.isPending} autoComplete="new-password" maxLength={12} /></Form.Item></Col>
				{employee
					? <>
						<Col xs={24} sm={12}><Form.Item name="status" label="Trạng thái" style={{ ...itemStyle, marginBottom: 0 }}><Select options={statuses} /></Form.Item></Col>
						<Col xs={24} sm={12}><Form.Item name="clearNationalId" valuePropName="checked" style={{ ...itemStyle, marginBottom: 0 }}><Checkbox>Xóa CCCD / CMND đã lưu</Checkbox></Form.Item></Col>
					</>
					: <Col xs={24} sm={12}><Form.Item name="hiredAt" label="Ngày vào làm" rules={[{ required: true }]} style={{ ...itemStyle, marginBottom: 0 }}><DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" /></Form.Item></Col>}
			</Row>
		</Form>
	</Modal>;
}

export function EmployeesPage() {
	const { hasPermission } = useAuth();
	const navigate = useNavigate();
	const [tenantId, setTenantId] = useCompanyState();
	const [keyword, setKeyword] = useState('');
	const [status, setStatus] = useState<string>();
	const [editing, setEditing] = useState<EmployeeResponse | null>(null);
	const [editorOpen, setEditorOpen] = useState(false);
	const [detailId, setDetailId] = useState<string>();
	const detailDrawerSize = useResponsiveDrawerSize('wide');
	const tenants = useQuery({ queryKey: ['tenants'], queryFn: organizationApi.listTenants, enabled: hasPermission(PERMISSIONS.ORG_UNIT_READ) });
	const employees = useQuery({ queryKey: ['employees', tenantId, keyword, status], queryFn: () => employeeApi.listEmployees({ tenantId, keyword: keyword || undefined, status }) });
	return <Card style={{ background: COLORS.bg.card, borderColor: COLORS.border.default, borderRadius: COLORS.radius.md }}>
		<PageHeader title="Hồ sơ Nhân viên" description="Danh sách nhân viên trong phạm vi được cấp quyền."
			actions={hasPermission(PERMISSIONS.EMPLOYEE_WRITE) && <Button type="primary" disabled={!tenants.data?.length} onClick={() => { setEditing(null); setEditorOpen(true); }}>Thêm nhân viên</Button>} />
		<QueryError error={tenants.error} retry={() => tenants.refetch()} />
		<QueryError error={employees.error} retry={() => employees.refetch()} />
		<Flex wrap gap={12} style={{ marginBottom: 20 }}>
			<Input.Search aria-label="Tìm nhân viên" placeholder="Tên, mã nhân viên, số điện thoại" allowClear onSearch={setKeyword} style={{ width: 320 }} />
			<Select aria-label="Công ty" allowClear placeholder="Tất cả công ty" value={tenantId} onChange={setTenantId} style={{ width: 230 }} options={tenants.data?.map(t => ({ label: t.name, value: t.id }))} />
			<Select aria-label="Trạng thái" allowClear placeholder="Tất cả trạng thái" value={status} onChange={setStatus} options={statuses} style={{ width: 190 }} />
		</Flex>
		<Table<EmployeeResponse> rowKey="id" dataSource={employees.data ?? []} loading={employees.isPending} scroll={{ x: 850 }} columns={[
			{ title: 'Mã NV', dataIndex: 'code' }, { title: 'Họ tên', dataIndex: 'fullName' }, { title: 'Điện thoại', dataIndex: 'phone' }, { title: 'Email', dataIndex: 'email' },
			{ title: 'Trạng thái', render: (_, row) => statuses.find(s => s.value === row.status)?.label ?? row.status },
			{ title: 'Thao tác', render: (_, row) => <Space wrap><Button onClick={() => setDetailId(row.id)}>Chi tiết</Button>
				{hasPermission(PERMISSIONS.EMPLOYEE_WRITE) && <Button onClick={() => { setEditing(row); setEditorOpen(true); }}>Sửa</Button>}
				{hasPermission(PERMISSIONS.EMPLOYEE_ASSIGNMENT_WRITE) && <Button onClick={() => navigate(`/employees/reassign?employeeId=${row.id}`)}>Điều động</Button>}
			</Space> },
		]} />
		{editorOpen && <EmployeeEditor employee={editing} tenants={tenants.data ?? []} tenantId={tenantId} onClose={() => { setEditorOpen(false); setEditing(null); }} />}
		<Drawer title="Hồ sơ nhân viên" open={!!detailId} onClose={() => setDetailId(undefined)} destroyOnHidden size={detailDrawerSize}>{detailId && <EmployeeDetail key={detailId} id={detailId} />}</Drawer>
	</Card>;
}
