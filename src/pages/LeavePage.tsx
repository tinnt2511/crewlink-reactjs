import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Flex, Form, Input, InputNumber, Select, Space, Statistic, Table, Tag, message } from 'antd';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { leaveApi, type LeaveKind } from '../api/operationsApi';
import { useAuth } from '../auth/AuthContext';
import { EmployeePicker, OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { QueryError } from '../components/QueryError';
import { useCompanyState } from '../hooks/useCompany';
import { PERMISSIONS } from '../constants/permissions';
import { statusLabel } from '../constants/labels';

const kinds: { value: LeaveKind; label: string }[] = [
	{ value: 'ANNUAL', label: 'Phép năm' }, { value: 'UNPAID', label: 'Nghỉ không lương' },
	{ value: 'STATUTORY', label: 'Nghỉ chế độ' }, { value: 'OVERTIME', label: 'Tăng ca' },
	{ value: 'BUSINESS_TRIP', label: 'Công tác' }, { value: 'LATE', label: 'Đi muộn' }, { value: 'EARLY', label: 'Về sớm' },
];
const kindGroups = [
	{ label: 'Nghỉ', options: kinds.filter(k => ['ANNUAL', 'UNPAID', 'STATUTORY', 'BUSINESS_TRIP'].includes(k.value)) },
	{ label: 'Điều chỉnh công', options: kinds.filter(k => ['OVERTIME', 'LATE', 'EARLY'].includes(k.value)) },
];
const currentYear = new Date().getFullYear();
export function LeavePage() {
	const { hasPermission, user } = useAuth();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [employeeId, setEmployeeId] = useState<string>();
	const [year, setYear] = useState(currentYear);
	const [busy, setBusy] = useState(false);
	const client = useQueryClient();
	const requests = useQuery({ queryKey: ['leave-requests', tenantId, employeeId, year], queryFn: () => leaveApi.requests(tenantId!, employeeId!, year), enabled: !!tenantId && !!employeeId });
	const balance = useQuery({ queryKey: ['leave-balance', tenantId, employeeId, year], queryFn: () => leaveApi.balance(tenantId!, employeeId!, year), enabled: !!tenantId && !!employeeId });
	async function submit(values: { kind: LeaveKind; range: [{ format: (f: string) => string }, { format: (f: string) => string }]; requestedMinutes?: number; reason: string }) {
		setBusy(true);
		try { await leaveApi.submit(tenantId!, { kind: values.kind, startDate: values.range[0].format('YYYY-MM-DD'), endDate: values.range[1].format('YYYY-MM-DD'), requestedMinutes: values.requestedMinutes, reason: values.reason, employeeId: employeeId && employeeId !== user?.employeeId ? employeeId : undefined }); message.success('Đã gửi đơn chờ duyệt'); await client.invalidateQueries({ queryKey: ['leave-requests'] }); await client.invalidateQueries({ queryKey: ['leave-balance'] }); }
		catch (error) { message.error(getApiErrorMessage(error)); }
		finally { setBusy(false); }
	}
	return <>
		<OperationHeader eyebrow="NGHỈ PHÉP" title="Phép năm & đơn từ" description="Xem quỹ phép theo chính sách công ty, gửi đơn và theo dõi trạng thái phê duyệt." />
		<Flex gap={16} wrap align="end" style={{ marginBottom: 20 }}><TenantPicker value={tenantId} onChange={id => { setTenantId(id); setEmployeeId(undefined); }} options={options.tenantOptions} error={options.error} /><EmployeePicker tenantId={tenantId} value={employeeId} onChange={setEmployeeId} employees={options.employees} selfEmployeeId={options.selfEmployeeId} /><Space orientation="vertical"><span>Năm</span><InputNumber min={2020} max={2100} value={year} onChange={v => setYear(v ?? currentYear)} /></Space></Flex>
		{!tenantId || !employeeId ? <Alert type="info" showIcon title="Chọn công ty và nhân viên để xem phép." /> : <Space orientation="vertical" size="large" style={{ width: '100%' }}>
			<OperationCard title={`Quỹ phép ${year}`}><QueryError error={balance.error} retry={() => balance.refetch()} /><Flex gap={32} wrap align="end"><Statistic title="Còn lại" value={balance.data?.remainingDays ?? 0} suffix="ngày" styles={{ content: { fontSize: 36, fontWeight: 800, color: '#047857' } }} /><Statistic title="Phép cơ bản" value={balance.data?.annualDays ?? 0} suffix="ngày" /><Statistic title="Thâm niên" value={balance.data?.seniorityDays ?? 0} suffix="ngày" /><Statistic title="Chuyển kỳ" value={balance.data?.carriedDays ?? 0} suffix="ngày" /><Statistic title="Đang chờ" value={balance.data?.pendingDays ?? 0} suffix="ngày" /></Flex>{balance.data?.annualDays === 0 && <Alert style={{ marginTop: 16 }} type="warning" title="Chính sách phép của công ty chưa được cấu hình hoặc số ngày phép cơ bản bằng 0." />}</OperationCard>
			{((hasPermission(PERMISSIONS.LEAVE_REQUEST) && user?.employeeId === employeeId) || (hasPermission(PERMISSIONS.LEAVE_REQUEST_ON_BEHALF) && !!employeeId)) && <OperationCard title={employeeId === user?.employeeId ? 'Gửi đơn mới' : 'Tạo đơn thay nhân viên'}><Form layout="vertical" onFinish={submit}><Flex gap={12} wrap><Form.Item name="kind" label="Loại đơn" rules={[{ required: true }]}><Select options={kindGroups} style={{ minWidth: 210 }} /></Form.Item><Form.Item name="range" label="Khoảng ngày" rules={[{ required: true }]}><DatePicker.RangePicker format="DD/MM/YYYY" /></Form.Item><Form.Item noStyle shouldUpdate={(a, b) => a.kind !== b.kind}>{({ getFieldValue }) => ['LATE', 'EARLY'].includes(getFieldValue('kind')) && <Form.Item name="requestedMinutes" label="Số phút đi muộn / về sớm" rules={[{ required: true }]}><InputNumber min={1} /></Form.Item>}</Form.Item></Flex><Form.Item name="reason" label="Lý do" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item><Button type="primary" htmlType="submit" loading={busy}>Gửi duyệt</Button></Form></OperationCard>}
			<OperationCard title="Lịch sử đơn"><QueryError error={requests.error} retry={() => requests.refetch()} /><Table rowKey="id" dataSource={requests.data ?? []} scroll={{ x: 680 }} columns={[{ title: 'Loại', dataIndex: 'kind', render: (v: LeaveKind) => kinds.find(k => k.value === v)?.label ?? v }, { title: 'Bắt đầu', dataIndex: 'startDate' }, { title: 'Kết thúc', dataIndex: 'endDate' }, { title: 'Lý do', dataIndex: 'reason' }, { title: 'Trạng thái', dataIndex: 'status', render: v => <Tag>{statusLabel(v)}</Tag> }]} pagination={{ pageSize: 10 }} /></OperationCard>
		</Space>}
	</>;
}
