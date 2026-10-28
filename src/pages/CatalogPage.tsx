import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Flex, Form, Input, InputNumber, Modal, Select, Space, Table, Tabs, Tag, TimePicker, Typography, message } from 'antd';
import { useState } from 'react';
import { catalogApi, type CatalogItem, type CatalogKind, type LegalParameter, type LegalParameterCode } from '../api/operationsApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { QueryError } from '../components/QueryError';
import { useCompanyState } from '../hooks/useCompany';
import { PERMISSIONS } from '../constants/permissions';

const catalogKinds: { value: CatalogKind; label: string }[] = [
	{ value: 'CONTRACT_TYPE', label: 'Loại hợp đồng' }, { value: 'LEAVE_TYPE', label: 'Loại nghỉ' },
	{ value: 'WORK_SHIFT', label: 'Ca làm việc' }, { value: 'HOLIDAY', label: 'Ngày lễ' },
];
const legalCodes: { value: LegalParameterCode; label: string }[] = [
	{ value: 'SOCIAL_INSURANCE_EMPLOYEE_RATE', label: 'Tỷ lệ BHXH nhân viên' },
	{ value: 'SOCIAL_INSURANCE_EMPLOYER_RATE', label: 'Tỷ lệ BHXH doanh nghiệp' },
	{ value: 'REGIONAL_MINIMUM_WAGE', label: 'Lương tối thiểu vùng' },
	{ value: 'PERSONAL_INCOME_TAX_BRACKET', label: 'Bậc thuế TNCN' },
];
const currentDate = new Date().toISOString().slice(0, 10);
export function CatalogPage() {
	const { hasPermission } = useAuth();
	const options = useOperationOptions();
	const client = useQueryClient();
	const [tenantId, setTenantId] = useCompanyState();
	const [kind, setKind] = useState<CatalogKind>();
	const [atDate, setAtDate] = useState(currentDate);
	const items = useQuery({ queryKey: ['catalog-items', tenantId, kind], queryFn: () => catalogApi.items(tenantId!, kind), enabled: !!tenantId && hasPermission(PERMISSIONS.CATALOG_READ) });
	const legal = useQuery({ queryKey: ['legal-parameters', tenantId, atDate], queryFn: () => catalogApi.legal(tenantId!, atDate), enabled: !!tenantId && hasPermission(PERMISSIONS.LEGAL_PARAMETER_READ) });
	const history = useQuery({ queryKey: ['legal-history', tenantId], queryFn: () => catalogApi.legalHistory(tenantId!), enabled: !!tenantId && hasPermission(PERMISSIONS.LEGAL_PARAMETER_READ) });
	const [editing, setEditing] = useState<CatalogItem>();
	const [editForm] = Form.useForm();
	const [busy, setBusy] = useState(false);
	async function run(task: () => Promise<unknown>, label: string) { setBusy(true); try { await task(); message.success(label); await client.invalidateQueries({ predicate: query => String(query.queryKey[0]).includes('catalog') || String(query.queryKey[0]).includes('legal-') }); } catch (error) { message.error(getApiErrorMessage(error)); } finally { setBusy(false); } }
	return <><OperationHeader eyebrow="DANH MỤC & PHÁP LÝ" title="Danh mục dùng chung" description="Quản lý các mã dùng chung và tham số pháp lý có hiệu lực theo ngày của từng công ty." /><TenantPicker value={tenantId} onChange={setTenantId} options={options.tenantOptions} error={options.error} />{!tenantId ? <Alert type="info" showIcon title="Chọn công ty để xem danh mục." /> : <Tabs items={[
		{ key: 'items', label: 'Danh mục', children: <OperationCard title="Mã danh mục"><Flex gap={12} wrap style={{ marginBottom: 16 }}><Select allowClear placeholder="Lọc theo loại" value={kind} onChange={setKind} options={catalogKinds} style={{ minWidth: 220 }} /></Flex>{hasPermission(PERMISSIONS.CATALOG_WRITE) && <Form layout="inline" style={{ marginBottom: 16 }} onFinish={({ holidayDate, shiftRange, ...values }) => run(() => catalogApi.createItem(tenantId, { ...values, holidayDate: holidayDate?.format('YYYY-MM-DD'), shiftStart: shiftRange?.[0]?.format('HH:mm'), shiftEnd: shiftRange?.[1]?.format('HH:mm') }), 'Đã thêm danh mục')}><Form.Item name="kind" label="Loại" rules={[{ required: true }]}><Select options={catalogKinds} style={{ width: 180 }} /></Form.Item><Form.Item name="code" label="Mã" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="name" label="Tên" rules={[{ required: true }]}><Input /></Form.Item><Form.Item noStyle shouldUpdate={(a, b) => a.kind !== b.kind}>{({ getFieldValue }) => getFieldValue('kind') === 'HOLIDAY' ? <Form.Item name="holidayDate" label="Ngày lễ" rules={[{ required: true, message: 'Chọn ngày lễ' }]}><DatePicker format="DD/MM/YYYY" /></Form.Item> : getFieldValue('kind') === 'WORK_SHIFT' ? <Form.Item name="shiftRange" label="Giờ ca" rules={[{ required: true, message: 'Chọn giờ vào – ra' }]}><TimePicker.RangePicker format="HH:mm" /></Form.Item> : null}</Form.Item><Form.Item name="active" initialValue={true} label="Hoạt động"><Select options={[{ value: true, label: 'Có' }, { value: false, label: 'Không' }]} /></Form.Item><Button type="primary" htmlType="submit" loading={busy}>Thêm</Button></Form>}<QueryError error={items.error} retry={() => items.refetch()} /><Table rowKey="id" dataSource={items.data ?? []} columns={[{ title: 'Loại', dataIndex: 'kind', render: v => catalogKinds.find(k => k.value === v)?.label ?? v }, { title: 'Mã', dataIndex: 'code' }, { title: 'Tên', dataIndex: 'name' }, { title: 'Ngày lễ', dataIndex: 'holidayDate' }, { title: 'Trạng thái', dataIndex: 'active', render: v => <Tag color={v ? 'success' : 'default'}>{v ? 'Hoạt động' : 'Tắt'}</Tag> }, ...(hasPermission(PERMISSIONS.CATALOG_WRITE) ? [{ title: '', render: (_: unknown, row: CatalogItem) => <Button size="small" onClick={() => { setEditing(row); editForm.setFieldsValue({ name: row.name, active: row.active }); }}>Sửa</Button> }] : [])]} /></OperationCard> },
		{ key: 'legal', label: 'Tham số pháp lý', children: <OperationCard title="Tham số có hiệu lực"><Flex gap={12} wrap align="end" style={{ marginBottom: 16 }}><Space orientation="vertical"><span>Ngày áp dụng</span><Input type="date" value={atDate} onChange={e => setAtDate(e.target.value)} /></Space></Flex>{hasPermission(PERMISSIONS.LEGAL_PARAMETER_WRITE) && <Form layout="inline" style={{ marginBottom: 16 }} onFinish={values => run(() => catalogApi.createLegal(tenantId, { ...values, effectiveFrom: values.effectiveFrom.format('YYYY-MM-DD'), effectiveTo: values.effectiveTo?.format('YYYY-MM-DD'), value: Number(values.value) }), 'Đã thêm tham số')}><Form.Item name="code" label="Tham số" rules={[{ required: true }]}><Select options={legalCodes} style={{ minWidth: 250 }} /></Form.Item><Form.Item name="regionCode" label="Vùng"><Input placeholder="I, II…" /></Form.Item><Form.Item noStyle shouldUpdate={(a, b) => a.code !== b.code}>{({ getFieldValue }) => getFieldValue('code') === 'PERSONAL_INCOME_TAX_BRACKET' && <><Form.Item name="bracketFrom" label="Bậc từ (VND)" rules={[{ required: true }]}><InputNumber min={0} style={{ width: 150 }} /></Form.Item><Form.Item name="bracketTo" label="Đến (VND)" extra="Để trống nếu là bậc cao nhất"><InputNumber min={0} style={{ width: 150 }} /></Form.Item></>}</Form.Item><Form.Item name="value" label="Giá trị" rules={[{ required: true }]}><InputNumber min={0} /></Form.Item><Form.Item name="unit" label="Đơn vị" rules={[{ required: true }]}><Select options={[{ value: 'PERCENT', label: '%' }, { value: 'VND', label: 'VND' }]} style={{ width: 100 }} /></Form.Item><Form.Item name="effectiveFrom" label="Từ ngày" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item><Form.Item name="legalReference" label="Căn cứ" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="sourceUrl" label="Nguồn URL" rules={[{ required: true, type: 'url' }]}><Input /></Form.Item><Button type="primary" htmlType="submit" loading={busy}>Thêm</Button></Form>}<QueryError error={legal.error} retry={() => legal.refetch()} /><Table rowKey="id" dataSource={legal.data ?? []} columns={[{ title: 'Tham số', dataIndex: 'code', render: v => legalCodes.find(c => c.value === v)?.label ?? v }, { title: 'Vùng', dataIndex: 'regionCode' }, { title: 'Bậc', render: (_: unknown, row: LegalParameter) => row.bracketFrom == null || row.bracketFrom < 0 ? '' : `${row.bracketFrom.toLocaleString()} → ${row.bracketTo == null ? 'trở lên' : row.bracketTo.toLocaleString()}` }, { title: 'Giá trị', dataIndex: 'value' }, { title: 'Đơn vị', dataIndex: 'unit', render: (v: string) => v === 'PERCENT' ? '%' : v }, { title: 'Hiệu lực', render: (_: unknown, row: LegalParameter) => `${row.effectiveFrom} → ${row.effectiveTo ?? 'hiện tại'}` }, { title: 'Căn cứ', dataIndex: 'legalReference' }]} />
			<Typography.Title level={5} style={{ marginTop: 24 }}>Lịch sử các phiên bản</Typography.Title>
			<QueryError error={history.error} retry={() => history.refetch()} />
			<Table rowKey="id" size="small" loading={history.isLoading} dataSource={[...(history.data ?? [])].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))} pagination={{ pageSize: 10 }} columns={[{ title: 'Tham số', dataIndex: 'code', render: v => legalCodes.find(c => c.value === v)?.label ?? v }, { title: 'Vùng', dataIndex: 'regionCode' }, { title: 'Giá trị', dataIndex: 'value' }, { title: 'Đơn vị', dataIndex: 'unit', render: (v: string) => v === 'PERCENT' ? '%' : v }, { title: 'Hiệu lực', render: (_: unknown, row: LegalParameter) => <>{row.effectiveFrom} → {row.effectiveTo ?? 'hiện tại'} {!row.effectiveTo && <Tag color="green">Đang hiệu lực</Tag>}</> }, { title: 'Căn cứ', dataIndex: 'legalReference' }]} /></OperationCard> },
	]} />}
		<Modal title={editing ? `Sửa ${editing.code}` : ''} open={!!editing} onCancel={() => setEditing(undefined)} onOk={() => editForm.submit()} okText="Lưu" cancelText="Hủy" confirmLoading={busy} destroyOnHidden>
			<Form form={editForm} layout="vertical" onFinish={async (values: { name: string; active: boolean }) => { if (!editing || !tenantId) return; await run(() => catalogApi.updateItem(tenantId, editing.id, { ...editing, name: values.name, active: values.active }), 'Đã lưu danh mục'); setEditing(undefined); }}>
				<Form.Item name="name" label="Tên" rules={[{ required: true, whitespace: true }]}><Input /></Form.Item>
				<Form.Item name="active" label="Trạng thái"><Select options={[{ value: true, label: 'Hoạt động' }, { value: false, label: 'Tắt' }]} /></Form.Item>
				<Typography.Text type="secondary">Mã và loại không đổi được sau khi tạo.</Typography.Text>
			</Form>
		</Modal></>;
}
