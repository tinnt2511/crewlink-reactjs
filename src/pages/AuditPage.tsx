import { useQuery } from '@tanstack/react-query';
import { Alert, Flex, Form, Select, Table, Tag, Typography } from 'antd';
import { auditApi } from '../api/operationsApi';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { QueryError } from '../components/QueryError';
import { AUDIT_DOCUMENT_TYPES } from '../constants/documentTypes';
import { useCompanyState } from '../hooks/useCompany';
import { useActorLabel } from '../hooks/useActorLabel';
import { auditActionLabel } from '../constants/labels';

export function AuditPage({ embedded = false }: { embedded?: boolean }) {
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [form] = Form.useForm<{ type?: string; id?: string }>();
	const type = Form.useWatch('type', form);
	const recordId = Form.useWatch('id', form);
	const records = useQuery({ queryKey: ['audit-records', tenantId, type], queryFn: () => auditApi.records(tenantId!, type!), enabled: !!tenantId && !!type });
	const recordOptions = (records.data ?? []).map(r => ({
		value: r.aggregateId,
		label: `${r.label ? `${r.label} — ` : ''}${new Date(r.lastOccurredAt).toLocaleString('vi-VN')} · ${auditActionLabel(r.lastAction)} · ${r.changeCount} thay đổi`,
	}));
	const filter = tenantId && type && recordId ? { type, id: recordId } : undefined;
	const audit = useQuery({ queryKey: ['audit', tenantId, filter], queryFn: () => auditApi.history(tenantId!, filter!.type, filter!.id), enabled: !!filter });
	const actorLabel = useActorLabel(tenantId, (audit.data ?? []).map(a => a.actorUserId));
	return <>{!embedded && <OperationHeader eyebrow="KIỂM SOÁT" title="Nhật ký thay đổi" description="Tra cứu lịch sử theo loại và mã hồ sơ. Mỗi bản ghi cho biết thao tác, thời điểm và người thực hiện." />}<TenantPicker value={tenantId} onChange={id => { setTenantId(id); form.resetFields(); }} options={options.tenantOptions} error={options.error} /><OperationCard title="Tra cứu hồ sơ"><Form form={form} layout="vertical"><Flex gap={12} wrap align="end"><Form.Item name="type" label="Loại hồ sơ" style={{ width: 240, marginBottom: 0 }}><Select style={{ width: '100%' }} showSearch optionFilterProp="label" options={AUDIT_DOCUMENT_TYPES} placeholder="Chọn loại hồ sơ" onChange={() => form.setFieldValue('id', undefined)} /></Form.Item><Form.Item name="id" label="Hồ sơ" style={{ flex: 1, minWidth: 280, marginBottom: 0 }}><Select showSearch optionFilterProp="label" options={recordOptions} loading={records.isLoading} disabled={!tenantId || !type} placeholder={type ? 'Chọn hồ sơ cần xem nhật ký' : 'Chọn loại hồ sơ trước'} notFoundContent="Chưa có hồ sơ nào ghi nhận thay đổi" /></Form.Item></Flex><Typography.Text type="secondary" style={{ display: 'block', fontSize: 12.5, margin: '8px 0 16px' }}>Danh sách gồm các hồ sơ đã có lịch sử thay đổi, sắp xếp theo lần thay đổi gần nhất.</Typography.Text></Form><QueryError error={records.error} retry={() => records.refetch()} /><QueryError error={audit.error} retry={() => audit.refetch()} />{!filter ? <Alert type="info" title="Chọn loại hồ sơ và hồ sơ để xem nhật ký." /> : <Table rowKey="id" dataSource={audit.data ?? []} loading={audit.isLoading} scroll={{ x: 760 }} columns={[{ title: 'Thời gian', dataIndex: 'occurredAt' }, { title: 'Thao tác', dataIndex: 'action', render: v => <Tag>{auditActionLabel(v)}</Tag> }, { title: 'Trường thay đổi', dataIndex: 'changedFields' }, { title: 'Người thực hiện', dataIndex: 'actorUserId', render: (id: string | null) => actorLabel(id) }]} />}</OperationCard></>;
}
