import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Input, Modal, Popconfirm, Select, Space, Table, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { fraudApi, type FraudEvidence, type FraudKind, type FraudStatus, type FraudSuspect } from '../api/operationsApi';
import { OperationCard, useEmployeeLabel } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';

const KIND: Record<FraudKind, { label: string; color: string }> = {
	SHARED_DEVICE: { label: 'Thiết bị dùng chung', color: 'gold' },
	CO_PUNCH_PAIR: { label: 'Cặp chấm hộ', color: 'orange' },
	CO_PUNCH_CLUSTER: { label: 'Cụm chấm hộ', color: 'red' },
};
const STATUS: Record<FraudStatus, { label: string; color: string }> = {
	OPEN: { label: 'Chờ xử lý', color: 'gold' }, RESOLVED: { label: 'Đã xử lý', color: 'green' }, DISMISSED: { label: 'Bỏ qua', color: 'default' },
};
const time = (ms?: number) => (ms == null ? '—' : dayjs(ms).format('DD/MM/YYYY HH:mm:ss'));
/** Mã thiết bị do ứng dụng gửi, chỉ hiện đầu mã để nhận ra cùng một máy mà không phơi bày toàn bộ. */
const device = (id?: string) => (id ? `Thiết bị ${id.slice(0, 8)}` : '—');

