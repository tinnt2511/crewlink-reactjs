import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Checkbox, DatePicker, Empty, Flex, Form, Input, Menu, Modal, Popconfirm, Select, Space, Table, Tag, Typography, Upload } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { documentApi, type CompanyDocument, type DocumentStatus } from '../api/documentApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { PERMISSIONS } from '../constants/permissions';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';

const STATUS: Record<DocumentStatus, { label: string; color: string }> = {
	DRAFT: { label: 'Bản nháp', color: 'default' }, ACTIVE: { label: 'Đang hiệu lực', color: 'green' }, EXPIRED: { label: 'Hết hiệu lực', color: 'red' },
	SUPERSEDED: { label: 'Đã bị thay thế', color: 'orange' }, ARCHIVED: { label: 'Lưu trữ', color: 'blue' },
};
const fmt = (d?: string | null) => (d ? dayjs(d).format('DD/MM/YYYY') : '—');

export function CompanyDocumentsPage() {
	const { hasPermission } = useAuth();
	const { message } = App.useApp();
	const client = useQueryClient();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [groupId, setGroupId] = useState<string>();
	const [status, setStatus] = useState<string>();
	const [expiringOnly, setExpiringOnly] = useState(false);
	const [createOpen, setCreateOpen] = useState(false);
	const [editing, setEditing] = useState<CompanyDocument>();
	const [superseding, setSuperseding] = useState<CompanyDocument>();
	const [busy, setBusy] = useState(false);
	const [createForm] = Form.useForm(); const [supersedeForm] = Form.useForm();
	const canManage = hasPermission(PERMISSIONS.DOCUMENT_MANAGE);
	const groups = useQuery({ queryKey: ['doc-groups', tenantId], queryFn: () => documentApi.groups(tenantId!), enabled: !!tenantId, retry: false });
	const docs = useQuery({
		queryKey: ['doc-list', tenantId, groupId, status, expiringOnly],
		queryFn: () => documentApi.list(tenantId!, { groupId, status, expiringWithinDays: expiringOnly ? 30 : undefined }),
		enabled: !!tenantId, retry: false,
	});
	const groupName = (id: string) => groups.data?.find(g => g.id === id)?.name ?? 'Nhóm khác';
	async function run(task: () => Promise<unknown>, ok: string, done?: () => void) {
		setBusy(true);
		try { await task(); message.success(ok); await client.invalidateQueries({ queryKey: ['doc-list'] }); await client.invalidateQueries({ queryKey: ['doc-groups'] }); done?.(); }
		catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}
	async function open(d: CompanyDocument) {
		if (!d.latestFile) return;
		try { window.open((await documentApi.downloadUrl(tenantId!, d.id, d.latestFile.fileId)).url, '_blank', 'noopener,noreferrer'); }
		catch (e) { message.error(getApiErrorMessage(e)); }
	}
	const noGroups = !groups.isLoading && !groups.error && (groups.data?.length ?? 0) === 0;
	return <>
		<OperationHeader eyebrow="HỒ SƠ" title="Hồ sơ công ty" description="Hồ sơ pháp lý, ủy quyền, hợp đồng, biểu mẫu của công ty: có phiên bản tệp, ngày hiệu lực và nhắc hạn." />
		<TenantPicker value={tenantId} onChange={v => { setTenantId(v); setGroupId(undefined); }} options={options.tenantOptions} error={options.error} />
		<QueryError error={groups.error} retry={() => groups.refetch()} />
		{noGroups && <Alert type="info" showIcon style={{ marginBottom: 16 }} title="Công ty chưa có nhóm hồ sơ"
			description="Tạo bộ 12 nhóm mặc định (pháp lý, thành viên, hội đồng, nhân sự, ủy quyền, hợp đồng, tài chính, biểu mẫu...). Sau đó có thể thêm nhóm riêng."
			action={canManage ? <Button type="primary" loading={busy} onClick={() => run(() => documentApi.seedGroups(tenantId!), 'Đã tạo bộ nhóm mặc định')}>Tạo bộ nhóm mặc định</Button> : undefined} />}
		<Flex gap={16} align="flex-start" wrap>
			<div style={{ width: 260, flex: '0 0 260px' }}>
				<OperationCard title="Nhóm hồ sơ">
					<Menu mode="inline" style={{ border: 0 }} selectedKeys={[groupId ?? 'all']} onClick={e => setGroupId(e.key === 'all' ? undefined : e.key)}
						items={[{ key: 'all', label: 'Tất cả' }, ...(groups.data ?? []).map(g => ({ key: g.id, label: g.name }))]} />
				</OperationCard>
			</div>
			<div style={{ flex: 1, minWidth: 320 }}>
				<OperationCard title="Tài liệu">
					<Space wrap style={{ marginBottom: 12 }}>
						{canManage && <Button type="primary" disabled={!groups.data?.length} onClick={() => { setEditing(undefined); createForm.resetFields(); createForm.setFieldsValue({ groupId }); setCreateOpen(true); }}>+ Thêm tài liệu</Button>}
						<Select allowClear placeholder="Trạng thái" style={{ width: 170 }} value={status} onChange={setStatus} options={Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))} />
						<Checkbox checked={expiringOnly} onChange={e => setExpiringOnly(e.target.checked)}>Sắp hết hạn (30 ngày)</Checkbox>
					</Space>
					<QueryError error={docs.error} retry={() => docs.refetch()} />
					<Table rowKey="id" size="small" loading={docs.isLoading} dataSource={docs.data ?? []} scroll={{ x: 760 }} locale={{ emptyText: <Empty description="Chưa có tài liệu" /> }}
						columns={[
							{ title: 'Tài liệu', render: (_, d) => <div><b>{d.title}</b>{d.confidential && <Tag color="red" style={{ marginLeft: 6 }}>Mật</Tag>}<div style={{ fontSize: 12, color: '#6b7280' }}>{groupName(d.groupId)}{d.docType ? ` · ${d.docType}` : ''}</div></div> },
							{ title: 'Hiệu lực', render: (_, d) => `${fmt(d.effectiveFrom)} → ${d.effectiveTo ? fmt(d.effectiveTo) : 'không thời hạn'}` },
							{ title: 'Trạng thái', dataIndex: 'status', render: (v: DocumentStatus) => <Tag color={STATUS[v].color}>{STATUS[v].label}</Tag> },
							{ title: 'Tệp', render: (_, d) => d.latestFile ? <Button type="link" style={{ padding: 0 }} onClick={() => open(d)}>{`v${d.latestFile.versionNo} · ${d.latestFile.filename}`}</Button> : <span style={{ color: '#6b7280' }}>Chưa có tệp</span> },
							...(canManage ? [{ title: '', render: (_: unknown, d: CompanyDocument) => <Space size={4} wrap>
								{d.status !== 'ARCHIVED' && d.status !== 'SUPERSEDED' && <Upload showUploadList={false} beforeUpload={file => { void run(() => documentApi.upload(tenantId!, d.id, file), 'Đã tải tệp lên'); return false; }}><Button size="small">Tải tệp</Button></Upload>}
								{d.status === 'DRAFT' && <Popconfirm title="Kích hoạt tài liệu?" description={d.supersedesId ? 'Tài liệu cũ sẽ chuyển sang "Đã bị thay thế".' : undefined} okText="Kích hoạt" cancelText="Hủy" onConfirm={() => run(() => documentApi.activate(tenantId!, d.id), 'Đã kích hoạt')}><Button size="small" type="primary">Kích hoạt</Button></Popconfirm>}
								{(d.status === 'DRAFT' || d.status === 'ACTIVE') && <Button size="small" onClick={() => { setEditing(d); createForm.setFieldsValue({ groupId: d.groupId, title: d.title, docType: d.docType ?? undefined, confidential: d.confidential, range: d.effectiveFrom ? [dayjs(d.effectiveFrom), d.effectiveTo ? dayjs(d.effectiveTo) : null] : undefined }); setCreateOpen(true); }}>Sửa</Button>}
								{d.status === 'ACTIVE' && <Button size="small" onClick={() => { supersedeForm.resetFields(); supersedeForm.setFieldsValue({ title: d.title }); setSuperseding(d); }}>Thay bản mới</Button>}
							</Space> }] : []),
						]} />
				</OperationCard>
			</div>
		</Flex>
		<Modal title={editing ? 'Sửa tài liệu' : 'Thêm tài liệu'} open={createOpen} onCancel={() => setCreateOpen(false)} onOk={() => createForm.submit()} confirmLoading={busy} okText={editing ? 'Lưu' : 'Tạo bản nháp'} cancelText="Hủy" destroyOnHidden>
			<Form form={createForm} layout="vertical" onFinish={v => { const body = { groupId: v.groupId, title: v.title, docType: v.docType || undefined, effectiveFrom: v.range?.[0]?.format('YYYY-MM-DD'), effectiveTo: v.range?.[1]?.format('YYYY-MM-DD'), confidential: !!v.confidential }; return run(() => editing ? documentApi.update(tenantId!, editing.id, body) : documentApi.create(tenantId!, body), editing ? 'Đã lưu tài liệu' : 'Đã tạo bản nháp; tải tệp lên rồi kích hoạt', () => setCreateOpen(false)); }}>
				<Form.Item name="groupId" label="Nhóm" rules={[{ required: true }]}><Select options={(groups.data ?? []).map(g => ({ value: g.id, label: g.name }))} /></Form.Item>
				<Form.Item name="title" label="Tên tài liệu" rules={[{ required: true }]}><Input maxLength={255} /></Form.Item>
				<Form.Item name="docType" label="Loại (tùy chọn)"><Input maxLength={100} placeholder="Ví dụ: Giấy phép, Điều lệ, Giấy ủy quyền" /></Form.Item>
				<Form.Item name="range" label="Hiệu lực (bỏ trống ngày kết thúc nếu không thời hạn)"><DatePicker.RangePicker format="DD/MM/YYYY" allowEmpty={[false, true]} /></Form.Item>
				<Form.Item name="confidential" valuePropName="checked"><Checkbox>Tài liệu mật (chỉ người quản lý hồ sơ thấy)</Checkbox></Form.Item>
				<Typography.Text type="secondary">Tệp được lưu riêng tư, chỉ mở được qua liên kết có chữ ký sống 5 phút; mỗi lần mở đều được ghi nhật ký.</Typography.Text>
			</Form>
		</Modal>
		<Modal title={`Thay bản mới: ${superseding?.title ?? ''}`} open={!!superseding} onCancel={() => setSuperseding(undefined)} onOk={() => supersedeForm.submit()} confirmLoading={busy} okText="Tạo bản nháp thay thế" cancelText="Hủy" destroyOnHidden>
			<Form form={supersedeForm} layout="vertical" onFinish={v => run(() => documentApi.supersede(tenantId!, superseding!.id, { title: v.title, effectiveFrom: v.range[0].format('YYYY-MM-DD'), effectiveTo: v.range[1]?.format('YYYY-MM-DD') }), 'Đã tạo bản nháp thay thế; tải tệp lên rồi kích hoạt', () => setSuperseding(undefined))}>
				<Form.Item name="title" label="Tên bản mới" rules={[{ required: true }]}><Input maxLength={255} /></Form.Item>
				<Form.Item name="range" label="Hiệu lực bản mới" rules={[{ required: true, message: 'Cần ngày bắt đầu' }]}><DatePicker.RangePicker format="DD/MM/YYYY" allowEmpty={[false, true]} /></Form.Item>
				<Typography.Text type="secondary">Tài liệu cũ chỉ chuyển sang "Đã bị thay thế" khi bản mới được kích hoạt.</Typography.Text>
			</Form>
		</Modal>
	</>;
}
