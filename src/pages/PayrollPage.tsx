import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, DatePicker, Descriptions, Drawer, Flex, Form, Input, InputNumber, Modal, Popconfirm, Select, Table, Tabs, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { formulaGraphApi, payrollApi, saveBlob } from '../api/operationsApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { PERMISSIONS } from '../constants/permissions';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { PayslipLineageDrawer } from '../components/PayslipLineageDrawer';
import { QueryError } from '../components/QueryError';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { useResponsiveDrawerSize } from '../hooks/useResponsiveDrawerSize';
import { COLORS } from '../theme/colors';
import type { PayrollComponent, PayrollRun, PayslipLine, PayslipRow } from '../types/api';

const KIND_LABEL: Record<string, string> = { EARNING: 'Thu nhập', DEDUCTION: 'Khấu trừ', INFO: 'Hiển thị' };
const numberFormatter = new Intl.NumberFormat(undefined);
const money = (value: number | null | undefined) => value == null ? '—' : numberFormatter.format(Number(value));

export function PayslipLines({ lines, onWhy }: { lines: PayslipLine[]; onWhy?: (line: PayslipLine) => void }) {
	return <Table<PayslipLine> rowKey="componentCode" size="small" pagination={false} dataSource={lines} columns={[
		{ title: 'Thành phần', render: (_, l) => <><div>{l.componentName}</div><Tag>{KIND_LABEL[l.kind]}</Tag></> },
		{ title: 'Công thức (v)', render: (_, l) => <Typography.Text code>{l.formula} · v{l.formulaVersion}</Typography.Text> },
		{ title: 'Giá trị đầu vào', render: (_, l) => Object.entries(l.inputs).map(([k, v]) => <div key={k}><Typography.Text type="secondary">{k}</Typography.Text> = {numberFormatter.format(Number(v))}</div>) },
		{ title: 'Số tiền', align: 'right', render: (_, l) => <strong>{money(l.value)}</strong> },
		...(onWhy ? [{ title: '', render: (_: unknown, l: PayslipLine) => <Button size="small" onClick={() => onWhy(l)}>Vì sao?</Button> }] : []),
	]} />;
}

/** Xuất file chuyển khoản: xem trước ai bị loại (thiếu tài khoản, thực lĩnh ≤ 0) rồi mới tải; chỉ kỳ đã khóa. */
function BankFileModal({ tenantId, run, onClose }: { tenantId: string; run: PayrollRun; onClose: () => void }) {
	const { message } = App.useApp();
	const preview = useQuery({ queryKey: ['payroll-bank-preview', tenantId, run.id], queryFn: () => payrollApi.bankFilePreview(tenantId, run.id) });
	const label = `${String(run.month).padStart(2, '0')}-${run.year}`;
	const download = async (format: 'xlsx' | 'csv') => {
		try { saveBlob(await payrollApi.download(tenantId, run.id, '/bank-file', { format }), `chuyen-khoan-luong-${label}.${format}`); }
		catch (e) { message.error(getApiErrorMessage(e)); }
	};
	const p = preview.data;
	return <Modal open title={`Xuất chuyển khoản lương ${label.replace('-', '/')}`} onCancel={onClose} footer={null} width={640}>
		{preview.error ? <QueryError error={preview.error} /> : p && <Flex vertical gap={12}>
			<Descriptions size="small" column={1} bordered items={[
				{ key: 'n', label: 'Số người được chi', children: p.payable },
				{ key: 't', label: 'Tổng số tiền chuyển (VND)', children: <strong>{money(p.totalAmount)}</strong> },
				{ key: 'r', label: 'Chênh lệch làm tròn so với thực lĩnh', children: money(p.roundingDifference) }]} />
			{p.excluded.length > 0 && <Alert type="warning" showIcon title={`${p.excluded.length} người bị loại khỏi file`}
				description={<Table size="small" pagination={false} rowKey="employeeId" dataSource={p.excluded} columns={[
					{ title: 'Mã', dataIndex: 'code' }, { title: 'Họ tên', dataIndex: 'fullName' }, { title: 'Thực lĩnh', align: 'right', render: (_, x) => money(x.net) }, { title: 'Lý do', dataIndex: 'reason' }]} />} />}
			<Alert type="info" showIcon title="File dùng mẫu chung; nếu ngân hàng yêu cầu mẫu riêng, dùng file này để đối chiếu hoặc chuyển đổi. Mỗi lần tải đều được ghi nhật ký." />
			<Flex gap={8}><Button type="primary" disabled={p.payable === 0} onClick={() => download('xlsx')}>Tải Excel</Button><Button disabled={p.payable === 0} onClick={() => download('csv')}>Tải CSV</Button></Flex>
		</Flex>}
	</Modal>;
}

