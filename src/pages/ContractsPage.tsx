import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Alert, Button, DatePicker, Flex, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tabs, Tag, Typography, Upload, message } from 'antd';
import { useState } from 'react';
import { contractApi, resolveUserIds, storageApi, type ContractAlert, type ContractDocument } from '../api/operationsApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { EmployeePicker, EmployeeSelect, OperationCard, OperationHeader, TenantPicker, useEmployeeLabel } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { QueryError } from '../components/QueryError';
import { useCompanyState } from '../hooks/useCompany';
import { PERMISSIONS } from '../constants/permissions';
import { statusLabel } from '../constants/labels';
import { COLORS } from '../theme/colors';

const TEMPLATE_VARIABLES = ['employeeName', 'employeeCode', 'tenantName', 'effectiveFrom', 'effectiveTo', 'today'];
const MAX_TEMPLATE_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Xem trước nội dung mẫu với dữ liệu mẫu; báo biến không được hỗ trợ giống cách máy chủ từ chối khi tạo hợp đồng. */
function TemplatePreview({ body, employeeName, employeeCode, tenantName }: { body?: string; employeeName?: string; employeeCode?: string; tenantName?: string }) {
	if (!body) return null;
	const sample: Record<string, string> = { employeeName: employeeName ?? 'Nguyễn Văn An', employeeCode: employeeCode ?? 'NV-00231', tenantName: tenantName ?? 'Công ty mẫu', effectiveFrom: dayjs().format('YYYY-MM-DD'), effectiveTo: dayjs().add(1, 'year').format('YYYY-MM-DD'), today: dayjs().format('YYYY-MM-DD') };
	const unknown = [...new Set([...body.matchAll(/\$\{([a-zA-Z][a-zA-Z0-9]*)}/g)].map(m => m[1]))].filter(v => !TEMPLATE_VARIABLES.includes(v));
	const text = body.replace(/\$\{([a-zA-Z][a-zA-Z0-9]*)}/g, (_, v: string) => sample[v] ?? `⟨${v}?⟩`);
	return <div style={{ marginBottom: 16 }}>
		{unknown.length > 0 && <Alert type="error" showIcon style={{ marginBottom: 8 }} title={`Biến không được hỗ trợ: ${unknown.join(', ')}. Hợp đồng tạo từ mẫu này sẽ bị từ chối.`} />}
		<Typography.Text strong>Xem trước với dữ liệu mẫu</Typography.Text>
		<pre style={{ whiteSpace: 'pre-wrap', margin: '6px 0 0', padding: 12, border: `1px solid ${COLORS.border.default}`, borderRadius: 6, background: COLORS.bg.app, fontFamily: 'inherit' }}>{text}</pre>
	</div>;
}

