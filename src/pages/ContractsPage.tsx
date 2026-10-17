import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Flex, Form, Input, Modal, Select, Space, Table, Tabs, Tag, Typography, message } from 'antd';
import { useState } from 'react';
import { contractApi, resolveUserIds, storageApi, type ContractDocument } from '../api/operationsApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { EmployeePicker, EmployeeSelect, OperationCard, OperationHeader, TenantPicker, useEmployeeLabel } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { QueryError } from '../components/QueryError';
import { useCompanyState } from '../hooks/useCompany';
import { PERMISSIONS } from '../constants/permissions';
import { statusLabel } from '../constants/labels';

export function ContractsPage() {
	const { hasPermission } = useAuth();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [employeeId, setEmployeeId] = useState<string>();
	const [busy, setBusy] = useState(false);
	const [signerContractId, setSignerContractId] = useState<string>();
	const employeeLabel = useEmployeeLabel(tenantId);
	const queryClient = useQueryClient();
	const templates = useQuery({ queryKey: ['contract-templates', tenantId], queryFn: () => contractApi.templates(tenantId!), enabled: !!tenantId });
	const documents = useQuery({ queryKey: ['contract-documents', tenantId, employeeId], queryFn: () => contractApi.documents(tenantId!, employeeId!), enabled: !!tenantId && !!employeeId });
	const alerts = useQuery({ queryKey: ['contract-alerts', tenantId], queryFn: () => contractApi.alerts(tenantId!), enabled: !!tenantId && hasPermission(PERMISSIONS.CONTRACT_READ) });
	async function run(task: () => Promise<unknown>, label: string) {
		setBusy(true);
		try { await task(); message.success(label); await queryClient.invalidateQueries({ predicate: query => String(query.queryKey[0]).startsWith('contract-') }); return true; }
		catch (error) { message.error(getApiErrorMessage(error)); return false; }
		finally { setBusy(false); }
	}
	async function openFile(fileId: string) {
		try { const url = await storageApi.signedUrl(fileId); window.open(url, '_blank', 'noopener,noreferrer'); }
		catch (error) { message.error(getApiErrorMessage(error)); }
	}
	const columns = [
		{ title: 'Loại', dataIndex: 'kind', render: (value: string) => value === 'ADDENDUM' ? 'Phụ lục' : 'Hợp đồng' },
		{ title: 'Hiệu lực', render: (_: unknown, row: ContractDocument) => `${row.effectiveFrom} → ${row.effectiveTo ?? 'Không thời hạn'}` },
		{ title: 'Trạng thái', dataIndex: 'status', render: (value: string) => <Tag>{statusLabel(value)}</Tag> },
		{ title: 'Tệp', render: (_: unknown, row: ContractDocument) => <Space><Button type="link" onClick={() => openFile(row.generatedFileId)}>Bản tạo</Button>{row.signedFileId && <Button type="link" onClick={() => openFile(row.signedFileId!)}>Bản ký</Button>}</Space> },
		{ title: 'Ký số', render: (_: unknown, row: ContractDocument) => row.signatureRequestId ? hasPermission(PERMISSIONS.SIGNATURE_REQUEST) && <Button disabled={busy} onClick={() => run(() => contractApi.pollSignature(tenantId!, row.signatureRequestId!), 'Đã đồng bộ trạng thái ký')}>Đồng bộ</Button> : hasPermission(PERMISSIONS.CONTRACT_WRITE) ? <Button disabled={busy} onClick={() => setSignerContractId(row.id)}>Yêu cầu ký</Button> : null },
	];
	return <>
		<OperationHeader eyebrow="HỒ SƠ LAO ĐỘNG" title="Hợp đồng & phụ lục" description="Quản lý mẫu, tạo hợp đồng từ mẫu và theo dõi hiệu lực theo từng nhân viên." />
		<Flex gap={16} wrap align="end" style={{ marginBottom: 20 }}><TenantPicker value={tenantId} onChange={id => { setTenantId(id); setEmployeeId(undefined); }} options={options.tenantOptions} error={options.error} />{tenantId && <EmployeePicker tenantId={tenantId} value={employeeId} onChange={setEmployeeId} employees={options.employees} selfEmployeeId={options.selfEmployeeId} />}</Flex>
		{!tenantId ? <Alert type="info" showIcon title="Chọn công ty để xem hợp đồng." /> : <Tabs items={[
			{ key: 'documents', label: 'Hợp đồng', children: <OperationCard title="Hồ sơ hợp đồng"><QueryError error={documents.error} retry={() => documents.refetch()} />{hasPermission(PERMISSIONS.CONTRACT_WRITE) && <Form layout="vertical" onFinish={values => run(() => contractApi.createDocument(tenantId, { employeeId: employeeId!, templateId: values.templateId, effectiveFrom: values.effectiveFrom.format('YYYY-MM-DD'), effectiveTo: values.effectiveTo?.format('YYYY-MM-DD'), parentContractId: values.parentContractId || undefined }), 'Đã tạo hợp đồng')}><Flex gap={12} wrap align="end"><Form.Item name="templateId" label="Mẫu hợp đồng" rules={[{ required: true }]}><Select style={{ minWidth: 220 }} options={(templates.data ?? []).map(t => ({ value: t.id, label: `${t.code} · ${t.name} v${t.version}` }))} /></Form.Item><Form.Item name="effectiveFrom" label="Ngày hiệu lực" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item><Form.Item name="effectiveTo" label="Ngày hết hạn"><DatePicker format="DD/MM/YYYY" /></Form.Item><Form.Item name="parentContractId" label="Hợp đồng gốc (nếu là phụ lục)"><Select allowClear style={{ minWidth: 220 }} options={(documents.data ?? []).filter(d => d.kind === 'CONTRACT').map(d => ({ value: d.id, label: `${d.effectiveFrom} · ${d.id.slice(0, 8)}` }))} /></Form.Item><Form.Item><Button type="primary" htmlType="submit" loading={busy} disabled={!employeeId}>Tạo hồ sơ</Button></Form.Item></Flex></Form>}{!employeeId ? <Alert type="info" title="Chọn nhân viên để xem hồ sơ." /> : <Table rowKey="id" columns={columns} dataSource={documents.data ?? []} loading={documents.isLoading} scroll={{ x: 760 }} pagination={{ pageSize: 8 }} />}</OperationCard> },
			{ key: 'templates', label: 'Mẫu', children: <OperationCard title="Mẫu hợp đồng"><QueryError error={templates.error} retry={() => templates.refetch()} />{hasPermission(PERMISSIONS.CONTRACT_WRITE) && <Form layout="vertical" onFinish={values => run(() => contractApi.createTemplate(tenantId, values), 'Đã tạo phiên bản mẫu')}><Flex gap={12} wrap><Form.Item name="code" label="Mã mẫu" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="name" label="Tên mẫu" rules={[{ required: true }]}><Input style={{ minWidth: 240 }} /></Form.Item></Flex><Form.Item name="body" label="Nội dung mẫu" rules={[{ required: true }]}><Input.TextArea rows={6} /></Form.Item><Button type="primary" htmlType="submit" loading={busy}>Lưu mẫu</Button></Form>}<Table rowKey="id" dataSource={templates.data ?? []} columns={[{ title: 'Mã', dataIndex: 'code' }, { title: 'Tên', dataIndex: 'name' }, { title: 'Phiên bản', dataIndex: 'version' }]} pagination={{ pageSize: 8 }} /></OperationCard> },
			...(hasPermission(PERMISSIONS.CONTRACT_READ) ? [{ key: 'alerts', label: 'Sắp hết hạn', children: <OperationCard><QueryError error={alerts.error} retry={() => alerts.refetch()} /><Table rowKey="id" dataSource={alerts.data ?? []} columns={[{ title: 'Hợp đồng', dataIndex: 'contractId' }, { title: 'Ngày đến hạn', dataIndex: 'dueOn' }]} /></OperationCard> }] : []),
		]} />}
		<Typography.Paragraph type="secondary">Ký số chỉ gửi yêu cầu khi nhà cung cấp CA được cấu hình trên hệ thống; chưa có nhà cung cấp thì API trả lỗi và không tạo chữ ký pháp lý.</Typography.Paragraph>
		<Modal title="Gửi yêu cầu ký số" open={!!signerContractId} onCancel={() => setSignerContractId(undefined)} footer={null} destroyOnHidden>
			<Form layout="vertical" onFinish={async values => { if (await run(async () => contractApi.requestSignature(tenantId!, signerContractId!, (await resolveUserIds([values.signerEmployeeId], employeeLabel))[0]), 'Đã gửi yêu cầu ký')) setSignerContractId(undefined); }}>
				<Form.Item name="signerEmployeeId" label="Người ký" rules={[{ required: true, message: 'Chọn người ký' }]}><EmployeeSelect tenantId={tenantId} style={{ width: '100%' }} placeholder="Chọn nhân viên theo mã hoặc tên" /></Form.Item>
				<Button type="primary" htmlType="submit" loading={busy}>Gửi yêu cầu</Button>
			</Form>
		</Modal>
	</>;
}
