import { useCompanyState } from '../hooks/useCompany';
import { useQuery } from '@tanstack/react-query';
import { Alert, App, Button, DatePicker, Descriptions, Flex, Segmented, Select, Statistic, Table, Tabs, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { employeeReportApi, payrollApi, saveBlob } from '../api/operationsApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { PERMISSIONS } from '../constants/permissions';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { useOperationOptions } from '../hooks/useOperationOptions';
import type { BhxhRow, PayrollCostRow, WorkforceCountRow, WorkforceMonthRow } from '../types/api';

const numberFormatter = new Intl.NumberFormat(undefined);
const money = (value: number | null | undefined) => value == null ? '—' : numberFormatter.format(Number(value));
const period = (r: { month: number; year: number }) => `${String(r.month).padStart(2, '0')}/${r.year}`;

function WorkforceTab({ tenantId }: { tenantId: string }) {
	const { message } = App.useApp();
	const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf('year'), dayjs()]);
	const from = range[0].format('YYYY-MM-DD'), to = range[1].format('YYYY-MM-DD');
	const report = useQuery({ queryKey: ['report-workforce', tenantId, from, to], queryFn: () => employeeReportApi.workforce(tenantId, from, to) });
	const download = async () => {
		try { saveBlob(await employeeReportApi.exportWorkforce(tenantId, from, to), `bao-cao-nhan-su-${from}-${to}.xlsx`); }
		catch (e) { message.error(getApiErrorMessage(e)); }
	};
	const [dimension, setDimension] = useState<'byOrgUnit' | 'byJobLevel' | 'bySeniority'>('byOrgUnit');
	const DIMENSIONS = { byOrgUnit: 'Theo đơn vị', byJobLevel: 'Theo cấp bậc', bySeniority: 'Theo thâm niên' } as const;
	const r = report.data;
	return <Flex vertical gap={16}>
		<Flex gap={12} wrap align="center">
			<DatePicker.RangePicker value={range} allowClear={false} onChange={v => v?.[0] && v[1] && setRange([v[0], v[1]])} format="DD/MM/YYYY" />
			<Button onClick={download} disabled={!r}>Xuất Excel</Button>
		</Flex>
		{report.error ? <QueryError error={report.error} /> : r && <>
			<Flex gap={32} wrap>
				<Statistic title="Quân số đầu kỳ" value={r.headcountStart} /><Statistic title="Tuyển mới" value={r.hires} />
				<Statistic title="Nghỉ việc" value={r.terminations} /><Statistic title="Quân số cuối kỳ" value={r.headcountEnd} />
				<Statistic title="Tỷ lệ nghỉ việc" value={r.turnoverPercent} suffix="%" precision={2} />
			</Flex>
			<OperationCard title="Biến động theo tháng">
				{r.months.length > 1 && <HeadcountChart months={r.months} />}
				<Table<WorkforceMonthRow> rowKey="month" size="small" pagination={false} dataSource={r.months} columns={[
					{ title: 'Tháng', dataIndex: 'month' }, { title: 'Tuyển mới', dataIndex: 'hires', align: 'right' },
					{ title: 'Nghỉ việc', dataIndex: 'terminations', align: 'right' }, { title: 'Quân số cuối tháng', dataIndex: 'headcountEnd', align: 'right' }]} />
			</OperationCard>
			<OperationCard title="Quân số theo chiều"><Segmented style={{ marginBottom: 12 }} value={dimension} onChange={v => setDimension(v as typeof dimension)} options={Object.entries(DIMENSIONS).map(([value, label]) => ({ value, label }))} /><Table<WorkforceCountRow> rowKey="key" size="small" pagination={false} dataSource={r[dimension]} columns={[{ title: DIMENSIONS[dimension], dataIndex: 'label' }, { title: 'Quân số', dataIndex: 'headcount', align: 'right' }]} /></OperationCard>
		</>}
	</Flex>;
}