function RunsTab({ tenantId }: { tenantId: string }) {
	const { hasPermission } = useAuth(); const { message } = App.useApp(); const client = useQueryClient();
	const [runId, setRunId] = useState<string>(); const [employeeId, setEmployeeId] = useState<string>();
	const [warnings, setWarnings] = useState<string[]>([]); const [bankRun, setBankRun] = useState<PayrollRun>(); const [whyLine, setWhyLine] = useState<PayslipLine>();
	const drawerSize = useResponsiveDrawerSize('wide');
	const runs = useQuery({ queryKey: ['payroll-runs', tenantId], queryFn: () => payrollApi.runs(tenantId) });
	const slips = useQuery({ queryKey: ['payroll-slips', tenantId, runId], queryFn: () => payrollApi.payslips(tenantId, runId!), enabled: !!runId });
	const detail = useQuery({ queryKey: ['payroll-slip', tenantId, runId, employeeId], queryFn: () => payrollApi.payslip(tenantId, runId!, employeeId!), enabled: !!runId && !!employeeId });
	const refresh = () => { client.invalidateQueries({ queryKey: ['payroll-runs', tenantId] }); client.invalidateQueries({ queryKey: ['payroll-slips', tenantId] }); };
	const calculate = useMutation({
		mutationFn: (v: { month: dayjs.Dayjs; standardDays?: number; varianceThreshold?: number }) =>
			payrollApi.calculate(tenantId, { year: v.month.year(), month: v.month.month() + 1, standardDays: v.standardDays, varianceThreshold: v.varianceThreshold }),
		onSuccess: run => { setRunId(run.id); setWarnings(run.warnings); refresh(); message.success('Đã tính bảng lương nháp'); },
		onError: e => message.error(getApiErrorMessage(e)),
	});
	const lock = useMutation({ mutationFn: (id: string) => payrollApi.lock(tenantId, id), onSuccess: () => { refresh(); message.success('Đã khóa kỳ lương'); }, onError: e => message.error(getApiErrorMessage(e)) });
	const selected = runs.data?.find(r => r.id === runId);
	return <Flex vertical gap={16}>
		{hasPermission(PERMISSIONS.PAYROLL_RUN) && <OperationCard title="Chạy lương (dry-run)">
			<Form layout="inline" onFinish={calculate.mutate} initialValues={{ month: dayjs().subtract(1, 'month'), standardDays: 26, varianceThreshold: 20 }}>
				<Form.Item name="month" label="Kỳ" rules={[{ required: true }]}><DatePicker picker="month" format="MM/YYYY" allowClear={false} /></Form.Item>
				<Form.Item name="standardDays" label="Công chuẩn"><InputNumber min={1} max={31} /></Form.Item>
				<Form.Item name="varianceThreshold" label="Cảnh báo lệch (%)"><InputNumber min={0} max={1000} /></Form.Item>
				<Button type="primary" htmlType="submit" loading={calculate.isPending}>Tính lương</Button>
			</Form>
			<Typography.Paragraph type="secondary" style={{ margin: '12px 0 0' }}>Chỉ tính được khi bảng công tháng đó đã chốt. Kỳ nháp có thể tính lại nhiều lần cho đến khi khóa.</Typography.Paragraph>
		</OperationCard>}
		{warnings.map(w => <Alert key={w} type="warning" showIcon title={w} />)}
		<OperationCard title="Các kỳ lương">
			{runs.error ? <QueryError error={runs.error} /> : <Table<PayrollRun> rowKey="id" size="small" loading={runs.isLoading} dataSource={runs.data ?? []}
				rowSelection={{ type: 'radio', selectedRowKeys: runId ? [runId] : [], onChange: keys => setRunId(keys[0] as string) }}
				columns={[
					{ title: 'Kỳ', render: (_, r) => `${String(r.month).padStart(2, '0')}/${r.year}` },
					{ title: 'Trạng thái', render: (_, r) => <Tag color={r.status === 'LOCKED' ? 'green' : 'gold'}>{r.status === 'LOCKED' ? 'Đã khóa' : 'Nháp'}</Tag> },
					{ title: 'Nhân viên', dataIndex: 'employeeCount', align: 'right' },
					{ title: 'Lỗi', align: 'right', render: (_, r) => r.errorCount ? <Tag color="red">{r.errorCount}</Tag> : 0 },
					{ title: 'Lệch bất thường', align: 'right', render: (_, r) => r.flaggedCount ? <Tag color="orange">{r.flaggedCount}</Tag> : 0 },
					{ title: 'Tổng thực lĩnh', align: 'right', render: (_, r) => money(r.totalNet) },
					{ title: '', render: (_, r) => <Flex gap={8}>
						{r.status === 'DRAFT' && hasPermission(PERMISSIONS.PAYROLL_LOCK) &&
							<Popconfirm title="Khóa kỳ lương?" description="Sau khi khóa không thể tính lại." onConfirm={() => lock.mutate(r.id)}><Button size="small" danger>Khóa kỳ</Button></Popconfirm>}
						{r.status === 'LOCKED' && hasPermission(PERMISSIONS.PAYROLL_EXPORT) && <Button size="small" onClick={() => setBankRun(r)}>Xuất chuyển khoản</Button>}
					</Flex> },
				]} />}
		</OperationCard>
		{runId && <OperationCard title={selected ? `Phiếu lương kỳ ${String(selected.month).padStart(2, '0')}/${selected.year}` : 'Phiếu lương'}>
			{slips.error ? <QueryError error={slips.error} /> : <Table<PayslipRow> rowKey="employeeId" size="small" loading={slips.isLoading} dataSource={slips.data ?? []}
				onRow={r => ({ onClick: () => r.status === 'OK' && setEmployeeId(r.employeeId), style: { cursor: r.status === 'OK' ? 'pointer' : 'default' } })}
				columns={[
					{ title: 'Mã', dataIndex: 'employeeCode' }, { title: 'Họ tên', dataIndex: 'employeeName' },
					{ title: 'Thu nhập', align: 'right', render: (_, r) => money(r.gross) },
					{ title: 'Khấu trừ', align: 'right', render: (_, r) => money(r.deductions) },
					{ title: 'Thực lĩnh', align: 'right', render: (_, r) => <strong>{money(r.net)}</strong> },
					{ title: 'So kỳ trước', align: 'right', render: (_, r) => r.variancePercent == null ? '—' :
						<span style={{ color: r.flagged ? COLORS.text.main : COLORS.text.secondary }}>{r.flagged && <Tag color="orange">Lệch</Tag>}{r.variancePercent}%</span> },
					{ title: 'Ghi chú', render: (_, r) => r.status === 'ERROR' ? <Tag color="red">{r.errorMessage}</Tag> : r.note },
				]} />}
		</OperationCard>}
		<Drawer open={!!employeeId} onClose={() => setEmployeeId(undefined)} size={drawerSize} title="Giải thích phiếu lương">
			{detail.error ? <QueryError error={detail.error} /> : detail.data && <>
				<Descriptions size="small" column={2} style={{ marginBottom: 16 }} items={[
					{ label: 'Nhân viên', children: `${detail.data.summary.employeeCode} — ${detail.data.summary.employeeName}` },
					{ label: 'Kỳ', children: `${detail.data.month}/${detail.data.year}` },
					{ label: 'Thu nhập', children: money(detail.data.summary.gross) }, { label: 'Khấu trừ', children: money(detail.data.summary.deductions) },
					{ label: 'Thực lĩnh', children: <strong>{money(detail.data.summary.net)}</strong> },
				]} />
				<PayslipLines lines={detail.data.lines} onWhy={hasPermission(PERMISSIONS.GRAPH_LINEAGE_QUERY) ? setWhyLine : undefined} />
			</>}
		</Drawer>
		{bankRun && <BankFileModal tenantId={tenantId} run={bankRun} onClose={() => setBankRun(undefined)} />}
		{whyLine && <PayslipLineageDrawer tenantId={tenantId} line={whyLine} mine={false} onClose={() => setWhyLine(undefined)} />}
	</Flex>;
}

