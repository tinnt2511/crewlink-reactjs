import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Flex, Form, Input, Select, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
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
	const [filter, setFilter] = useState<{ type: string; id: string; action?: string; from?: string; to?: string }>();
	const audit = useQuery({ queryKey: ['audit', tenantId, filter], queryFn: () => auditApi.history(tenantId!, filter!.type, filter!.id), enabled: !!tenantId && !!filter });
	const actorLabel = useActorLabel(tenantId, (audit.data ?? []).map(a => a.actorUserId));
	return <>{!embedded && <OperationHeader eyebrow="KIỂM SOÁT" title="Nhật ký thay đổi" description="Tra cứu lịch sử theo loại và mã hồ sơ. Mỗi bản ghi cho biết thao tác, thời điểm và người thực hiện." />}<TenantPicker value={tenantId} onChange={id => { setTenantId(id); setFilter(undefined); }} options={options.tenantOptions} error={options.error} /><OperationCard title="Tra cứu hồ sơ"><Form layout="vertical" onFinish={setFilter}><Flex gap={12} wrap align="end"><Form.Item name="type" label="Loại hồ sơ" rules={[{ required: true }]} style={{ width: 240, marginBottom: 0 }}><Select style={{ width: '100%' }} showSearch optionFilterProp="label" options={AUDIT_DOCUMENT_TYPES} /></Form.Item><Form.Item name="id" label="Mã hồ sơ" rules={[{ required: true, message: 'Vui lòng nhập mã hồ sơ' }]} style={{ flex: 1, minWidth: 280, marginBottom: 0 }}><Input placeholder="Dán mã hồ sơ hoặc UUID" /></Form.Item><Form.Item style={{ marginBottom: 0 }}><Button type="primary" htmlType="submit" disabled={!tenantId}>Tra cứu</Button></Form.Item></Flex><Typography.Text type="secondary" style={{ display: 'block', fontSize: 12.5, margin: '8px 0 16px' }}>Mã này là UUID kỹ thuật. Nếu không có, hãy dùng màn hình Tìm kiếm audit để lọc theo thao tác và thời gian.</Typography.Text></Form><QueryError error={audit.error} retry={() => audit.refetch()} />{!filter ? <Alert type="info" title="Nhập loại và mã hồ sơ để xem nhật ký." /> : <Table rowKey="id" dataSource={audit.data ?? []} loading={audit.isLoading} scroll={{ x: 760 }} columns={[{ title: 'Thời gian', dataIndex: 'occurredAt' }, { title: 'Thao tác', dataIndex: 'action', render: v => <Tag>{auditActionLabel(v)}</Tag> }, { title: 'Trường thay đổi', dataIndex: 'changedFields' }, { title: 'Người thực hiện', dataIndex: 'actorUserId', render: (id: string | null) => actorLabel(id) }]} />}</OperationCard></>;
}