export function ContractsPage() {
	const { hasPermission } = useAuth();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [employeeId, setEmployeeId] = useState<string>();
	const [busy, setBusy] = useState(false);
	const [parsingTemplate, setParsingTemplate] = useState(false);
	const [signerContractId, setSignerContractId] = useState<string>();
	const [templateForm] = Form.useForm<{ code: string; name: string; body: string }>();
	const employeeLabel = useEmployeeLabel(tenantId);
	const selectedEmployeeName = employeeId ? options.employees.find(e => e.id === employeeId)?.fullName : undefined;
	const selectedEmployeeCode = employeeId ? options.employees.find(e => e.id === employeeId)?.code : undefined;
	const queryClient = useQueryClient();
	const templates = useQuery({ queryKey: ['contract-templates', tenantId], queryFn: () => contractApi.templates(tenantId!), enabled: !!tenantId });
	const documents = useQuery({ queryKey: ['contract-documents', tenantId, employeeId], queryFn: () => contractApi.documents(tenantId!, employeeId!), enabled: !!tenantId && !!employeeId });
	const alerts = useQuery({ queryKey: ['contract-alerts', tenantId], queryFn: () => contractApi.alerts(tenantId!), enabled: !!tenantId && hasPermission(PERMISSIONS.CONTRACT_READ) });
	const alertDocQueries = useQueries({ queries: (alerts.data ?? []).map(a => ({ queryKey: ['contract-alert-doc', tenantId, a.contractId], queryFn: () => contractApi.document(tenantId!, a.contractId), enabled: !!tenantId, staleTime: 60_000 })) });
	const alertDocs: Record<string, ContractDocument> = {};
	(alerts.data ?? []).forEach((a, i) => { const d = alertDocQueries[i]?.data; if (d) alertDocs[a.contractId] = d; });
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
		{ title: 'Ký số', render: (_: unknown, row: ContractDocument) => row.signatureRequestId ? hasPermission(PERMISSIONS.SIGNATURE_REQUEST) && <Button disabled={busy} onClick={() => run(() => contractApi.pollSignature(tenantId!, row.signatureRequestId!), 'Đã đồng bộ trạng thái ký')}>Đồng bộ</Button> : hasPermission(PERMISSIONS.CONTRACT_WRITE) && row.status === 'DRAFT' ? <Space><Button disabled={busy} onClick={() => setSignerContractId(row.id)}>Yêu cầu ký</Button><Popconfirm title="Xác nhận hợp đồng đã ký tay?" description="Hợp đồng chuyển sang Đã ký mà không qua ký số." okText="Xác nhận" cancelText="Hủy" onConfirm={() => run(() => contractApi.activateManually(tenantId!, row.id), 'Đã kích hoạt hợp đồng')}><Button disabled={busy}>Ký tay</Button></Popconfirm></Space> : null },
	];
	return <>
		<OperationHeader eyebrow="HỒ SƠ LAO ĐỘNG" title="Hợp đồng & phụ lục" description="Quản lý mẫu, tạo hợp đồng từ mẫu và theo dõi hiệu lực theo từng nhân viên." />
		<Flex gap={16} wrap align="end" style={{ marginBottom: 20 }}><TenantPicker value={tenantId} onChange={id => { setTenantId(id); setEmployeeId(undefined); }} options={options.tenantOptions} error={options.error} />{tenantId && <EmployeePicker tenantId={tenantId} value={employeeId} onChange={setEmployeeId} employees={options.employees} selfEmployeeId={options.selfEmployeeId} />}</Flex>
		{!tenantId ? <Alert type="info" showIcon title="Chọn công ty để xem hợp đồng." /> : <Tabs items={[
			...(hasPermission(PERMISSIONS.CONTRACT_READ) ? [{ key: 'alerts', label: `Sắp hết hạn${(alerts.data ?? []).length ? ` (${alerts.data!.length})` : ''}`, children: <OperationCard><QueryError error={alerts.error} retry={() => alerts.refetch()} /><Table rowKey="id" loading={alerts.isLoading} dataSource={[...(alerts.data ?? [])].sort((a, b) => a.dueOn.localeCompare(b.dueOn))} locale={{ emptyText: 'Không có hợp đồng nào sắp hết hạn' }} columns={[{ title: 'Nhân viên', render: (_: unknown, a: ContractAlert) => { const d = alertDocs[a.contractId]; return d ? employeeLabel(d.employeeId) : '…'; } }, { title: 'Loại', render: (_: unknown, a: ContractAlert) => alertDocs[a.contractId] ? (alertDocs[a.contractId].kind === 'ADDENDUM' ? 'Phụ lục' : 'Hợp đồng') : '' }, { title: 'Ngày đến hạn', dataIndex: 'dueOn' }, { title: 'Còn lại', render: (_: unknown, a: ContractAlert) => { const days = dayjs(a.dueOn).diff(dayjs().startOf('day'), 'day'); return days < 0 ? <Tag color="red">Quá hạn {-days} ngày</Tag> : <Tag color={days <= 14 ? 'orange' : 'default'}>{days} ngày</Tag>; } }]} /></OperationCard> }] : []),
			{ key: 'documents', label: 'Hợp đồng', children: <OperationCard title="Hồ sơ hợp đồng"><QueryError error={documents.error} retry={() => documents.refetch()} />{hasPermission(PERMISSIONS.CONTRACT_WRITE) && <Form layout="vertical" onFinish={values => run(() => contractApi.createDocument(tenantId, { employeeId: employeeId!, templateId: values.templateId, effectiveFrom: values.effectiveFrom.format('YYYY-MM-DD'), effectiveTo: values.effectiveTo?.format('YYYY-MM-DD'), parentContractId: values.parentContractId || undefined }), 'Đã tạo hợp đồng')}><Flex gap={12} wrap align="end"><Form.Item name="templateId" label="Mẫu hợp đồng" rules={[{ required: true }]}><Select style={{ minWidth: 220 }} options={(templates.data ?? []).map(t => ({ value: t.id, label: `${t.code} · ${t.name} v${t.version}` }))} /></Form.Item><Form.Item name="effectiveFrom" label="Ngày hiệu lực" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item><Form.Item name="effectiveTo" label="Ngày hết hạn" extra="Bỏ trống: mẫu có thời hạn sẽ tự tính từ ngày hiệu lực"><DatePicker format="DD/MM/YYYY" /></Form.Item><Form.Item name="parentContractId" label="Hợp đồng gốc (nếu là phụ lục)"><Select allowClear style={{ minWidth: 220 }} options={(documents.data ?? []).filter(d => d.kind === 'CONTRACT').map(d => ({ value: d.id, label: `${d.effectiveFrom} · ${d.id.slice(0, 8)}` }))} /></Form.Item><Form.Item><Button type="primary" htmlType="submit" loading={busy} disabled={!employeeId}>Tạo hồ sơ</Button></Form.Item></Flex></Form>}{!employeeId ? <Alert type="info" title="Chọn nhân viên để xem hồ sơ." /> : <Table rowKey="id" columns={columns} dataSource={documents.data ?? []} loading={documents.isLoading} scroll={{ x: 760 }} pagination={{ pageSize: 8 }} />}</OperationCard> },
			{ key: 'templates', label: 'Mẫu', children: <OperationCard title="Mẫu hợp đồng"><QueryError error={templates.error} retry={() => templates.refetch()} />{hasPermission(PERMISSIONS.CONTRACT_WRITE) && <Form form={templateForm} layout="vertical" onFinish={values => run(() => contractApi.createTemplate(tenantId, values), 'Đã tạo phiên bản mẫu')}><Flex gap={12} wrap><Form.Item name="code" label="Mã mẫu" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="name" label="Tên mẫu" rules={[{ required: true }]}><Input style={{ minWidth: 240 }} /></Form.Item><Form.Item name="termMonths" label="Thời hạn (tháng)" extra="Bỏ trống nếu không xác định thời hạn"><InputNumber min={1} max={120} /></Form.Item></Flex><Form.Item label="Tải tệp mẫu"><Upload accept=".docx,.pdf" maxCount={1} showUploadList={false} beforeUpload={async file => { if (!/\.(docx|pdf)$/i.test(file.name)) { message.error('Chỉ hỗ trợ tệp DOCX hoặc PDF.'); return Upload.LIST_IGNORE; } if (file.size > MAX_TEMPLATE_UPLOAD_BYTES) { message.error('Tệp mẫu không được vượt quá 10 MB.'); return Upload.LIST_IGNORE; } setParsingTemplate(true); try { const parsed = await contractApi.parseTemplate(tenantId, file); templateForm.setFieldValue('body', parsed.body); message.success('Đã trích xuất nội dung. Vui lòng kiểm tra lại trước khi lưu.'); } catch (error) { message.error(getApiErrorMessage(error)); } finally { setParsingTemplate(false); } return Upload.LIST_IGNORE; }}><Button loading={parsingTemplate}>Chọn tệp DOCX hoặc PDF</Button></Upload></Form.Item><Form.Item name="body" label="Nội dung mẫu" rules={[{ required: true }]} extra="Nội dung trích xuất có thể chỉnh sửa. Định dạng trình bày của tệp gốc không được giữ lại. Biến dùng được: ${employeeName}, ${employeeCode}, ${tenantName}, ${effectiveFrom}, ${effectiveTo}, ${today}"><Input.TextArea rows={6} /></Form.Item><Form.Item noStyle shouldUpdate={(x, y) => x.body !== y.body}>{({ getFieldValue }) => <TemplatePreview body={getFieldValue('body')} employeeName={selectedEmployeeName} employeeCode={selectedEmployeeCode} tenantName={options.tenantOptions.find(o => o.value === tenantId)?.label} />}</Form.Item><Button type="primary" htmlType="submit" loading={busy || parsingTemplate}>Lưu mẫu</Button></Form>}<Table rowKey="id" dataSource={templates.data ?? []} columns={[{ title: 'Mã', dataIndex: 'code' }, { title: 'Tên', dataIndex: 'name' }, { title: 'Phiên bản', dataIndex: 'version' }]} pagination={{ pageSize: 8 }} /></OperationCard> },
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
