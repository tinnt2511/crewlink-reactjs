import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, Flex, Form, Input, Modal, Select, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { iamAdminApi } from '../api/operationsApi';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import { PERMISSIONS } from '../constants/permissions';

export function IamAdminPage() {
	const client = useQueryClient(); const { message } = App.useApp();
	const users = useQuery({ queryKey: ['iam-admin-users'], queryFn: iamAdminApi.users }); const roles = useQuery({ queryKey: ['iam-admin-roles'], queryFn: iamAdminApi.roles });
	const permissions = useQuery({ queryKey: ['iam-admin-permissions'], queryFn: iamAdminApi.permissions }); const [roleOpen, setRoleOpen] = useState(false);
	const scopes = useQuery({ queryKey: ['iam-admin-scopes'], queryFn: () => iamAdminApi.scopes(PERMISSIONS.EMPLOYEE_READ) });
	const status = useMutation({ mutationFn: ({ id, value }: { id: string; value: string }) => iamAdminApi.setStatus(id, value), onSuccess: () => { client.invalidateQueries({ queryKey: ['iam-admin-users'] }); message.success('Đã cập nhật trạng thái'); } });
	const createRole = async (values: { code: string; name: string }) => { try { await iamAdminApi.createRole(values); setRoleOpen(false); client.invalidateQueries({ queryKey: ['iam-admin-roles'] }); message.success('Đã tạo vai trò'); } catch (error) { message.error(String(error)); } };
	return <Card style={{ background: COLORS.bg.card, borderColor: COLORS.border.default, borderRadius: 12 }}><Flex justify="space-between"><Typography.Title level={4}>Phân quyền & vai trò</Typography.Title><Button type="primary" onClick={() => setRoleOpen(true)}>Tạo vai trò</Button></Flex><QueryError error={users.error} retry={() => users.refetch()} /><Flex gap={16} wrap><Card title="Vai trò" size="small"><Typography.Text>{roles.data?.length ?? 0} role khả dụng</Typography.Text></Card><Card title="Permission" size="small"><Typography.Text>{permissions.data?.length ?? 0} quyền khả dụng</Typography.Text></Card><Card title="Grant EMPLOYEE_READ" size="small"><Typography.Text>{scopes.data?.length ?? 0} scope đang hiệu lực</Typography.Text></Card></Flex><Table style={{ marginTop: 20 }} rowKey="id" dataSource={users.data ?? []} loading={users.isLoading} columns={[{ title: 'Số điện thoại', dataIndex: 'phone' }, { title: 'Employee ID', dataIndex: 'employeeId' }, { title: 'Trạng thái', dataIndex: 'status', render: v => <Tag color={v === 'ACTIVE' ? 'green' : 'red'}>{v}</Tag> }, { title: 'Thao tác', render: (_, row) => <Select value={row.status} onChange={value => status.mutate({ id: row.id, value })} options={['ACTIVE', 'DISABLED'].map(value => ({ value, label: value }))} style={{ width: 130 }} /> }]} /><Modal title="Tạo vai trò" open={roleOpen} onCancel={() => setRoleOpen(false)} footer={null}><Form layout="vertical" onFinish={createRole}><Form.Item name="code" label="Mã vai trò" rules={[{ required: true, pattern: /^[A-Z][A-Z0-9_]{1,49}$/ }]}><Input placeholder="HR_PAYROLL" /></Form.Item><Form.Item name="name" label="Tên vai trò" rules={[{ required: true }]}><Input /></Form.Item><Button type="primary" htmlType="submit">Tạo</Button></Form></Modal></Card>;
}
