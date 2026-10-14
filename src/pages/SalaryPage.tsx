import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, DatePicker, Flex, Form, Input, InputNumber, Select, Table } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { salaryApi } from '../api/operationsApi';
import { employeeApi } from '../api/employeeApi';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { useAuth } from '../auth/AuthContext';
import { getApiErrorMessage } from '../api/errors';
import { useCompanyState } from '../hooks/useCompany';
import { PERMISSIONS } from '../constants/permissions';

export function SalaryPage() {
	const { hasPermission } = useAuth(); const options = useOperationOptions(); const client = useQueryClient(); const { message } = App.useApp();
	const [tenantId, setTenantId] = useCompanyState(); const [employeeId, setEmployeeId] = useState<string>();
	const employees = useQuery({ queryKey: ['salary-employees', tenantId], queryFn: () => employeeApi.listEmployees({ tenantId }), enabled: !!tenantId });
	const history = useQuery({ queryKey: ['salary', tenantId, employeeId], queryFn: () => salaryApi.history(tenantId!, employeeId!), enabled: !!tenantId && !!employeeId });
	const add = useMutation({ mutationFn: (v: { baseSalary: number; allowance: number; currency: string; effectiveFrom: dayjs.Dayjs; reason?: string }) => salaryApi.add(tenantId!, employeeId!, { ...v, effectiveFrom: v.effectiveFrom.format('YYYY-MM-DD') }), onSuccess: () => { client.invalidateQueries({ queryKey: ['salary'] }); message.success('Đã cập nhật lịch sử lương'); }, onError: e => message.error(getApiErrorMessage(e)) });
	return <><OperationHeader eyebrow="ĐÃI NGỘ" title="Lịch sử lương & phụ cấp" description="Quản lý mức lương theo thời điểm hiệu lực, có lưu vết thay đổi." /><div style={{ marginBottom: 20 }}><TenantPicker value={tenantId} onChange={id => { setTenantId(id); setEmployeeId(undefined); }} options={options.tenantOptions} error={options.error} /></div><OperationCard title="Chọn nhân viên"><Select showSearch value={employeeId} onChange={setEmployeeId} disabled={!tenantId} options={employees.data?.map(e => ({ value: e.id, label: `${e.code} — ${e.fullName}` }))} style={{ minWidth: 360 }} placeholder="Chọn nhân viên" /></OperationCard>{employeeId && <OperationCard title="Lịch sử effective-dated"><Table rowKey="id" dataSource={history.data ?? []} loading={history.isLoading} columns={[{ title: 'Từ ngày', dataIndex: 'effectiveFrom' }, { title: 'Đến ngày', dataIndex: 'effectiveTo', render: v => v ?? 'Hiện tại' }, { title: 'Lương cơ bản', render: (_, r) => `${r.baseSalary.toLocaleString()} ${r.currency}` }, { title: 'Phụ cấp', render: (_, r) => `${r.allowance.toLocaleString()} ${r.currency}` }, { title: 'Lý do', dataIndex: 'reason' }]} /></OperationCard>}{employeeId && hasPermission(PERMISSIONS.SALARY_WRITE) && <OperationCard title="Thêm mức lương"><Form layout="vertical" onFinish={add.mutate}><Flex wrap gap={12}><Form.Item name="baseSalary" label="Lương cơ bản" rules={[{ required: true }]}><InputNumber min={0} style={{ width: 180 }} /></Form.Item><Form.Item name="allowance" label="Phụ cấp" rules={[{ required: true }]}><InputNumber min={0} style={{ width: 180 }} /></Form.Item><Form.Item name="currency" label="Tiền tệ" initialValue="VND"><Select options={['VND', 'USD'].map(value => ({ value, label: value }))} style={{ width: 120 }} /></Form.Item><Form.Item name="effectiveFrom" label="Ngày hiệu lực" initialValue={dayjs()} rules={[{ required: true }]}><DatePicker /></Form.Item><Form.Item name="reason" label="Lý do"><Input /></Form.Item></Flex><Button type="primary" htmlType="submit" loading={add.isPending}>Lưu mức lương</Button></Form></OperationCard>}</>;
}
