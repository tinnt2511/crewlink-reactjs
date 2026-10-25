import { getApiErrorMessage } from '../api/errors';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, Dropdown, Flex, Form, Input, Modal, Select, Table, Tabs, Tag, Typography } from 'antd';
import { MoreOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { employeeApi } from '../api/employeeApi';
import { useAuth } from '../auth/AuthContext';
import { iamAdminApi, type AdminUser, type RoleWithPermissions } from '../api/operationsApi';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import { PERMISSIONS } from '../constants/permissions';
import { RolePermissionEditor, UserRolesModal } from './IamPermissionTabs';
import { statusLabel } from '../constants/labels';
import { PageHeader } from '../layout/PageHeader';

interface CreateAccountValues { phone: string; password: string; employeeId?: string }

function AccountsTab({ allRoles, createOpen, onCloseCreate }: {
	allRoles: RoleWithPermissions[];
	createOpen: boolean;
	onCloseCreate: () => void;
}) {
	const client = useQueryClient(); const { message, modal } = App.useApp();
	const { hasPermission } = useAuth();
	// IAM độc lập với employee; chỉ tải danh sách chọn/nhãn khi có quyền xem nhân viên.
	const employees = useQuery({ queryKey: ['iam-employee-options'], queryFn: () => employeeApi.listEmployees(), enabled: hasPermission(PERMISSIONS.EMPLOYEE_READ), staleTime: 5 * 60_000 });
	const employeeLabels = new Map((employees.data ?? []).map(e => [e.id, `${e.code} · ${e.fullName}`]));
	const users = useQuery({ queryKey: ['iam-admin-users'], queryFn: iamAdminApi.users });
	const [rolesOf, setRolesOf] = useState<AdminUser | null>(null);
	const [linkingUser, setLinkingUser] = useState<AdminUser | null>(null);
	const [passwordUser, setPasswordUser] = useState<AdminUser | null>(null);
	const [createForm] = Form.useForm<CreateAccountValues>();
	const [linkForm] = Form.useForm<{ employeeId: string }>();
	const [passwordForm] = Form.useForm<{ password: string; confirmPassword: string }>();
	const createUser = useMutation({
		mutationFn: (values: CreateAccountValues) => iamAdminApi.createUser({
			phone: values.phone.trim(),
			password: values.password,
			employeeId: values.employeeId || null,
		}),
		onSuccess: () => {
			client.invalidateQueries({ queryKey: ['iam-admin-users'] });
			createForm.resetFields();
			onCloseCreate();
			message.success('Đã tạo tài khoản');
		},
		onError: error => message.error(getApiErrorMessage(error, 'Không thể tạo tài khoản. Vui lòng kiểm tra số điện thoại và thử lại.')),
	});
	const status = useMutation({ mutationFn: ({ id, value }: { id: string; value: string }) => iamAdminApi.setStatus(id, value), onSuccess: () => { client.invalidateQueries({ queryKey: ['iam-admin-users'] }); message.success('Đã cập nhật trạng thái'); } });
	const linkEmployee = useMutation({
		mutationFn: ({ id, employeeId }: { id: string; employeeId: string }) => iamAdminApi.linkEmployee(id, employeeId),
		onSuccess: () => { client.invalidateQueries({ queryKey: ['iam-admin-users'] }); setLinkingUser(null); linkForm.resetFields(); message.success('Đã liên kết nhân viên với tài khoản'); },
		onError: error => message.error(getApiErrorMessage(error, 'Không thể liên kết nhân viên với tài khoản.')),
	});
	const unlinkEmployee = useMutation({
		mutationFn: iamAdminApi.unlinkEmployee,
		onSuccess: () => { client.invalidateQueries({ queryKey: ['iam-admin-users'] }); message.success('Đã gỡ liên kết nhân viên'); },
		onError: error => message.error(getApiErrorMessage(error, 'Không thể gỡ liên kết nhân viên.')),
	});
	const updatePassword = useMutation({
		mutationFn: ({ id, password }: { id: string; password: string }) => iamAdminApi.updatePassword(id, password),
		onSuccess: () => { client.invalidateQueries({ queryKey: ['iam-admin-users'] }); setPasswordUser(null); passwordForm.resetFields(); message.success('Đã cập nhật mật khẩu'); },
		onError: error => message.error(getApiErrorMessage(error, 'Không thể cập nhật mật khẩu.')),
	});
	const linkedEmployeeIds = new Set((users.data ?? []).flatMap(user => user.employeeId ? [user.employeeId] : []));
	const employeeOptions = (employees.data ?? [])
		.filter(employee => !linkedEmployeeIds.has(employee.id) || employee.id === linkingUser?.employeeId)
		.map(employee => ({ value: employee.id, label: `${employee.code} · ${employee.fullName}` }));
	return <>
		<QueryError error={users.error} retry={() => users.refetch()} />
		{hasPermission(PERMISSIONS.EMPLOYEE_READ) && <QueryError error={employees.error} retry={() => employees.refetch()} />}
		{!hasPermission(PERMISSIONS.EMPLOYEE_READ) && <Typography.Paragraph type="secondary">Cần quyền xem danh sách nhân viên để liên kết tài khoản với hồ sơ nhân viên.</Typography.Paragraph>}
		<Modal
			title="Tạo tài khoản"
			open={createOpen}
			onCancel={() => { createForm.resetFields(); onCloseCreate(); }}
			onOk={() => createForm.submit()}
			okText="Tạo tài khoản"
			cancelText="Hủy"
			confirmLoading={createUser.isPending}
			destroyOnHidden
		>
			<Form
				form={createForm}
				layout="vertical"
				onValuesChange={(changed: Partial<CreateAccountValues>) => {
					if (!('employeeId' in changed)) return;
					const selectedEmployee = employees.data?.find(employee => employee.id === changed.employeeId);
					if (selectedEmployee?.phone) createForm.setFieldValue('phone', selectedEmployee.phone);
				}}
				onFinish={values => createUser.mutate(values)}
			>
				{hasPermission(PERMISSIONS.EMPLOYEE_READ) && (
					<Form.Item name="employeeId" label="Hồ sơ nhân viên (không bắt buộc)">
						<Select
							allowClear
							showSearch
							optionFilterProp="label"
							loading={employees.isLoading}
							disabled={employees.isError}
							placeholder="Chọn theo mã hoặc họ tên"
							options={(employees.data ?? [])
								.filter(employee => !linkedEmployeeIds.has(employee.id))
								.map(employee => ({ value: employee.id, label: `${employee.code} · ${employee.fullName}` }))}
						/>
					</Form.Item>
				)}
				<Form.Item
					name="phone"
					label="Số điện thoại đăng nhập"
					extra="Tự điền từ hồ sơ nhân viên nếu hồ sơ có số điện thoại; bạn có thể chỉnh sửa."
					rules={[
						{ required: true, whitespace: true, message: 'Nhập số điện thoại' },
						{ pattern: /^[0-9+() -]{8,30}$/, message: 'Số điện thoại phải có 8–30 ký tự và chỉ gồm chữ số, dấu +, ngoặc hoặc khoảng trắng' },
					]}
				>
					<Input autoComplete="tel" maxLength={30} />
				</Form.Item>
				<Form.Item
					name="password"
					label="Mật khẩu ban đầu"
					extra="Mật khẩu phải có từ 12 đến 200 ký tự."
					rules={[
						{ required: true, whitespace: true, message: 'Nhập mật khẩu ban đầu' },
						{ min: 12, max: 200, message: 'Mật khẩu phải có từ 12 đến 200 ký tự' },
					]}
				>
					<Input.Password autoComplete="new-password" maxLength={200} />
				</Form.Item>
				<Typography.Text type="secondary">Sau khi tạo, bạn có thể gán vai trò và phạm vi truy cập trong mục Vai trò.</Typography.Text>
			</Form>
		</Modal>
		<Table rowKey="id" dataSource={users.data ?? []} loading={users.isLoading} columns={[
			{ title: 'Số điện thoại', dataIndex: 'phone' },
			{ title: 'Nhân viên', dataIndex: 'employeeId', render: (id: string | null) => id
				? employeeLabels.get(id) ?? <Typography.Text style={{ color: COLORS.text.muted }}>{!hasPermission(PERMISSIONS.EMPLOYEE_READ) ? 'Không có quyền xem hồ sơ' : employees.isLoading ? 'Đang tải…' : 'Không có hồ sơ trong phạm vi xem'}</Typography.Text>
				: <Typography.Text style={{ color: COLORS.text.muted }}>Chưa liên kết</Typography.Text> },
			{ title: 'Vai trò', dataIndex: 'roleNames', render: (names: string[]) => names.length
				? <Flex gap={4} wrap>{names.map(name => <Tag key={name}>{name}</Tag>)}</Flex>
				: <Typography.Text style={{ color: COLORS.text.muted }}>Chưa gán</Typography.Text> },
			{ title: 'Trạng thái', dataIndex: 'status', render: v => <Tag color={v === 'ACTIVE' ? 'green' : 'red'}>{statusLabel(v)}</Tag> },
			{ title: 'Thao tác', width: 90, align: 'center', render: (_, row) => <Dropdown trigger={['click']} menu={{ items: [
				{ key: 'roles', label: 'Quản lý vai trò', onClick: () => setRolesOf(row) },
				{ key: 'password', label: 'Cập nhật mật khẩu', onClick: () => { passwordForm.resetFields(); setPasswordUser(row); } },
				{ type: 'divider' },
				{ key: 'employee', label: row.employeeId ? 'Đổi nhân viên liên kết' : 'Liên kết nhân viên', disabled: !hasPermission(PERMISSIONS.EMPLOYEE_READ) || employees.isLoading || employees.isError, onClick: () => { const isVisible = row.employeeId && employees.data?.some(employee => employee.id === row.employeeId); linkForm.setFieldsValue({ employeeId: isVisible ? row.employeeId! : undefined }); setLinkingUser(row); } },
				...(row.employeeId ? [{ key: 'unlink', danger: true, label: 'Gỡ liên kết nhân viên', onClick: () => modal.confirm({ title: 'Gỡ liên kết nhân viên?', content: 'Tài khoản sẽ không còn gắn với hồ sơ nhân viên này.', okText: 'Gỡ liên kết', cancelText: 'Hủy', onOk: () => unlinkEmployee.mutateAsync(row.id) }) }] : []),
				{ key: 'status', danger: row.status === 'ACTIVE', label: row.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản', onClick: () => modal.confirm({ title: row.status === 'ACTIVE' ? 'Khóa tài khoản này?' : 'Mở khóa tài khoản này?', content: row.status === 'ACTIVE' ? 'Người dùng sẽ không đăng nhập được nữa.' : 'Người dùng có thể đăng nhập lại.', okText: row.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa', cancelText: 'Hủy', onOk: () => status.mutateAsync({ id: row.id, value: row.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' }) }) },
			] }}><Button aria-label="Thêm thao tác" icon={<MoreOutlined />} /></Dropdown> },
		]} />
		<UserRolesModal user={rolesOf} roles={allRoles} onClose={() => setRolesOf(null)} />
		<Modal title={linkingUser?.employeeId ? 'Đổi nhân viên liên kết' : 'Liên kết nhân viên'} open={!!linkingUser} onCancel={() => { setLinkingUser(null); linkForm.resetFields(); }} onOk={() => linkForm.submit()} okText="Lưu liên kết" cancelText="Hủy" confirmLoading={linkEmployee.isPending} destroyOnHidden>
			<Form form={linkForm} layout="vertical" onFinish={({ employeeId }) => linkingUser && linkEmployee.mutate({ id: linkingUser.id, employeeId })}>
				<Form.Item name="employeeId" label="Nhân viên" rules={[{ required: true, message: 'Chọn nhân viên cần liên kết' }]}>
					<Select showSearch optionFilterProp="label" loading={employees.isLoading} disabled={!hasPermission(PERMISSIONS.EMPLOYEE_READ)} placeholder="Chọn theo mã hoặc họ tên" options={employeeOptions} />
				</Form.Item>
				<Typography.Text type="secondary">Nhân viên đã liên kết với tài khoản khác không xuất hiện trong danh sách.</Typography.Text>
			</Form>
		</Modal>
		<Modal title={`Cập nhật mật khẩu${passwordUser ? ` · ${passwordUser.phone}` : ''}`} open={!!passwordUser} onCancel={() => { setPasswordUser(null); passwordForm.resetFields(); }} onOk={() => passwordForm.submit()} okText="Cập nhật mật khẩu" cancelText="Hủy" confirmLoading={updatePassword.isPending} destroyOnHidden>
			<Form form={passwordForm} layout="vertical" onFinish={({ password }) => passwordUser && updatePassword.mutate({ id: passwordUser.id, password })}>
				<Form.Item name="password" label="Mật khẩu mới" extra="Mật khẩu phải có từ 12 đến 200 ký tự." rules={[{ required: true, whitespace: true, min: 12, max: 200, message: 'Mật khẩu phải có từ 12 đến 200 ký tự' }]}><Input.Password autoComplete="new-password" maxLength={200} /></Form.Item>
				<Form.Item name="confirmPassword" label="Nhập lại mật khẩu" dependencies={['password']} rules={[{ required: true, message: 'Nhập lại mật khẩu' }, ({ getFieldValue }) => ({ validator(_, value) { return !value || value === getFieldValue('password') ? Promise.resolve() : Promise.reject(new Error('Mật khẩu nhập lại không khớp')); } })]}><Input.Password autoComplete="new-password" maxLength={200} /></Form.Item>
				<Typography.Text type="secondary">Các phiên đăng nhập hiện tại của tài khoản sẽ bị đăng xuất.</Typography.Text>
			</Form>
		</Modal>
	</>;
}

function CreateRoleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
	const client = useQueryClient(); const { message } = App.useApp();
	const createRole = async (values: { code: string; name: string }) => { try { await iamAdminApi.createRole(values); onClose(); client.invalidateQueries({ queryKey: ['iam-admin-roles-permissions'] }); message.success('Đã tạo vai trò'); } catch (error) { message.error(getApiErrorMessage(error, 'Không tạo được vai trò. Mã vai trò có thể đã tồn tại.')); } };
	return <Modal title="Tạo vai trò" open={open} onCancel={() => onClose()} footer={null} destroyOnHidden><Form layout="vertical" onFinish={createRole}><Form.Item name="code" label="Mã vai trò" rules={[{ required: true, pattern: /^[A-Z][A-Z0-9_]{1,49}$/ }]}><Input placeholder="HR_PAYROLL" /></Form.Item><Form.Item name="name" label="Tên vai trò" rules={[{ required: true }]}><Input /></Form.Item><Button type="primary" htmlType="submit">Tạo</Button></Form></Modal>;
}

export function IamAdminPage() {
	const roles = useQuery({ queryKey: ['iam-admin-roles-permissions'], queryFn: iamAdminApi.rolesWithPermissions });
	const [tab, setTab] = useState('accounts'); const [roleOpen, setRoleOpen] = useState(false); const [accountOpen, setAccountOpen] = useState(false);
	return <Card style={{ background: COLORS.bg.card, borderColor: COLORS.border.default, borderRadius: COLORS.radius.md }}>
		<PageHeader title="Tài khoản & phân quyền" description="Quản lý tài khoản, vai trò và quyền truy cập."
			actions={tab === 'accounts' && <Flex gap={8}>
				<Button type="primary" onClick={() => setAccountOpen(true)}>Tạo tài khoản</Button>
				<Button onClick={() => setRoleOpen(true)}>Tạo vai trò</Button>
			</Flex>} />
		<QueryError error={roles.error} retry={() => roles.refetch()} />
		<Tabs activeKey={tab} onChange={setTab} items={[
			{ key: 'accounts', label: 'Tài khoản & vai trò', children: <AccountsTab allRoles={roles.data ?? []} createOpen={accountOpen} onCloseCreate={() => setAccountOpen(false)} /> },
			{ key: 'matrix', label: 'Quyền theo vai trò', children: <RolePermissionEditor roles={roles.data ?? []} loading={roles.isLoading} /> },
		]} />
		<CreateRoleModal open={roleOpen} onClose={() => setRoleOpen(false)} />
	</Card>;
}