/** Hai báo cáo lương cùng chọn một kỳ lương; kỳ nháp xem được nhưng có nhãn để không nhầm với số đã khóa. */
function RunPicker({ tenantId, value, onChange }: { tenantId: string; value?: string; onChange: (id: string) => void }) {
	const runs = useQuery({ queryKey: ['payroll-runs', tenantId], queryFn: () => payrollApi.runs(tenantId) });
	return <Select style={{ minWidth: 260 }} placeholder="Chọn kỳ lương" value={value} onChange={onChange} loading={runs.isLoading}
		options={(runs.data ?? []).map(r => ({ value: r.id, label: `${period(r)} · ${r.status === 'LOCKED' ? 'Đã khóa' : 'Nháp'}` }))} />;
}

function CostTab({ tenantId }: { tenantId: string }) {
	const { message } = App.useApp(); const [runId, setRunId] = useState<string>();
	const report = useQuery({ queryKey: ['report-cost', tenantId, runId], queryFn: () => payrollApi.costReport(tenantId, runId!), enabled: !!runId });
	const columns = (title: string) => [
		{ title, dataIndex: 'label' }, { title: 'Số NV', dataIndex: 'employees', align: 'right' as const },
		{ title: 'Thu nhập', align: 'right' as const, render: (_: unknown, r: PayrollCostRow) => money(r.gross) },
		{ title: 'Khấu trừ', align: 'right' as const, render: (_: unknown, r: PayrollCostRow) => money(r.deductions) },
		{ title: 'Thực lĩnh', align: 'right' as const, render: (_: unknown, r: PayrollCostRow) => money(r.net) },
		{ title: 'BHXH doanh nghiệp', align: 'right' as const, render: (_: unknown, r: PayrollCostRow) => money(r.employerInsurance) },
		{ title: 'Tổng chi phí', align: 'right' as const, render: (_: unknown, r: PayrollCostRow) => <strong>{money(r.totalCost)}</strong> },
	];
	const r = report.data;
	const download = async () => {
		try { saveBlob(await payrollApi.download(tenantId, runId!, '/reports/cost/export'), `chi-phi-luong-${r ? period(r) : ''}.xlsx`.replace('/', '-')); }
		catch (e) { message.error(getApiErrorMessage(e)); }
	};
	return <Flex vertical gap={16}>
		<Flex gap={12} wrap align="center"><RunPicker tenantId={tenantId} value={runId} onChange={setRunId} /><Button onClick={download} disabled={!r}>Xuất Excel</Button></Flex>
		{report.error ? <QueryError error={report.error} /> : r && <>
			{r.runStatus === 'DRAFT' && <Alert type="warning" showIcon title="Kỳ lương còn ở trạng thái nháp: số liệu có thể đổi khi tính lại." />}
			{r.skippedErrors > 0 && <Alert type="warning" showIcon title={`${r.skippedErrors} phiếu lương lỗi không được tính vào báo cáo.`} />}
			<Descriptions size="small" column={3} bordered items={[
				{ key: 'n', label: 'Nhân viên', children: r.total.employees }, { key: 'g', label: 'Tổng thu nhập', children: money(r.total.gross) },
				{ key: 'c', label: 'Tổng chi phí doanh nghiệp', children: <strong>{money(r.total.totalCost)}</strong> }]} />
			<OperationCard title="Theo đơn vị"><Table<PayrollCostRow> rowKey="key" size="small" pagination={false} dataSource={r.byOrgUnit} columns={columns('Đơn vị')} /></OperationCard>
			<OperationCard title="Theo công trình"><Table<PayrollCostRow> rowKey="key" size="small" pagination={false} dataSource={r.byWorkSite} columns={columns('Công trình')} /></OperationCard>
		</>}
	</Flex>;
}