function ComponentsTab({ tenantId }: { tenantId: string }) {
	const { hasPermission } = useAuth(); const { message } = App.useApp(); const client = useQueryClient();
	const [versionFor, setVersionFor] = useState<PayrollComponent>();
	const components = useQuery({ queryKey: ['payroll-components', tenantId], queryFn: () => payrollApi.components(tenantId) });
	const variables = useQuery({ queryKey: ['payroll-variables', tenantId], queryFn: () => payrollApi.variables(tenantId) });
	const done = (text: string) => () => { client.invalidateQueries({ queryKey: ['payroll-components', tenantId] }); message.success(text); setVersionFor(undefined); };
	const fail = (e: unknown) => message.error(getApiErrorMessage(e));
	const create = useMutation({ mutationFn: (v: { code: string; name: string; kind: string; sortOrder?: number; formula: string; effectiveFrom: dayjs.Dayjs }) =>
		payrollApi.createComponent(tenantId, { ...v, effectiveFrom: v.effectiveFrom.format('YYYY-MM-DD') }), onSuccess: done('Đã tạo thành phần lương'), onError: fail });
	const addVersion = useMutation({ mutationFn: (v: { formula: string; effectiveFrom: dayjs.Dayjs }) =>
		payrollApi.addVersion(tenantId, versionFor!.id, { formula: v.formula, effectiveFrom: v.effectiveFrom.format('YYYY-MM-DD') }), onSuccess: done('Đã thêm phiên bản công thức'), onError: fail });
	const template = useMutation({ mutationFn: () => payrollApi.standardTemplate(tenantId, dayjs().startOf('year').format('YYYY-MM-DD')), onSuccess: done('Đã áp bộ mẫu'), onError: fail });
	const canConfigure = hasPermission(PERMISSIONS.PAYROLL_CONFIGURE);
	return <Flex vertical gap={16}>
		<OperationCard title="Thành phần lương">
			{components.error ? <QueryError error={components.error} /> : <Table<PayrollComponent> rowKey="id" size="small" loading={components.isLoading} dataSource={components.data ?? []}
				locale={{ emptyText: canConfigure ? <Button onClick={() => template.mutate()} loading={template.isPending}>Áp bộ mẫu chuẩn (lương theo công, phụ cấp, BHXH)</Button> : 'Chưa cấu hình' }}
				expandable={{ expandedRowRender: c => <Table size="small" pagination={false} rowKey="version" dataSource={c.versions} columns={[
					{ title: 'Phiên bản', dataIndex: 'version' }, { title: 'Công thức', render: (_, v) => <Typography.Text code>{v.formula}</Typography.Text> },
					{ title: 'Từ ngày', dataIndex: 'effectiveFrom' }, { title: 'Đến ngày', dataIndex: 'effectiveTo', render: v => v ?? 'Hiện tại' }]} /> }}
				columns={[
					{ title: 'Mã', render: (_, c) => <Typography.Text code>{c.code}</Typography.Text> }, { title: 'Tên', dataIndex: 'name' },
					{ title: 'Loại', render: (_, c) => <Tag>{KIND_LABEL[c.kind]}</Tag> },
					{ title: 'Công thức hiện hành', render: (_, c) => <Typography.Text code>{c.versions[0]?.formula}</Typography.Text> },
					{ title: '', render: (_, c) => canConfigure && <Button size="small" onClick={() => setVersionFor(c)}>Phiên bản mới</Button> },
				]} />}
		</OperationCard>
		{versionFor && <OperationCard title={`Phiên bản mới cho ${versionFor.code}`}>
			<Form layout="vertical" onFinish={addVersion.mutate} initialValues={{ formula: versionFor.versions[0]?.formula, effectiveFrom: dayjs() }}>
				<Form.Item name="formula" label="Công thức" rules={[{ required: true }]}><Input.TextArea rows={2} /></Form.Item>
				<Form.Item name="effectiveFrom" label="Hiệu lực từ" rules={[{ required: true }]}><DatePicker /></Form.Item>
				<Flex gap={8}><Button type="primary" htmlType="submit" loading={addVersion.isPending}>Lưu phiên bản</Button><Button onClick={() => setVersionFor(undefined)}>Hủy</Button></Flex>
			</Form>
		</OperationCard>}
		{canConfigure && <OperationCard title="Thêm thành phần">
			<Form layout="vertical" onFinish={create.mutate} initialValues={{ kind: 'EARNING', effectiveFrom: dayjs().startOf('year') }}>
				<Flex wrap gap={12}>
					<Form.Item name="code" label="Mã (chữ thường, số, _)" rules={[{ required: true, pattern: /^[a-z][a-z0-9_]{1,59}$/, message: 'Dạng snake_case' }]}><Input style={{ width: 200 }} /></Form.Item>
					<Form.Item name="name" label="Tên" rules={[{ required: true }]}><Input style={{ width: 240 }} /></Form.Item>
					<Form.Item name="kind" label="Loại"><Select style={{ width: 140 }} options={Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))} /></Form.Item>
					<Form.Item name="effectiveFrom" label="Hiệu lực từ" rules={[{ required: true }]}><DatePicker /></Form.Item>
				</Flex>
				<Form.Item name="formula" label="Công thức" rules={[{ required: true }]}><Input.TextArea rows={2} placeholder="luong_cb / cong_chuan * cong_thuc_te" /></Form.Item>
				<Button type="primary" htmlType="submit" loading={create.isPending}>Tạo thành phần</Button>
			</Form>
		</OperationCard>}
		<OperationCard title="Biến dùng được trong công thức">
			<Typography.Paragraph type="secondary">Phép toán + − × / ( ), so sánh, và hàm MIN, MAX, ROUND, FLOOR, CEIL, ABS, IF(đk, a, b), THUE_LUY_TIEN(x). Có thể dùng mã thành phần khác làm biến.</Typography.Paragraph>
			<Table size="small" pagination={false} rowKey="name" dataSource={variables.data ?? []} columns={[{ title: 'Biến', render: (_, v) => <Typography.Text code>{v.name}</Typography.Text> }, { title: 'Ý nghĩa', dataIndex: 'description' }]} />
		</OperationCard>
	</Flex>;
}

