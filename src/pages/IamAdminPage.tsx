import { getApiErrorMessage } from '../api/errors';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, Flex, Form, Input, Modal, Popconfirm, Table, Tabs, Tag, Typography } from 'antd';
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

function AccountsTab({ allRoles }: { allRoles: RoleWithPermissions[] }) {
	const client = useQueryClient(); const { message } = App.useApp();
	const { hasPermission } = useAuth();
	// Mã nhân viên lấy từ API nhân viên (module iam không phụ thuộc employee); thiếu quyền EMPLOYEE_READ thì hiện dấu —.
	const employees = useQuery({ queryKey: ['iam-employee-codes'], queryFn: () => employeeApi.listEmployees(), enabled: hasPermission(PERMISSIONS.EMPLOYEE_READ), staleTime: 5 * 60_000 });
	const employeeCodes = new Map((employees.data ?? []).map(e => [e.id, e.code]));
	const users = useQuery({ queryKey: ['iam-admin-users'], queryFn: iamAdminApi.users });
	const [rolesOf, setRolesOf] = useState<AdminUser | null>(null);
	const status = useMutation({ mutationFn: ({ id, value }: { id: string; value: string }) => iamAdminApi.setStatus(id, value), onSuccess: () => { client.invalidateQueries({ queryKey: ['iam-admin-users'] }); message.success('Đã cập nhật trạng thái'); } });
	return <><QueryError error={users.error} retry={() => users.refetch()} /><Table rowKey="id" dataSource={users.data ?? []} loading={users.isLoading} columns={[{ title: 'Số điện thoại', dataIndex: 'phone' }, { title: 'Mã nhân viên', dataIndex: 'employeeId', render: (id: string | null) => id ? (employeeCodes.get(id) ?? <Typography.Text style={{ color: COLORS.text.muted }}>—</Typography.Text>) : <Typography.Text style={{ color: COLORS.text.muted }}>—</Typography.Text> }, { title: 'Trạng thái', dataIndex: 'status', render: v => <Tag color={v === 'ACTIVE' ? 'green' : 'red'}>{statusLabel(v)}</Tag> }, { title: 'Thao tác', render: (_, row) => <Flex gap={8}><Button onClick={() => setRolesOf(row)}>Vai trò</Button><Popconfirm title={row.status === 'ACTIVE' ? 'Khóa tài khoản này?' : 'Mở khóa tài khoản này?'} description={row.status === 'ACTIVE' ? 'Người dùng sẽ không đăng nhập được nữa.' : 'Người dùng có thể đăng nhập lại.'} okText={row.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'} cancelText="Hủy" onConfirm={() => status.mutate({ id: row.id, value: row.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' })}><Button danger={row.status === 'ACTIVE'}>{row.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}</Button></Popconfirm></Flex> }]} /><UserRolesModal user={rolesOf} roles={allRoles} onClose={() => setRolesOf(null)} /></>;
}

function CreateRoleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
	const client = useQueryClient(); const { message } = App.useApp();
	const createRole = async (values: { code: string; name: string }) => { try { await iamAdminApi.createRole(values); onClose(); client.invalidateQueries({ queryKey: ['iam-admin-roles-permissions'] }); message.success('Đã tạo vai trò'); } catch (error) { message.error(getApiErrorMessage(error, 'Không tạo được vai trò. Mã vai trò có thể đã tồn tại.')); } };
	return <Modal title="Tạo vai trò" open={open} onCancel={() => onClose()} footer={null} destroyOnHidden><Form layout="vertical" onFinish={createRole}><Form.Item name="code" label="Mã vai trò" rules={[{ required: true, pattern: /^[A-Z][A-Z0-9_]{1,49}$/ }]}><Input placeholder="HR_PAYROLL" /></Form.Item><Form.Item name="name" label="Tên vai trò" rules={[{ required: true }]}><Input /></Form.Item><Button type="primary" htmlType="submit">Tạo</Button></Form></Modal>;
}

export function IamAdminPage() {
	const roles = useQuery({ queryKey: ['iam-admin-roles-permissions'], queryFn: iamAdminApi.rolesWithPermissions });
	const [tab, setTab] = useState('accounts'); const [roleOpen, setRoleOpen] = useState(false);
	return <Card style={{ background: COLORS.bg.card, borderColor: COLORS.border.default, borderRadius: COLORS.radius.md }}>
		<PageHeader title="Tài khoản & phân quyền" description="Quản lý tài khoản, vai trò và quyền truy cập."
			actions={tab === 'accounts' && <Button type="primary" onClick={() => setRoleOpen(true)}>Tạo vai trò</Button>} />
		<QueryError error={roles.error} retry={() => roles.refetch()} />
		<Tabs activeKey={tab} onChange={setTab} items={[
			{ key: 'accounts', label: 'Tài khoản & vai trò', children: <AccountsTab allRoles={roles.data ?? []} /> },
			{ key: 'matrix', label: 'Quyền theo vai trò', children: <RolePermissionEditor roles={roles.data ?? []} loading={roles.isLoading} /> },
		]} />
		<CreateRoleModal open={roleOpen} onClose={() => setRoleOpen(false)} />
	</Card>;
}