function BhxhTab({ tenantId }: { tenantId: string }) {
	const { message } = App.useApp(); const [runId, setRunId] = useState<string>();
	const report = useQuery({ queryKey: ['report-bhxh', tenantId, runId], queryFn: () => payrollApi.bhxhReport(tenantId, runId!), enabled: !!runId });
	const r = report.data;
	const download = async () => {
		try { saveBlob(await payrollApi.download(tenantId, runId!, '/reports/bhxh/export'), `bhxh-${r ? period(r).replace('/', '-') : ''}.xlsx`); }
		catch (e) { message.error(getApiErrorMessage(e)); }
	};
	return <Flex vertical gap={16}>
		<Flex gap={12} wrap align="center"><RunPicker tenantId={tenantId} value={runId} onChange={setRunId} /><Button onClick={download} disabled={!r}>Xuất Excel</Button></Flex>
		<Alert type="info" showIcon title="Đây là bảng đối chiếu nội bộ, chưa phải mẫu nộp cơ quan BHXH: hệ thống chưa lưu mã số BHXH và tỷ lệ tách BHXH/BHYT/BHTN." />
		{report.error ? <QueryError error={report.error} /> : r && <>
			{r.warnings.map(w => <Alert key={w} type="warning" showIcon title={w} />)}
			{r.runStatus === 'DRAFT' && <Tag color="gold">Kỳ nháp</Tag>}
			<Table<BhxhRow> rowKey="employeeId" size="small" pagination={{ pageSize: 20 }} dataSource={r.rows}
				summary={() => <Table.Summary.Row><Table.Summary.Cell index={0} colSpan={3}><strong>Tổng cộng</strong></Table.Summary.Cell>
					<Table.Summary.Cell index={1} align="right">{money(r.employeeTotal)}</Table.Summary.Cell><Table.Summary.Cell index={2} align="right">{money(r.employerTotal)}</Table.Summary.Cell>
					<Table.Summary.Cell index={3} align="right"><strong>{money(r.total)}</strong></Table.Summary.Cell></Table.Summary.Row>}
				columns={[{ title: 'Mã', dataIndex: 'code' }, { title: 'Họ tên', dataIndex: 'fullName' },
					{ title: 'Mức lương đóng', align: 'right', render: (_, x) => money(x.salaryBase) },
					{ title: 'NLĐ đóng', align: 'right', render: (_, x) => money(x.employeeAmount) },
					{ title: 'Doanh nghiệp đóng', align: 'right', render: (_, x) => money(x.employerAmount) },
					{ title: 'Tổng', align: 'right', render: (_, x) => money(x.total) }]} />
		</>}
	</Flex>;
}

/** Biểu đồ cột quân số cuối tháng; có bảng số ngay bên dưới nên biểu đồ chỉ mang tính nhìn nhanh. */
function HeadcountChart({ months }: { months: WorkforceMonthRow[] }) {
	const max = Math.max(1, ...months.map(m => m.headcountEnd));
	return <div role="img" aria-label={`Quân số cuối tháng: ${months.map(m => `${m.month} ${m.headcountEnd}`).join(', ')}`} style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120, marginBottom: 12 }}>
		{months.map(m => <div key={m.month} style={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
			<div style={{ fontSize: 11, fontVariantNumeric: 'tabular-nums' }}>{m.headcountEnd}</div>
			<div style={{ height: Math.max(4, (m.headcountEnd / max) * 84), background: '#059669', borderRadius: 4 }} />
			<div style={{ fontSize: 11, color: '#6b7280' }}>{m.month.slice(-5)}</div>
		</div>)}
	</div>;
}

export function ReportsPage() {
	const { hasPermission } = useAuth(); const options = useOperationOptions(); const [tenantId, setTenantId] = useCompanyState();
	const items: { key: string; label: React.ReactNode; children: React.ReactNode }[] = [];
	if (tenantId && hasPermission(PERMISSIONS.EMPLOYEE_REPORT)) items.push({ key: 'workforce', label: 'Nhân sự', children: <WorkforceTab tenantId={tenantId} /> });
	if (tenantId && hasPermission(PERMISSIONS.PAYROLL_REPORT)) {
		items.push({ key: 'cost', label: 'Chi phí lương', children: <CostTab tenantId={tenantId} /> });
		items.push({ key: 'bhxh', label: <>BHXH <Tag color="gold" style={{ marginLeft: 6 }}>Đối chiếu nội bộ</Tag></>, children: <BhxhTab tenantId={tenantId} /> });
	}
	return <><OperationHeader eyebrow="BÁO CÁO" title="Báo cáo" description="Biến động nhân sự, chi phí lương theo đơn vị/công trình và BHXH. Số liệu lương lấy từ phiếu lương của kỳ đã chọn." />
		<div style={{ marginBottom: 20 }}><TenantPicker value={tenantId} onChange={setTenantId} options={options.tenantOptions} error={options.error} /></div>
		{tenantId && <Tabs items={items} />}
		{!tenantId && <Typography.Text type="secondary">Chọn công ty để xem báo cáo.</Typography.Text>}</>;
}
