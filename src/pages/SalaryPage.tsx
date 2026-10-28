import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, DatePicker, Flex, Form, Input, InputNumber, Modal, Popconfirm, Select, Switch, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { salaryApi } from '../api/operationsApi';
import { employeeApi } from '../api/employeeApi';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { useAuth } from '../auth/AuthContext';
import { getApiErrorMessage } from '../api/errors';
import { useCompanyState } from '../hooks/useCompany';
import { PERMISSIONS } from '../constants/permissions';
import { COLORS } from '../theme/colors';
import type { EmployeeResponse } from '../types/api';

const money = (value: number, currency: string) => `${value.toLocaleString()} ${currency}`;
const muted = { color: COLORS.text.muted };

export function SalaryPage() {
	const { hasPermission } = useAuth(); const options = useOperationOptions(); const client = useQueryClient(); const { message } = App.useApp();
	const [tenantId, setTenantId] = useCompanyState();
	const [reveal, setReveal] = useState(false); const [keyword, setKeyword] = useState(''); const [onlyMissing, setOnlyMissing] = useState(false);
	const [employee, setEmployee] = useState<EmployeeResponse | null>(null);
	const employees = useQuery({ queryKey: ['salary-employees', tenantId], queryFn: () => employeeApi.listEmployees({ tenantId }), enabled: !!tenantId });
	const current = useQuery({ queryKey: ['salary', 'current', tenantId], queryFn: () => salaryApi.current(tenantId!), enabled: !!tenantId });
	const history = useQuery({ queryKey: ['salary', 'history', tenantId, employee?.id], queryFn: () => salaryApi.history(tenantId!, employee!.id), enabled: !!tenantId && !!employee });
	const add = useMutation({
		mutationFn: (v: { baseSalary: number; allowance: number; currency: string; effectiveFrom: dayjs.Dayjs; reason?: string }) => salaryApi.add(tenantId!, employee!.id, { ...v, effectiveFrom: v.effectiveFrom.format('YYYY-MM-DD') }),
		onSuccess: () => { client.invalidateQueries({ queryKey: ['salary'] }); message.success('Đã cập nhật lịch sử lương'); },
		onError: e => message.error(getApiErrorMessage(e)),
	});
	const cancel = useMutation({
		mutationFn: (recordId: string) => salaryApi.cancel(tenantId!, employee!.id, recordId),
		onSuccess: () => { client.invalidateQueries({ queryKey: ['salary'] }); message.success('Đã hủy bản ghi lương'); },
		onError: e => message.error(getApiErrorMessage(e)),
	});
	const sortedHistory = useMemo(() => [...(history.data ?? [])].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom)), [history.data]);
	const currentByEmployee = useMemo(() => new Map((current.data ?? []).map(r => [r.employeeId, r])), [current.data]);
	const rows = useMemo(() => {
		const kw = keyword.trim().toLowerCase();
		return (employees.data ?? []).filter(e => (!kw || e.code.toLowerCase().includes(kw) || e.fullName.toLowerCase().includes(kw)) && (!onlyMissing || !currentByEmployee.has(e.id)));
	}, [employees.data, keyword, onlyMissing, currentByEmployee]);
	return <>
		<OperationHeader eyebrow="ĐÃI NGỘ" title="Lịch sử lương & phụ cấp" description="Quản lý mức lương theo thời điểm hiệu lực, có lưu vết thay đổi." />
		<TenantPicker value={tenantId} onChange={id => { setTenantId(id); setEmployee(null); }} options={options.tenantOptions} error={options.error} />
		<OperationCard title="Nhân viên và mức lương hiện tại">
			<QueryError error={employees.error ?? current.error} retry={() => { employees.refetch(); current.refetch(); }} />
			<Flex justify="space-between" gap={12} wrap style={{ marginBottom: 12 }}>
				<Input.Search allowClear placeholder="Tìm theo mã hoặc họ tên…" style={{ width: 300 }} onChange={e => setKeyword(e.target.value)} />
				<Flex align="center" gap={8}><Switch checked={reveal} onChange={setReveal} aria-label="Hiện số tiền" /><span>Hiện số tiền</span></Flex>
				<Select value={onlyMissing ? 'missing' : 'all'} onChange={v => setOnlyMissing(v === 'missing')} style={{ width: 220 }}
					options={[{ value: 'all', label: 'Tất cả nhân viên' }, { value: 'missing', label: 'Chưa có hồ sơ lương' }]} />
			</Flex>
			<Table rowKey="id" size="middle" dataSource={rows} loading={employees.isLoading || current.isLoading} scroll={{ x: 'max-content' }}
				columns={[
					{ title: 'Mã nhân viên', dataIndex: 'code', width: 140 },
					{ title: 'Họ tên', dataIndex: 'fullName' },
					{ title: 'Lương cơ bản', align: 'right', render: (_, e) => { const r = currentByEmployee.get(e.id); return r ? (reveal ? money(r.baseSalary, r.currency) : '••••••') : <Typography.Text style={muted}>—</Typography.Text>; } },
					{ title: 'Phụ cấp', align: 'right', render: (_, e) => { const r = currentByEmployee.get(e.id); return r ? (reveal ? money(r.allowance, r.currency) : '••••••') : <Typography.Text style={muted}>—</Typography.Text>; } },
					{ title: 'Hiệu lực từ', render: (_, e) => currentByEmployee.get(e.id)?.effectiveFrom ?? <Tag>Chưa có hồ sơ lương</Tag> },
					{ title: 'Thao tác', width: 120, render: (_, e) => <Button onClick={() => setEmployee(e)}>Lịch sử</Button> },
				]} />
		</OperationCard>
		<Modal title={employee ? `Lương của ${employee.code} — ${employee.fullName}` : ''} open={!!employee} onCancel={() => setEmployee(null)} footer={null} width={820} destroyOnHidden>
			{hasPermission(PERMISSIONS.SALARY_WRITE) && <Form layout="vertical" onFinish={add.mutate} style={{ background: COLORS.bg.muted, borderRadius: COLORS.radius.sm, padding: 12, marginBottom: 16 }}>
				<Flex wrap gap={12} align="end">
					<Form.Item name="baseSalary" label="Lương cơ bản" rules={[{ required: true }, { type: 'number', min: 1, message: 'Lương cơ bản phải lớn hơn 0' }]} style={{ marginBottom: 0 }}><InputNumber style={{ width: 160 }} /></Form.Item>
					<Form.Item name="allowance" label="Phụ cấp" rules={[{ required: true }]} style={{ marginBottom: 0 }}><InputNumber min={0} style={{ width: 160 }} /></Form.Item>
					<Form.Item name="currency" label="Tiền tệ" initialValue="VND" style={{ marginBottom: 0 }}><Select options={['VND', 'USD'].map(value => ({ value, label: value }))} style={{ width: 100 }} /></Form.Item>
					<Form.Item name="effectiveFrom" label="Ngày hiệu lực" initialValue={dayjs()} rules={[{ required: true }]} style={{ marginBottom: 0 }}><DatePicker /></Form.Item>
					<Form.Item name="reason" label="Lý do" style={{ marginBottom: 0, flex: '1 1 160px' }}><Input /></Form.Item>
					<Button type="primary" htmlType="submit" loading={add.isPending}>Lưu mức lương</Button>
				</Flex>
			</Form>}
			<QueryError error={history.error} retry={() => history.refetch()} />
			<Table rowKey="id" size="small" pagination={false} dataSource={sortedHistory} loading={history.isLoading} locale={{ emptyText: 'Chưa có hồ sơ lương' }}
				columns={[
					{ title: 'Từ ngày', dataIndex: 'effectiveFrom' },
					{ title: 'Đến ngày', dataIndex: 'effectiveTo', render: v => v ?? 'Hiện tại' },
					{ title: 'Lương cơ bản', render: (_, r) => money(r.baseSalary, r.currency) },
					{ title: 'Phụ cấp', render: (_, r) => money(r.allowance, r.currency) },
					{ title: 'Thay đổi', render: (_, r) => { const prev = sortedHistory[sortedHistory.findIndex(x => x.id === r.id) + 1]; if (!prev || !prev.baseSalary) return '—'; const pct = ((r.baseSalary - prev.baseSalary) / prev.baseSalary) * 100; return `${prev.baseSalary.toLocaleString()} → ${r.baseSalary.toLocaleString()} (${pct >= 0 ? '+' : ''}${pct.toFixed(1).replace('.', ',')}%)`; } },
					{ title: 'Lý do', dataIndex: 'reason' },
					...(hasPermission(PERMISSIONS.SALARY_WRITE) ? [{ title: '', render: (_: unknown, r: { id: string }) => r.id === sortedHistory[0]?.id ? <Popconfirm title="Hủy bản ghi lương mới nhất?" description="Dùng khi nhập sai; bản ghi trước đó được mở lại. Không hủy được nếu đã có kỳ lương tính từ ngày này." okText="Hủy bản ghi" cancelText="Giữ lại" onConfirm={() => cancel.mutate(r.id)}><Button size="small" danger loading={cancel.isPending}>Hủy bản ghi</Button></Popconfirm> : null }] : []),
				]} />
		</Modal>
	</>;
}
