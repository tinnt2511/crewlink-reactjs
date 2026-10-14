import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, Form, Input, InputNumber, Space, Switch, Typography } from 'antd';
import { settingsApi, type SettingResponse } from '../api/settingsApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { QueryError } from './QueryError';
import { PERMISSIONS } from '../constants/permissions';

function SettingEditor({ setting, tenantId }: { setting: SettingResponse; tenantId: string }) {
	const { hasPermission } = useAuth();
	const canWrite = hasPermission(PERMISSIONS.ORG_UNIT_WRITE) || hasPermission(PERMISSIONS.EMPLOYEE_ASSIGNMENT_WRITE);
	const { message } = App.useApp();
	const client = useQueryClient();
	const save = useMutation({ mutationFn: (value: unknown) => settingsApi.update(tenantId, setting.key, value),
		onSuccess: () => { client.invalidateQueries({ queryKey: ['tenant-settings', tenantId] }); message.success('Đã lưu cấu hình'); },
		onError: error => message.error(getApiErrorMessage(error)) });
	return <Card size="small"><Form layout="vertical" disabled={!canWrite || save.isPending} initialValues={{ value: setting.type === 'JSON' ? JSON.stringify(setting.value, null, 2) : setting.value }}
		onFinish={({ value }: { value: unknown }) => save.mutate(setting.type === 'JSON' ? JSON.parse(String(value)) : value)}>
		<Form.Item name="value" label={setting.description} valuePropName={setting.type === 'BOOLEAN' ? 'checked' : 'value'} rules={[
			{ validator: async (_, value) => { if (value === null || value === undefined || value === '') throw new Error('Vui lòng nhập giá trị'); if (setting.type === 'JSON') { try { JSON.parse(String(value)); } catch { throw new Error('Nội dung JSON không hợp lệ'); } } } },
		]}>
			{setting.type === 'BOOLEAN' ? <Switch /> : setting.type === 'INTEGER' || setting.type === 'DECIMAL' ? <InputNumber precision={setting.type === 'INTEGER' ? 0 : undefined} style={{ width: '100%' }} /> : setting.type === 'JSON' ? <Input.TextArea rows={4} /> : <Input />}
		</Form.Item>
		<Space><Typography.Text type="secondary">{setting.resolvedFrom === 'TENANT' ? 'Cấu hình riêng công ty' : 'Giá trị mặc định'}</Typography.Text>{canWrite && <Button htmlType="submit" type="primary" loading={save.isPending}>Lưu</Button>}</Space>
	</Form></Card>;
}
export function TenantSettings({ tenantId }: { tenantId: string }) {
	const query = useQuery({ queryKey: ['tenant-settings', tenantId], queryFn: () => settingsApi.list(tenantId) });
	return <Space orientation="vertical" style={{ width: '100%' }}><QueryError error={query.error} retry={() => query.refetch()} />
		{query.isPending && <Card loading />}{query.data?.map(setting => <SettingEditor key={`${setting.key}:${JSON.stringify(setting.value)}`} setting={setting} tenantId={tenantId} />)}
	</Space>;
}
