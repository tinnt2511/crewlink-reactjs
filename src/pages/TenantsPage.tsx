import { PlusOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, Drawer, Space, Flex, Form, Input, Modal, Table, Typography } from 'antd';
import { useState } from 'react';
import { organizationApi } from '../api/organizationApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { TenantSettings } from '../components/TenantSettings';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import type { CreateTenantRequest, TenantResponse } from '../types/api';
import { PERMISSIONS } from '../constants/permissions';

export function TenantsPage() {
	const { hasPermission } = useAuth();
	const { message } = App.useApp();
	const client = useQueryClient();
	const query = useQuery({ queryKey: ['tenants'], queryFn: organizationApi.listTenants });
	const [settingsTenant, setSettingsTenant] = useState<TenantResponse | null>(null);
	const [editing, setEditing] = useState<TenantResponse | null>(null);
	const [open, setOpen] = useState(false);
	const [form] = Form.useForm<CreateTenantRequest>();
	const save = useMutation({
		mutationFn: (values: CreateTenantRequest) => editing
			? organizationApi.updateTenant(editing.id, { name: values.name, taxCode: values.taxCode ?? null, address: values.address ?? null, legalRepresentative: values.legalRepresentative ?? null })
			: organizationApi.createTenant(values),
		onSuccess: () => { setOpen(false); form.resetFields(); client.invalidateQueries({ queryKey: ['tenants'] }); message.success('Đã lưu thông tin công ty'); },
		onError: (error) => message.error(getApiErrorMessage(error)),
	});
	function show(tenant: TenantResponse | null) { setEditing(tenant); form.resetFields(); if (tenant) form.setFieldsValue(tenant); setOpen(true); }
	return <Card style={{ background: COLORS.bg.card, borderColor: COLORS.border.default, borderRadius: 12 }}>
		<Flex justify="space-between" wrap gap={16} style={{ marginBottom: 24 }}>
			<div><Typography.Title level={4} style={{ margin: 0, color: COLORS.text.main }}>Công ty & Pháp nhân</Typography.Title><Typography.Text type="secondary">Thông tin pháp lý và địa chỉ doanh nghiệp.</Typography.Text></div>
			{hasPermission(PERMISSIONS.ORG_UNIT_WRITE) && <Button type="primary" icon={<PlusOutlined />} onClick={() => show(null)}>Thêm công ty</Button>}
		</Flex>
		<QueryError error={query.error} retry={() => query.refetch()} />
		<Table<TenantResponse> rowKey="id" loading={query.isPending} dataSource={query.data ?? []} scroll={{ x: 800 }} columns={[
			{ title: 'Mã', dataIndex: 'code' }, { title: 'Tên công ty', dataIndex: 'name' },
			{ title: 'Mã số thuế', dataIndex: 'taxCode' }, { title: 'Địa chỉ', dataIndex: 'address' },
			{ title: 'Người đại diện', dataIndex: 'legalRepresentative' },
			{ title: 'Thao tác', render: (_, row) => <Space><Button onClick={() => setSettingsTenant(row)}>Cấu hình</Button>{hasPermission(PERMISSIONS.ORG_UNIT_WRITE) && <Button onClick={() => show(row)}>Chỉnh sửa</Button>}</Space> },
		]} />
		<Drawer title={`Cấu hình: ${settingsTenant?.name ?? ''}`} open={!!settingsTenant} onClose={() => setSettingsTenant(null)} destroyOnHidden>{settingsTenant && <TenantSettings key={settingsTenant.id} tenantId={settingsTenant.id} />}</Drawer>
		<Modal title={editing ? 'Chỉnh sửa công ty' : 'Thêm công ty'} open={open} onCancel={() => { if (!save.isPending) setOpen(false); }} onOk={() => form.submit()} confirmLoading={save.isPending} cancelButtonProps={{ disabled: save.isPending }} destroyOnHidden>
			<Form form={form} layout="vertical" onFinish={(values) => save.mutate(values)} disabled={save.isPending}>
				<Form.Item name="code" label="Mã công ty" rules={[{ required: true, whitespace: true }]}><Input maxLength={50} disabled={!!editing} /></Form.Item>
				<Form.Item name="name" label="Tên công ty" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} /></Form.Item>
				<Form.Item name="taxCode" label="Mã số thuế"><Input maxLength={30} /></Form.Item>
				<Form.Item name="address" label="Địa chỉ"><Input.TextArea maxLength={500} rows={3} /></Form.Item>
				<Form.Item name="legalRepresentative" label="Người đại diện pháp luật"><Input maxLength={255} /></Form.Item>
			</Form>
		</Modal>
	</Card>;
}
