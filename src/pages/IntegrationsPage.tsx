import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Flex, Form, Input, Modal, Popconfirm, Select, Space, Table, Tabs, Tag, Typography, message } from 'antd';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { integrationApi, type Webhook } from '../api/operationsApi';
import { useAuth } from '../auth/AuthContext';
import { EmployeeSelect, WorkSiteSelect, OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { QueryError } from '../components/QueryError';
import { ZkDevicesPanel } from './ZkDevicesPanel';
import { FEATURES } from '../config/features';
import { useCompanyState } from '../hooks/useCompany';
import { PERMISSIONS } from '../constants/permissions';
import { punchDirectionLabel, punchSourceLabel, statusLabel, toOptions } from '../constants/labels';

export function IntegrationsPage() {
	const { hasPermission } = useAuth();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [file, setFile] = useState<File>();
	const [secret, setSecret] = useState<string>();
	const [selectedWebhook, setSelectedWebhook] = useState<string>();
	const [busy, setBusy] = useState(false);
	const client = useQueryClient();
	const webhooks = useQuery({ queryKey: ['integration-webhooks', tenantId], queryFn: () => integrationApi.webhooks(tenantId!), enabled: !!tenantId && hasPermission(PERMISSIONS.INTEGRATION_MANAGE) });
	const deliveries = useQuery({ queryKey: ['integration-deliveries', tenantId, selectedWebhook], queryFn: () => integrationApi.deliveries(tenantId!, selectedWebhook!), enabled: !!tenantId && !!selectedWebhook });
	async function run(task: () => Promise<unknown>, label: string) { setBusy(true); try { await task(); message.success(label); await client.invalidateQueries({ predicate: query => String(query.queryKey[0]).startsWith('integration-') }); } catch (error) { message.error(getApiErrorMessage(error)); } finally { setBusy(false); } }
	async function exportFile(values: { range: [{ format: (f: string) => string }, { format: (f: string) => string }] }) {
		setBusy(true);
		try { const blob = await integrationApi.exportAttendance(tenantId!, values.range[0].format('YYYY-MM-DD'), values.range[1].format('YYYY-MM-DD')); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `crewlink-attendance-${values.range[0].format('YYYY-MM-DD')}-${values.range[1].format('YYYY-MM-DD')}.xlsx`; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 60000); }
		catch (error) { message.error(getApiErrorMessage(error)); }
		finally { setBusy(false); }
	}
	async function register(values: { targetUrl: string }) { setBusy(true); try { const result = await integrationApi.registerWebhook(tenantId!, values.targetUrl); setSecret(result.secret); await client.invalidateQueries({ queryKey: ['integration-webhooks'] }); } catch (error) { message.error(getApiErrorMessage(error)); } finally { setBusy(false); } }
	return <>
		<OperationHeader eyebrow="KẾT NỐI" title="Tích hợp dữ liệu" description="Dành cho kết nối hệ thống ngoài: nhập sự kiện chấm công chuẩn hóa, trao đổi XLSX và quản lý webhook. Nhân viên chấm công ở trang Chấm công." />
		<TenantPicker value={tenantId} onChange={setTenantId} options={options.tenantOptions} error={options.error} />
		{!tenantId ? <Alert type="info" showIcon title="Chọn công ty để thao tác tích hợp." /> : <Tabs items={[
			...(FEATURES.zkteco && (hasPermission(PERMISSIONS.INTEGRATION_MANAGE) || hasPermission(PERMISSIONS.INTEGRATION_INGEST)) ? [{ key: 'zk', label: 'Máy chấm công ZKTeco', children: <ZkDevicesPanel tenantId={tenantId} /> }] : []),
			...(FEATURES.ingestEvent && hasPermission(PERMISSIONS.INTEGRATION_INGEST) ? [{ key: 'event', label: 'Nhập sự kiện', children: <OperationCard title="Sự kiện chấm công"><Form layout="vertical" onFinish={values => run(() => integrationApi.ingest(tenantId, { ...values, occurredAt: values.occurredAt.format('YYYY-MM-DDTHH:mm:ssZ'), externalEventId: values.externalEventId.trim() }), 'Đã tiếp nhận sự kiện')}><Flex gap={12} wrap><Form.Item name="employeeId" label="Nhân viên" rules={[{ required: true }]}><EmployeeSelect tenantId={tenantId} /></Form.Item><Form.Item name="workSiteId" label="Địa điểm" rules={[{ required: true }]}><WorkSiteSelect tenantId={tenantId} /></Form.Item><Form.Item name="source" label="Nguồn" rules={[{ required: true }]}><Select style={{ width: 130 }} options={toOptions(['FACE', 'WIFI', 'QR', 'DEVICE'], punchSourceLabel)} /></Form.Item><Form.Item name="direction" label="Chiều" rules={[{ required: true }]}><Select style={{ width: 100 }} options={toOptions(['IN', 'OUT'], punchDirectionLabel)} /></Form.Item></Flex><Flex gap={12} wrap><Form.Item name="externalEventId" label="Mã sự kiện ngoài" rules={[{ required: true }]}><Input style={{ minWidth: 240 }} /></Form.Item><Form.Item name="occurredAt" label="Thời gian xảy ra" rules={[{ required: true }]}><DatePicker showTime format="DD/MM/YYYY HH:mm:ss" style={{ minWidth: 280 }} /></Form.Item></Flex><Button type="primary" htmlType="submit" loading={busy}>Tiếp nhận</Button></Form><Typography.Paragraph type="secondary" style={{ marginTop: 16 }}>Mã sự kiện ngoài được dùng để chống nhập trùng; giữ nguyên mã khi gửi lại.</Typography.Paragraph></OperationCard> }, { key: 'import', label: 'Nhập XLSX', children: <OperationCard title="Nhập bảng chấm công"><Space orientation="vertical"><Input type="file" accept=".xlsx" onChange={e => setFile(e.target.files?.[0])} /><Button type="primary" disabled={!file} loading={busy} onClick={() => run(() => integrationApi.importAttendance(tenantId, file!), 'Đã nhập bảng chấm công')}>Nhập dữ liệu</Button></Space></OperationCard> }] : []),
			...(hasPermission(PERMISSIONS.INTEGRATION_EXPORT) ? [{ key: 'export', label: 'Xuất XLSX', children: <OperationCard title="Xuất lượt chấm công"><Form layout="inline" onFinish={exportFile}><Form.Item name="range" label="Khoảng ngày" rules={[{ required: true }]}><DatePicker.RangePicker format="DD/MM/YYYY" /></Form.Item><Button type="primary" htmlType="submit" loading={busy}>Tải XLSX</Button></Form></OperationCard> }] : []),
			...(hasPermission(PERMISSIONS.INTEGRATION_MANAGE) ? [{ key: 'webhooks', label: 'Webhook', children: <OperationCard title="Điểm nhận webhook"><QueryError error={webhooks.error} retry={() => webhooks.refetch()} /><Form layout="inline" style={{ marginBottom: 16 }} onFinish={register}><Form.Item name="targetUrl" label="URL nhận" rules={[{ required: true, type: 'url' }]}><Input placeholder="https://example.com/webhook…" style={{ minWidth: 330 }} /></Form.Item><Button type="primary" htmlType="submit" loading={busy}>Đăng ký</Button></Form><Table rowKey="id" dataSource={webhooks.data ?? []} scroll={{ x: 700 }} columns={[{ title: 'Sự kiện', dataIndex: 'eventType' }, { title: 'Đích', dataIndex: 'targetUrl' }, { title: 'Trạng thái', dataIndex: 'enabled', render: (v: boolean) => <Tag color={v ? 'success' : 'default'}>{v ? 'Đang bật' : 'Tắt'}</Tag> }, { title: 'Thao tác', render: (_: unknown, row: Webhook) => <Space><Button onClick={() => setSelectedWebhook(row.id)}>Lịch sử gửi</Button>{row.enabled && <Popconfirm title="Tắt webhook?" description="Hệ thống ngoài sẽ ngừng nhận dữ liệu từ điểm này." okText="Tắt" cancelText="Hủy" onConfirm={() => run(() => integrationApi.disableWebhook(tenantId, row.id), 'Đã tắt webhook')}><Button disabled={busy}>Tắt</Button></Popconfirm>}</Space> }]} /></OperationCard> }] : []),
		]} />}
		<Modal title="Bí mật webhook — chỉ hiển thị một lần" open={!!secret} onCancel={() => setSecret(undefined)} onOk={() => setSecret(undefined)} okText="Đã lưu an toàn" cancelButtonProps={{ style: { display: 'none' } }}><Alert type="warning" title="Sao chép và lưu bí mật này ngay. Bạn sẽ không thể xem lại sau khi đóng." /><Typography.Paragraph style={{ marginTop: 16 }} copyable={{ text: secret }}>{secret}</Typography.Paragraph></Modal>
		<Modal title="Lịch sử gửi webhook" open={!!selectedWebhook} onCancel={() => setSelectedWebhook(undefined)} footer={null} destroyOnHidden><QueryError error={deliveries.error} retry={() => deliveries.refetch()} /><Table rowKey="id" dataSource={deliveries.data ?? []} columns={[{ title: 'Sự kiện', dataIndex: 'eventId' }, { title: 'Trạng thái', dataIndex: 'status', render: (v: string) => statusLabel(v) }, { title: 'Lần thử', dataIndex: 'attempts' }]} /></Modal>
	</>;
}
