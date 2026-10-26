import { ReloadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Col, DatePicker, Row, Select, Statistic, Table, Tabs, Tag, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { jobsApi, type JobInfo, type JobRun, type JobRunStatus } from '../api/jobsApi';
import { OperationCard, OperationHeader } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';
import { durationText, jobName, RUN_STATUS, scheduleText } from './jobLabels';

const time = (v?: string | null) => (v ? dayjs(v).format('DD/MM/YYYY HH:mm:ss') : '—');
const statusTag = (s: JobRunStatus) => <Tag color={RUN_STATUS[s].color}>{RUN_STATUS[s].label}</Tag>;

/** Job định kỳ của hệ thống: danh mục, lịch chạy, lần chạy gần nhất và lịch sử (chỉ xem). */
export function JobsPage() {
	const [tab, setTab] = useState('jobs');
	const [jobKey, setJobKey] = useState<string>();
	const [status, setStatus] = useState<JobRunStatus>();
	const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
	const [page, setPage] = useState({ page: 0, size: 20 });
	const jobs = useQuery({ queryKey: ['jobs'], queryFn: jobsApi.list, refetchInterval: 30_000 });
	const history = useQuery({
		queryKey: ['job-runs', jobKey, status, range?.[0]?.valueOf(), range?.[1]?.valueOf(), page],
		queryFn: () => jobsApi.runs({ jobKey, status, from: range?.[0]?.startOf('day').toISOString(), to: range?.[1]?.endOf('day').toISOString(), ...page }),
		enabled: tab === 'history', refetchInterval: 30_000,
	});
	const list = jobs.data?.jobs ?? [];
	const openHistory = (key: string) => { setJobKey(key); setPage({ page: 0, size: page.size }); setTab('history'); };
	const refresh = () => { void jobs.refetch(); if (tab === 'history') void history.refetch(); };

	const jobColumns = [
		{ title: 'Job', render: (_: unknown, r: JobInfo) => <><div style={{ fontWeight: 500 }}>{jobName(r.key)}</div><Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.key}</Typography.Text></> },
		{ title: 'Lịch chạy', render: (_: unknown, r: JobInfo) => scheduleText(r) },
		{ title: 'Lần chạy tới', dataIndex: 'nextRunAt', render: (v: string | null, r: JobInfo) => r.intervalMs ? 'Liên tục theo chu kỳ' : time(v) },
		{ title: 'Lần chạy gần nhất', render: (_: unknown, r: JobInfo) => r.lastRun
			? <>{statusTag(r.running ? 'RUNNING' : r.lastRun.status)}<div style={{ fontSize: 12 }}>{time(r.lastRun.startedAt)}</div></>
			: <Typography.Text type="secondary">Chưa chạy</Typography.Text> },
		{ title: 'Thời lượng', align: 'right' as const, render: (_: unknown, r: JobInfo) => durationText(r.lastRun?.durationMs) },
		{ title: 'Chạy / lỗi', align: 'right' as const, render: (_: unknown, r: JobInfo) => r.recordsEveryRun
			? <Tooltip title="24 giờ qua">{r.runs24h} / <span style={r.failures24h ? { color: COLORS.status.error } : undefined}>{r.failures24h}</span></Tooltip>
			: <Tooltip title="Từ lúc ứng dụng khởi động (job chạy dày chỉ lưu các lần lỗi)">{r.runsSinceStart} / <span style={r.failuresSinceStart ? { color: COLORS.status.error } : undefined}>{r.failuresSinceStart}</span></Tooltip> },
		{ title: '', render: (_: unknown, r: JobInfo) => <Button type="link" onClick={() => openHistory(r.key)}>Lịch sử</Button> },
	];
	const runColumns = [
		{ title: 'Job', dataIndex: 'jobKey', render: (v: string) => jobName(v) },
		{ title: 'Trạng thái', dataIndex: 'status', render: (v: JobRunStatus) => statusTag(v) },
		{ title: 'Bắt đầu', dataIndex: 'startedAt', render: time },
		{ title: 'Kết thúc', dataIndex: 'finishedAt', render: time },
		{ title: 'Thời lượng', dataIndex: 'durationMs', align: 'right' as const, render: durationText },
		{ title: 'Máy chạy', dataIndex: 'node', render: (v: string | null) => v ?? '—' },
	];
	const jobOptions = list.map(j => ({ value: j.key, label: jobName(j.key) }));

	return <>
		<OperationHeader eyebrow="HỆ THỐNG" title="Job định kỳ" description="Các tác vụ chạy nền của hệ thống: lịch chạy, lần chạy gần nhất và lịch sử."
			actions={<Button icon={<ReloadOutlined />} onClick={refresh} loading={jobs.isFetching}>Làm mới</Button>} />
		<QueryError error={jobs.error} retry={() => jobs.refetch()} />
		<Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
			<Col xs={24} md={8}><Card loading={jobs.isLoading}><Statistic title="Job đã đăng ký" value={jobs.data?.registered ?? '—'} /></Card></Col>
			<Col xs={12} md={8}><Card loading={jobs.isLoading}><Statistic title="Đang chạy" value={jobs.data?.runningNow ?? '—'} /></Card></Col>
			<Col xs={12} md={8}><Card loading={jobs.isLoading}><Statistic title="Lần chạy gần nhất bị lỗi" value={jobs.data?.failedLastRun ?? '—'} styles={{ content: jobs.data?.failedLastRun ? { color: COLORS.status.error } : undefined }} /></Card></Col>
		</Row>
		<Tabs activeKey={tab} onChange={setTab} items={[
			{ key: 'jobs', label: 'Danh sách job', children: <OperationCard>
				<Table size="small" rowKey="key" loading={jobs.isLoading} dataSource={list} columns={jobColumns} pagination={false} scroll={{ x: 900 }}
					expandable={{ rowExpandable: r => !!r.lastRun?.error, expandedRowRender: r => <Typography.Text type="danger">Lỗi gần nhất: {r.lastRun?.error}</Typography.Text> }} />
				<Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0 }}>
					Job chạy mỗi vài giây (gửi lại thông báo, webhook, nhắc sự kiện) chỉ lưu các lần lỗi vào lịch sử để không đầy dữ liệu; số lần chạy của chúng tính từ lúc ứng dụng khởi động. Lịch sử giữ 90 ngày.
				</Typography.Paragraph>
			</OperationCard> },
			{ key: 'history', label: 'Lịch sử chạy', children: <OperationCard>
				<div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
					<Select allowClear showSearch optionFilterProp="label" placeholder="Tất cả job" style={{ width: 280 }} value={jobKey} options={jobOptions} onChange={v => { setJobKey(v); setPage({ ...page, page: 0 }); }} />
					<Select allowClear placeholder="Mọi trạng thái" style={{ width: 160 }} value={status} onChange={v => { setStatus(v); setPage({ ...page, page: 0 }); }}
						options={(Object.keys(RUN_STATUS) as JobRunStatus[]).map(v => ({ value: v, label: RUN_STATUS[v].label }))} />
					<DatePicker.RangePicker format="DD/MM/YYYY" value={range} onChange={v => { setRange(v as [dayjs.Dayjs, dayjs.Dayjs] | null); setPage({ ...page, page: 0 }); }} />
				</div>
				<QueryError error={history.error} retry={() => history.refetch()} />
				<Table<JobRun> size="small" rowKey={r => r.id ?? `${r.jobKey}-${r.startedAt}`} loading={history.isLoading} dataSource={history.data?.items ?? []} columns={runColumns} scroll={{ x: 800 }}
					locale={{ emptyText: 'Chưa có lần chạy nào khớp bộ lọc' }}
					expandable={{ rowExpandable: r => !!r.error, expandedRowRender: r => <Typography.Text type="danger">{r.error}</Typography.Text> }}
					pagination={{ current: page.page + 1, pageSize: page.size, total: history.data?.total ?? 0, showSizeChanger: true, showTotal: t => `${t} lần chạy`,
						onChange: (p, size) => setPage({ page: p - 1, size }) }} />
			</OperationCard> },
		]} />
	</>;
}
