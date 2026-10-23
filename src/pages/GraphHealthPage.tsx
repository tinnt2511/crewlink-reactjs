import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, Col, Descriptions, Popconfirm, Row, Statistic, Table, Tag, message } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { graphAdminApi, type ReconcileReport } from '../api/rosterApi';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';

const LATENCY_LIMIT_SECONDS = 5;
const seconds = (v: number | null | undefined) => (v == null ? '—' : `${v.toFixed(1).replace('.', ',')} s`);

export function GraphHealthPage() {
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [report, setReport] = useState<{ at: string; data: ReconcileReport }>();
	const latency = useQuery({ queryKey: ['graph-sync-latency'], queryFn: () => graphAdminApi.syncLatency(60), refetchInterval: 60_000 });
	const reconcile = useMutation({
		mutationFn: () => graphAdminApi.reconcile(tenantId!),
		onSuccess: data => { setReport({ at: dayjs().format('HH:mm DD/MM/YYYY'), data }); message.success('Đã chạy đối soát'); },
		onError: e => message.error(getApiErrorMessage(e, 'Không chạy được đối soát. Dịch vụ đồ thị có thể đang tạm ngưng.')),
	});
	const p95 = latency.data?.p95Seconds;
	const slow = p95 != null && p95 > LATENCY_LIMIT_SECONDS;
	return <>
		<OperationHeader eyebrow="HỆ THỐNG" title="Sức khỏe đồ thị" description="Đồ thị Neo4j có theo kịp dữ liệu gốc không; chạy đối soát cho một công ty." />
		<QueryError error={latency.error} retry={() => latency.refetch()} />
		{slow && <Alert type="warning" showIcon style={{ marginBottom: 16 }} title={`Độ trễ p95 ${seconds(p95)} vượt ngưỡng ${LATENCY_LIMIT_SECONDS} s`} description="Các trang dùng đồ thị (gợi ý thay ca, người duyệt, truy vết lương) có thể hiển thị dữ liệu cũ vài giây." />}
		<Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
			<Col xs={12} md={6}><Card loading={latency.isLoading}><Statistic title="Độ trễ p50" value={seconds(latency.data?.p50Seconds)} /></Card></Col>
			<Col xs={12} md={6}><Card loading={latency.isLoading}><Statistic title="Độ trễ p95" value={seconds(p95)} styles={{ content: slow ? { color: '#b45309' } : undefined }} /></Card></Col>
			<Col xs={12} md={6}><Card loading={latency.isLoading}><Statistic title="Sự kiện chưa xử lý" value={latency.data?.incomplete ?? '—'} /></Card></Col>
			<Col xs={12} md={6}><Card loading={latency.isLoading}><Statistic title="Đã đồng bộ" value={latency.data?.completed ?? '—'} suffix={latency.data ? ` / ${latency.data.windowMinutes} phút` : undefined} /></Card></Col>
		</Row>
		<OperationCard title="Đối soát với dữ liệu gốc">
			<div style={{ maxWidth: 420, marginBottom: 12 }}><TenantPicker value={tenantId} onChange={setTenantId} options={options.tenantOptions} error={options.error} /></div>
			<Popconfirm title="Chạy đối soát cho công ty này?" description="Đồ thị sẽ được dựng lại cho phần lệch so với dữ liệu gốc. Có thể mất vài giây." okText="Chạy đối soát" cancelText="Hủy" onConfirm={() => reconcile.mutate()} disabled={!tenantId}>
				<Button type="primary" loading={reconcile.isPending} disabled={!tenantId}>Chạy đối soát công ty này</Button>
			</Popconfirm>
			<Alert type="info" showIcon style={{ marginTop: 16 }} title="Hệ thống tự đối soát mỗi đêm lúc 02:15. Trang này chỉ hiện kết quả của lần bạn vừa chạy; backend chưa lưu lịch sử các lần đối soát." />
			{report && <Card size="small" style={{ marginTop: 16 }} title={`Kết quả lần chạy lúc ${report.at}`}
				extra={report.data.driftBefore === 0 ? <Tag color="green">Không lệch</Tag> : <Tag color="gold">Đã sửa {report.data.driftBefore} chỗ lệch</Tag>}>
				<Descriptions size="small" column={2} items={[
					{ label: 'Lệch trước khi sửa', children: report.data.driftBefore },
					{ label: 'Kỳ lương dựng lại truy vết', children: report.data.rebuiltRuns },
					{ label: 'Nút (gốc → đồ thị trước → sau)', children: `${report.data.postgresNodes} → ${report.data.neo4jNodesBefore} → ${report.data.neo4jNodesAfter}` },
					{ label: 'Cạnh (gốc → đồ thị trước → sau)', children: `${report.data.postgresEdges} → ${report.data.neo4jEdgesBefore} → ${report.data.neo4jEdgesAfter}` },
				]} />
				{report.data.tenants && report.data.tenants.length > 0 && <Table size="small" style={{ marginTop: 12 }} rowKey={(r) => r.tenantId ?? 'x'} pagination={false} dataSource={report.data.tenants}
					columns={[{ title: 'Công ty', render: (_, r) => options.tenantOptions.find(t => t.value === r.tenantId)?.label ?? 'Công ty khác' }, { title: 'Lệch trước', dataIndex: 'driftBefore', align: 'right' }]} />}
			</Card>}
		</OperationCard>
	</>;
}