/**
 * Phân tích tác động: chọn một biến hoặc thành phần để xem thay đổi nó ảnh hưởng thành phần nào (theo cấp phụ thuộc) và bao nhiêu nhân viên;
 * kèm thứ tự tính hiện hành và cảnh báo nếu đồ thị phụ thuộc có vòng. Dữ liệu từ đồ thị nên có thể trễ vài giây sau khi sửa công thức.
 */
function ImpactTab({ tenantId }: { tenantId: string }) {
	const [code, setCode] = useState<string>();
	const components = useQuery({ queryKey: ['payroll-components', tenantId], queryFn: () => payrollApi.components(tenantId) });
	const variables = useQuery({ queryKey: ['payroll-variables', tenantId], queryFn: () => payrollApi.variables(tenantId) });
	const impact = useQuery({ queryKey: ['formula-impact', tenantId, code], queryFn: () => formulaGraphApi.impact(tenantId, code!), enabled: !!code });
	const order = useQuery({ queryKey: ['formula-order', tenantId], queryFn: () => formulaGraphApi.order(tenantId), retry: false });
	const cycles = useQuery({ queryKey: ['formula-cycles', tenantId], queryFn: () => formulaGraphApi.cycles(tenantId) });
	const nameOf = (c: string) => components.data?.find(x => x.code === c)?.name ?? variables.data?.find(v => v.name === c)?.description ?? c;
	const options = [
		{ label: 'Thành phần lương', options: (components.data ?? []).map(c => ({ value: c.code, label: c.name })) },
		{ label: 'Biến đầu vào', options: (variables.data ?? []).map(v => ({ value: v.name, label: v.description })) },
	];
	return <Flex vertical gap={16}>
		{cycles.error ? <QueryError error={cycles.error} /> : (cycles.data?.length ?? 0) > 0
			? <Alert type="error" showIcon title="Công thức đang tham chiếu vòng"
				description={cycles.data!.map(c => <div key={c.path.join('>')}>{c.path.map(nameOf).join(' → ')}</div>)} />
			: cycles.data && <Alert type="success" showIcon title="Không có vòng phụ thuộc giữa các thành phần lương" />}
		<OperationCard title="Đổi gì thì ảnh hưởng gì">
			<Flex vertical gap={12}>
				<Select showSearch optionFilterProp="label" placeholder="Chọn thành phần hoặc biến đầu vào" style={{ maxWidth: 480 }} options={options}
					loading={components.isLoading || variables.isLoading} value={code} onChange={setCode} />
				{impact.error && <QueryError error={impact.error} />}
				{impact.data && <>
					<Descriptions size="small" bordered column={1} items={[
						{ key: 'n', label: 'Thành phần bị ảnh hưởng', children: impact.data.components.length },
						{ key: 'e', label: 'Nhân viên bị ảnh hưởng', children: `${impact.data.employeesAffected} (toàn bộ nhân viên đang làm việc của công ty)` }]} />
					<Table size="small" rowKey="code" pagination={false} loading={impact.isFetching} dataSource={impact.data.components}
						locale={{ emptyText: 'Không có thành phần nào phụ thuộc vào mục này' }}
						columns={[{ title: 'Cấp phụ thuộc', dataIndex: 'depth', width: 140, render: d => d === 1 ? 'Trực tiếp' : `Gián tiếp (cấp ${d})` },
							{ title: 'Thành phần', render: (_, c) => c.name ?? nameOf(c.code) },
							{ title: 'Loại', render: (_, c) => c.kind ? <Tag>{KIND_LABEL[c.kind]}</Tag> : '—' }]} />
				</>}
			</Flex>
		</OperationCard>
		<OperationCard title="Thứ tự tính hiện hành">
			{order.error ? <QueryError error={order.error} /> : <Table size="small" rowKey="code" pagination={false} loading={order.isLoading} dataSource={order.data?.order ?? []}
				columns={[{ title: '#', width: 56, render: (_, __, i) => i + 1 }, { title: 'Thành phần', dataIndex: 'name' },
					{ title: 'Loại', render: (_, s) => s.kind ? <Tag>{KIND_LABEL[s.kind]}</Tag> : '—' },
					{ title: 'Dùng kết quả của', render: (_, s) => s.dependsOn.filter(d => components.data?.some(c => c.code === d)).map(nameOf).join(', ') || '—' }]} />}
			{order.data && order.data.unresolvedReferences.length > 0 && <Alert style={{ marginTop: 12 }} type="warning" showIcon title="Có biến chưa xác định được nguồn" description={order.data.unresolvedReferences.join('; ')} />}
		</OperationCard>
	</Flex>;
}

export function PayrollPage() {
	const options = useOperationOptions(); const [tenantId, setTenantId] = useState<string>(); const { hasPermission } = useAuth();
	return <><OperationHeader eyebrow="LƯƠNG" title="Bảng lương" description="Chạy lương từ bảng công đã chốt, cấu hình công thức theo phiên bản và giải thích từng dòng phiếu lương." />
		<div style={{ marginBottom: 20 }}><TenantPicker value={tenantId} onChange={setTenantId} options={options.tenantOptions} error={options.error} /></div>
		{tenantId && <Tabs items={[{ key: 'runs', label: 'Kỳ lương', children: <RunsTab tenantId={tenantId} /> }, { key: 'components', label: 'Thành phần & công thức', children: <ComponentsTab tenantId={tenantId} /> },
			...(hasPermission(PERMISSIONS.GRAPH_PAYROLL_QUERY) ? [{ key: 'impact', label: 'Phân tích tác động', children: <ImpactTab tenantId={tenantId} /> }] : [])]} />}</>;
}