/** Nghi vấn chấm hộ do job đồ thị sinh ra (ADMIN/HR). Chỉ là tín hiệu để hỏi lại, không phải kết luận gian lận. */
export function FraudSuspectTab({ tenantId, canDetect }: { tenantId: string; canDetect: boolean }) {
	const client = useQueryClient();
	const [status, setStatus] = useState<FraudStatus | 'ALL'>('OPEN');
	const [closing, setClosing] = useState<{ row: FraudSuspect; status: 'RESOLVED' | 'DISMISSED' }>();
	const [note, setNote] = useState('');
	const who = useEmployeeLabel(tenantId);
	const key = ['fraud-suspects', tenantId, status];
	const query = useQuery({ queryKey: key, queryFn: () => fraudApi.list(tenantId, status === 'ALL' ? undefined : status), enabled: !!tenantId, retry: false });
	const refresh = () => client.invalidateQueries({ queryKey: ['fraud-suspects', tenantId] });
	const close = useMutation({
		mutationFn: () => fraudApi.resolve(tenantId, closing!.row.id, closing!.status, note.trim() || undefined),
		onSuccess: () => { message.success('Đã cập nhật nghi vấn'); setClosing(undefined); setNote(''); void refresh(); },
		onError: e => message.error(getApiErrorMessage(e, 'Không cập nhật được nghi vấn')),
	});
	const detect = useMutation({
		mutationFn: () => fraudApi.detect(tenantId),
		onSuccess: r => { message.success(`Đã phân tích: ${r.sharedDevices} thiết bị dùng chung, ${r.pairs} cặp, ${r.clusters} cụm, ${r.newSuspects} nghi vấn mới`); void refresh(); },
		onError: e => message.error(getApiErrorMessage(e, 'Không chạy được phân tích. Dịch vụ đồ thị có thể đang tạm ngưng.')),
	});

	const explain = (r: FraudSuspect) => {
		const e: FraudEvidence = r.evidence;
		return <Space direction="vertical" size={4} style={{ width: '100%' }}>
			{e.rule && <Typography.Text type="secondary">{e.rule}</Typography.Text>}
			{r.kind === 'SHARED_DEVICE' && <Typography.Text>{device(e.device)}: {e.punches} lần chấm của {r.employeeIds.length} người, từ {time(e.firstTs)} đến {time(e.lastTs)}.</Typography.Text>}
			{r.kind === 'CO_PUNCH_PAIR' && <>
				<Typography.Text>{e.count} lần chấm cách nhau dưới 60 giây trên {(e.devices ?? []).map(device).join(', ')}, từ {time(e.firstTs)} đến {time(e.lastTs)}.</Typography.Text>
				{(e.samples ?? []).map((s, i) => <Typography.Text key={i}>• {device(s.device)}: {who(s.employeeA)} lúc {time(s.tsA)}, {who(s.employeeB)} lúc {time(s.tsB)} (lệch {s.gapSeconds} giây)</Typography.Text>)}
				{(e.count ?? 0) > (e.samples?.length ?? 0) && <Typography.Text type="secondary">Hiện {e.samples?.length} lần đầu tiên.</Typography.Text>}
			</>}
			{r.kind === 'CO_PUNCH_CLUSTER' && <>
				<Typography.Text>{e.members?.length} người nối với nhau qua {e.pairs?.length} cặp, tổng {e.coPunches} lần chấm gần nhau.</Typography.Text>
				{(e.pairs ?? []).map((p, i) => <Typography.Text key={i}>• {who(p.a)} ↔ {who(p.b)}: {p.count} lần ({p.devices.map(device).join(', ')})</Typography.Text>)}
			</>}
			{r.resolutionNote && <Typography.Text>Ghi chú xử lý: {r.resolutionNote}</Typography.Text>}
		</Space>;
	};

	return <OperationCard title="Nghi vấn chấm hộ">
		<Typography.Paragraph type="secondary">Hệ thống phân tích mã thiết bị gửi kèm khi chấm công, mỗi đêm lúc 03:00 trên 7 ngày gần nhất. Đây chỉ là tín hiệu để hỏi lại, không phải kết luận gian lận: người nhà dùng chung điện thoại hay đổi máy cũng bị báo. Log không kèm mã thiết bị (web cũ, máy chấm công, Excel) không được phân tích.</Typography.Paragraph>
		<Space style={{ marginBottom: 12 }} wrap>
			<Select value={status} onChange={setStatus} style={{ width: 160 }} options={[{ value: 'ALL', label: 'Tất cả' }, ...(Object.keys(STATUS) as FraudStatus[]).map(v => ({ value: v, label: STATUS[v].label }))]} />
			{canDetect && <Popconfirm title="Chạy phân tích ngay cho công ty này?" description="Chạy ngoài lịch đêm; có thể mất vài giây." okText="Chạy" cancelText="Hủy" onConfirm={() => detect.mutate()}>
				<Button loading={detect.isPending}>Chạy phân tích ngay</Button>
			</Popconfirm>}
		</Space>
		<QueryError error={query.error} retry={() => query.refetch()} />
		{query.data?.length === 0 && status === 'OPEN' && !query.isLoading && <Alert type="success" showIcon style={{ marginBottom: 12 }} title="Không có nghi vấn nào đang chờ xử lý" />}
		<Table<FraudSuspect> size="small" rowKey="id" loading={query.isLoading} dataSource={query.data ?? []} scroll={{ x: 900 }} locale={{ emptyText: 'Chưa có nghi vấn' }}
			expandable={{ expandedRowRender: explain }}
			columns={[
				{ title: 'Loại', dataIndex: 'kind', render: (v: FraudKind) => <Tag color={KIND[v].color}>{KIND[v].label}</Tag> },
				{ title: 'Nhân viên', render: (_, r) => r.employeeIds.map(id => <Tag key={id}>{who(id)}</Tag>) },
				{ title: 'Điểm rủi ro', dataIndex: 'riskScore', align: 'right', sorter: (a, b) => a.riskScore - b.riskScore, render: (v: number) => Math.round(v * 10) / 10 },
				{ title: 'Phát hiện lúc', dataIndex: 'detectedAt', render: (v: string) => dayjs(v).format('DD/MM/YYYY HH:mm') },
				{ title: 'Trạng thái', dataIndex: 'status', render: (v: FraudStatus) => <Tag color={STATUS[v].color}>{STATUS[v].label}</Tag> },
				{ title: '', render: (_, r) => r.status === 'OPEN' && <Space>
					<Button type="link" onClick={() => setClosing({ row: r, status: 'RESOLVED' })}>Đã xử lý</Button>
					<Button type="link" onClick={() => setClosing({ row: r, status: 'DISMISSED' })}>Bỏ qua</Button>
				</Space> },
			]} />
		<Modal open={!!closing} title={closing?.status === 'RESOLVED' ? 'Đánh dấu đã xử lý' : 'Bỏ qua nghi vấn'} okText="Xác nhận" cancelText="Hủy" confirmLoading={close.isPending}
			onOk={() => close.mutate()} onCancel={() => { setClosing(undefined); setNote(''); }}>
			<Typography.Paragraph type="secondary">Nghi vấn đã đóng không tự mở lại ở lần phân tích sau và không đổi lại được.</Typography.Paragraph>
			<Input.TextArea rows={3} maxLength={500} showCount value={note} onChange={e => setNote(e.target.value)} placeholder="Ghi chú (tùy chọn): đã hỏi nhân viên, kết quả..." />
		</Modal>
	</OperationCard>;
}
