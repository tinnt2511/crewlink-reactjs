import { useQuery } from '@tanstack/react-query';
import { Button, DatePicker, Flex, Form, Select, Table, Tag } from 'antd';
import { useState } from 'react';
import { auditApi } from '../api/operationsApi';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { useCompanyState } from '../hooks/useCompany';
import { useActorLabel } from '../hooks/useActorLabel';
import { auditActionLabel, toOptions } from '../constants/labels';
import { documentTypeLabel } from '../constants/documentTypes';

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' });

export function AuditSearchPage({ embedded = false }: { embedded?: boolean }) {
	const options = useOperationOptions(); const [tenantId, setTenantId] = useCompanyState(); const [params, setParams] = useState<Record<string, string | number>>({ size: 50 });
	const query = useQuery({ queryKey: ['audit-search', tenantId, params], queryFn: () => auditApi.search(tenantId!, params), enabled: !!tenantId && Object.keys(params).length > 1 });
	const actorLabel = useActorLabel(tenantId, (query.data?.items ?? []).map(a => a.actorUserId));
	return <>{!embedded && <OperationHeader eyebrow="KIỂM SOÁT" title="Tra cứu nhật ký" description="Lọc nhật ký thay đổi theo loại, thao tác và khoảng thời gian." />}<div style={{ marginBottom: 20 }}><TenantPicker value={tenantId} onChange={setTenantId} options={options.tenantOptions} error={options.error} /></div><OperationCard title="Bộ lọc"><Form layout="vertical" onFinish={v => setParams({ type: v.type, action: v.action, from: v.range?.[0]?.toISOString(), to: v.range?.[1]?.toISOString(), page: 0, size: 50 })}><Flex gap={12} wrap align="end"><Form.Item name="type" label="Loại"><Select allowClear style={{ width: 200 }} options={['EMPLOYEE', 'SALARY_RECORD', 'CONTRACT', 'LEAVE_REQUEST'].map(value => ({ value, label: documentTypeLabel(value) }))} /></Form.Item><Form.Item name="action" label="Thao tác"><Select allowClear style={{ width: 150 }} options={toOptions(['CREATED', 'UPDATED', 'DELETED'], auditActionLabel)} /></Form.Item><Form.Item name="range" label="Thời gian"><DatePicker.RangePicker showTime /></Form.Item><Form.Item><Button type="primary" htmlType="submit" disabled={!tenantId}>Tìm kiếm</Button></Form.Item></Flex></Form><Table rowKey="id" loading={query.isLoading} dataSource={query.data?.items ?? []} pagination={{ pageSize: 50, total: query.data?.total }} columns={[{ title: 'Thời gian', dataIndex: 'occurredAt', render: value => dateTimeFormatter.format(new Date(value)) }, { title: 'Loại', dataIndex: 'aggregateType' }, { title: 'Thao tác', dataIndex: 'action', render: value => <Tag>{auditActionLabel(value)}</Tag> }, { title: 'Người thực hiện', dataIndex: 'actorUserId', render: (id: string | null) => actorLabel(id) }]} /></OperationCard></>;
}
