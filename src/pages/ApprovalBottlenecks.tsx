import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Empty, Flex, Modal, Skeleton, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { graphApi } from '../api/graphApi';
import { iamDirectoryApi, type ApprovalRequest } from '../api/operationsApi';
import { OperationCard } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { documentTypeLabel } from '../constants/documentTypes';
import { useActorLabel } from '../hooks/useActorLabel';

const hoursWaiting = (r: ApprovalRequest) => Math.max(0, dayjs().diff(dayjs(r.createdAt), 'hour'));
const waitTag = (h: number) => <Tag color={h >= 72 ? 'red' : h >= 24 ? 'orange' : 'default'}>{h >= 48 ? `${Math.floor(h / 24)} ngày` : `${h} giờ`}</Tag>;

/** Trung tâm phê duyệt: đơn đang chờ theo người duyệt, thời gian chờ, và chuỗi người duyệt thật theo cây tổ chức. */
export function ApprovalBottlenecks({ tenantId, requests, canChain }: { tenantId: string; requests: ApprovalRequest[]; canChain: boolean }) {
	const pending = requests.filter(r => r.status === 'PENDING');
	const label = useActorLabel(tenantId, [...pending.map(r => r.currentApproverUserId ?? null), ...pending.map(r => r.requesterUserId)]);
	const [chainFor, setChainFor] = useState<ApprovalRequest>();
	const requesterIds = [...new Set(pending.map(r => r.requesterUserId))];
	const requesterEmployees = useQuery({ queryKey: ['bottleneck-requesters', requesterIds.join(',')], queryFn: () => iamDirectoryApi.employeesOfUsers(requesterIds), enabled: requesterIds.length > 0 && canChain });
	const chain = useQuery({
		queryKey: ['approver-chain', tenantId, chainFor?.id], retry: false, enabled: !!chainFor && !!requesterEmployees.data?.[chainFor.requesterUserId],
		queryFn: () => graphApi.approvers(tenantId, requesterEmployees.data![chainFor!.requesterUserId]),
	});

	// Gom theo người duyệt hiện tại để thấy ai đang giữ nhiều đơn và đơn cũ nhất chờ bao lâu.
	const byApprover = new Map<string, { id: string | null; count: number; oldest: number }>();
	pending.forEach(r => {
		const key = r.currentApproverUserId ?? 'unknown';
		const cur = byApprover.get(key) ?? { id: r.currentApproverUserId ?? null, count: 0, oldest: 0 };
		cur.count += 1; cur.oldest = Math.max(cur.oldest, hoursWaiting(r));
		byApprover.set(key, cur);
	});
	const rows = [...byApprover.values()].sort((a, b) => b.oldest - a.oldest);
	const hasApproverInfo = pending.some(r => r.currentApproverUserId);

	return <Flex vertical gap={16}>
		{!hasApproverInfo && pending.length > 0 && <Alert type="info" showIcon title="Máy chủ chưa trả người duyệt của từng đơn nên chưa gom được theo người duyệt." />}
		<OperationCard title="Người đang giữ đơn">
			{rows.length === 0 ? <Empty description="Không có đơn nào đang chờ" /> : <Table size="small" rowKey={r => r.id ?? 'unknown'} pagination={false} dataSource={rows} columns={[
				{ title: 'Người duyệt hiện tại', render: (_, r) => r.id ? label(r.id) : 'Chưa xác định' },
				{ title: 'Số đơn đang giữ', dataIndex: 'count', align: 'right' },
				{ title: 'Đơn cũ nhất đã chờ', render: (_, r) => waitTag(r.oldest) },
			]} />}
		</OperationCard>
		<OperationCard title="Đơn đang chờ, lâu nhất trước">
			<Table<ApprovalRequest> size="small" rowKey="id" pagination={{ pageSize: 10 }} dataSource={[...pending].sort((a, b) => a.createdAt.localeCompare(b.createdAt))} scroll={{ x: 760 }} locale={{ emptyText: 'Không có đơn nào đang chờ' }} columns={[
				{ title: 'Người gửi', render: (_, r) => label(r.requesterUserId) },
				{ title: 'Loại', render: (_, r) => documentTypeLabel(r.documentType) },
				{ title: 'Bước', dataIndex: 'currentStep', align: 'right' },
				{ title: 'Đang chờ', render: (_, r) => r.currentApproverUserId ? label(r.currentApproverUserId) : '—' },
				{ title: 'Đã chờ', render: (_, r) => waitTag(hoursWaiting(r)) },
				...(canChain ? [{ title: '', render: (_: unknown, r: ApprovalRequest) => <Button size="small" onClick={() => setChainFor(r)}>Chuỗi người duyệt</Button> }] : []),
			]} />
		</OperationCard>
		<Modal open={!!chainFor} onCancel={() => setChainFor(undefined)} footer={null} destroyOnHidden title={chainFor ? `Chuỗi người duyệt của ${label(chainFor.requesterUserId)}` : ''}>
			{chainFor && !requesterEmployees.isLoading && !requesterEmployees.data?.[chainFor.requesterUserId] && <Alert type="warning" showIcon title="Tài khoản người gửi chưa gắn nhân viên nên không tra được chuỗi theo cây tổ chức." />}
			{(chain.isLoading || requesterEmployees.isLoading) && <Skeleton active />}
			<QueryError error={chain.error} retry={() => chain.refetch()} />
			{chain.data && <>
				<Typography.Paragraph type="secondary">Theo cây tổ chức hôm nay, bắt đầu từ đơn vị {chain.data.orgUnitName}. Cấp có nhãn "Ủy quyền" là người đang duyệt thay (ví dụ do người duyệt chính nghỉ phép).</Typography.Paragraph>
				{chain.data.approvers.length === 0 ? <Alert type="warning" showIcon title="Không tìm thấy người duyệt nào trên cây tổ chức. Đơn có thể bị kẹt." /> :
					chain.data.approvers.map(a => <Flex key={a.level} justify="space-between" style={{ padding: '8px 0', borderBottom: '1px solid #f3f4f6' }}>
						<span><b>Cấp {a.level}</b> · {a.fullName} <Typography.Text type="secondary">({a.code})</Typography.Text><div style={{ fontSize: 12, color: '#6b7280' }}>{a.orgUnitName}</div></span>
						{a.delegated ? <Tag color="blue">Ủy quyền</Tag> : <Tag>Chính thức</Tag>}
					</Flex>)}
			</>}
		</Modal>
	</Flex>;
}
