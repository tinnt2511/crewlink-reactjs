import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Flex, Form, Input, Select, Space, Table, Tabs, Tag, message } from 'antd';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { attendanceApi } from '../api/operationsApi';
import { workSiteApi } from '../api/workSiteApi';
import { useAuth } from '../auth/AuthContext';
import { EmployeePicker, OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { QueryError } from '../components/QueryError';
import { useCompanyState } from '../hooks/useCompany';
import { PERMISSIONS } from '../constants/permissions';

const today = () => new Date().toISOString().slice(0, 10);
const firstDay = () => `${today().slice(0, 7)}-01`;
const currentMonth = today().slice(0, 7);
export function AttendancePage() {
	const { hasPermission, user } = useAuth();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [employeeId, setEmployeeId] = useState<string>();
	const [from, setFrom] = useState(firstDay());
	const [to, setTo] = useState(today());
	const [busy, setBusy] = useState(false);
	const client = useQueryClient();
	const shifts = useQuery({ queryKey: ['attendance-shifts', tenantId], queryFn: () => attendanceApi.shifts(tenantId!), enabled: !!tenantId });
	const sites = useQuery({ queryKey: ['attendance-sites', tenantId], queryFn: () => workSiteApi.listWorkSites(tenantId), enabled: !!tenantId && hasPermission(PERMISSIONS.WORKSITE_READ) });
	const schedules = useQuery({ queryKey: ['attendance-schedules', tenantId, employeeId, from, to], queryFn: () => attendanceApi.schedules(tenantId!, employeeId!, from, to), enabled: !!tenantId && !!employeeId });
	const punches = useQuery({ queryKey: ['attendance-punches', tenantId, employeeId, from, to], queryFn: () => attendanceApi.punches(tenantId!, employeeId!, from, to), enabled: !!tenantId && !!employeeId });
	const explanations = useQuery({ queryKey: ['attendance-explanations', tenantId, from, to], queryFn: () => attendanceApi.explanations(tenantId!, from, to), enabled: !!tenantId });
	async function run(task: () => Promise<unknown>, success: string) {
		setBusy(true);
		try { await task(); message.success(success); await client.invalidateQueries({ predicate: query => String(query.queryKey[0]).startsWith('attendance-') }); }
		catch (error) { message.error(getApiErrorMessage(error)); }
		finally { setBusy(false); }
	}
	async function punch(workSiteId: string, direction: 'IN' | 'OUT') {
		if (!navigator.geolocation) { message.error('Trình duyệt không hỗ trợ định vị.'); return; }
		setBusy(true);
		navigator.geolocation.getCurrentPosition(async position => {
			try { await attendanceApi.gpsPunch(tenantId!, { workSiteId, direction, eventId: crypto.randomUUID(), latitude: position.coords.latitude, longitude: position.coords.longitude }); message.success('Đã ghi nhận chấm công'); await client.invalidateQueries({ queryKey: ['attendance-punches'] }); }
			catch (error) { message.error(getApiErrorMessage(error)); }
			finally { setBusy(false); }
		}, error => { message.error(error.message || 'Không lấy được vị trí hiện tại'); setBusy(false); }, { enableHighAccuracy: true, timeout: 15000 });
	}
	return <>
		<OperationHeader eyebrow="THỜI GIAN LÀM VIỆC" title="Chấm công & lịch ca" description="Theo dõi lịch làm việc, điểm danh GPS, giải trình và bảng công tháng." />
		<Flex gap={16} wrap align="end" style={{ marginBottom: 20 }}><TenantPicker value={tenantId} onChange={id => { setTenantId(id); setEmployeeId(undefined); }} options={options.tenantOptions} error={options.error} /><EmployeePicker tenantId={tenantId} value={employeeId} onChange={setEmployeeId} employees={options.employees} selfEmployeeId={options.selfEmployeeId} /><Space orientation="vertical"><span>Từ ngày</span><Input type="date" value={from} onChange={e => setFrom(e.target.value)} /></Space><Space orientation="vertical"><span>Đến ngày</span><Input type="date" value={to} onChange={e => setTo(e.target.value)} /></Space></Flex>
		{!tenantId ? <Alert type="info" showIcon title="Chọn công ty để xem dữ liệu chấm công." /> : <Tabs items={[
			{ key: 'punches', label: 'Điểm danh', children: <OperationCard title="Lượt chấm công"><QueryError error={punches.error} retry={() => punches.refetch()} /><QueryError error={sites.error} retry={() => sites.refetch()} />{hasPermission(PERMISSIONS.ATTENDANCE_PUNCH) && user?.employeeId && <Form layout="inline" style={{ marginBottom: 16 }} onFinish={values => punch(values.workSiteId, values.direction)}><Form.Item name="workSiteId" label="Địa điểm" rules={[{ required: true }]}>{sites.data?.length ? <Select showSearch optionFilterProp="label" placeholder="Chọn công trình được phân công" style={{ minWidth: 260 }} options={sites.data.map(s => ({ value: s.id, label: s.name }))} /> : <Input placeholder="UUID địa điểm được phân công" style={{ minWidth: 260 }} />}</Form.Item><Form.Item name="direction" initialValue="IN"><Select style={{ width: 110 }} options={[{ value: 'IN', label: 'Vào' }, { value: 'OUT', label: 'Ra' }]} /></Form.Item><Button htmlType="submit" type="primary" loading={busy}>Chấm công GPS</Button></Form>}{!employeeId ? <Alert type="info" title="Chọn nhân viên để xem lượt chấm công." /> : <Table rowKey="id" dataSource={punches.data ?? []} columns={[{ title: 'Thời gian', dataIndex: 'occurredAt' }, { title: 'Chiều', dataIndex: 'direction', render: v => <Tag>{v}</Tag> }, { title: 'Nguồn', dataIndex: 'source' }, { title: 'Địa điểm', dataIndex: 'workSiteId' }]} scroll={{ x: 680 }} pagination={{ pageSize: 10 }} />}</OperationCard> },
			{ key: 'schedules', label: 'Lịch ca', children: <OperationCard title="Lịch phân ca"><QueryError error={schedules.error} retry={() => schedules.refetch()} />{hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE) && <Form layout="inline" style={{ marginBottom: 16 }} onFinish={values => run(() => attendanceApi.createSchedule(tenantId, { employeeId: employeeId!, from: values.range[0].format('YYYY-MM-DD'), to: values.range[1].format('YYYY-MM-DD'), shiftPatternIds: values.shiftPatternIds }), 'Đã phân ca')}><Form.Item name="range" label="Khoảng ngày" rules={[{ required: true }]}><DatePicker.RangePicker format="DD/MM/YYYY" /></Form.Item><Form.Item name="shiftPatternIds" label="Ca luân phiên" rules={[{ required: true }]}><Select mode="multiple" style={{ minWidth: 240 }} options={(shifts.data ?? []).map(s => ({ value: s.id, label: `${s.code} · ${s.name}` }))} /></Form.Item><Button type="primary" htmlType="submit" disabled={!employeeId} loading={busy}>Phân ca</Button></Form>}{employeeId ? <Table rowKey="id" dataSource={schedules.data ?? []} columns={[{ title: 'Ngày', dataIndex: 'workDate' }, { title: 'Ca', dataIndex: 'shiftPatternId' }, { title: 'Địa điểm', dataIndex: 'workSiteId' }]} /> : <Alert type="info" title="Chọn nhân viên để xem lịch ca." />}</OperationCard> },
			{ key: 'shifts', label: 'Mẫu ca', children: <OperationCard title="Mẫu ca làm việc"><QueryError error={shifts.error} retry={() => shifts.refetch()} />{hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE) && <Form layout="inline" style={{ marginBottom: 16 }} onFinish={values => run(() => attendanceApi.createShift(tenantId, values), 'Đã tạo ca')}><Form.Item name="code" label="Mã" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="name" label="Tên" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="mode" label="Loại" rules={[{ required: true }]}><Select style={{ width: 130 }} options={[{ value: 'FIXED', label: 'Cố định' }, { value: 'ROTATING', label: 'Luân phiên' }]} /></Form.Item><Form.Item name="shiftStart" label="Bắt đầu" rules={[{ required: true }]}><Input type="time" /></Form.Item><Form.Item name="shiftEnd" label="Kết thúc" rules={[{ required: true }]}><Input type="time" /></Form.Item><Button type="primary" htmlType="submit" loading={busy}>Tạo ca</Button></Form>}<Table rowKey="id" dataSource={shifts.data ?? []} columns={[{ title: 'Mã', dataIndex: 'code' }, { title: 'Tên', dataIndex: 'name' }, { title: 'Loại', dataIndex: 'mode' }, { title: 'Bắt đầu', dataIndex: 'shiftStart' }, { title: 'Kết thúc', dataIndex: 'shiftEnd' }]} /></OperationCard> },
			{ key: 'explanations', label: 'Giải trình', children: <OperationCard title="Giải trình chấm công"><QueryError error={explanations.error} retry={() => explanations.refetch()} />{hasPermission(PERMISSIONS.ATTENDANCE_PUNCH) && <Form layout="inline" style={{ marginBottom: 16 }} onFinish={values => run(() => attendanceApi.explain(tenantId, { workDate: values.workDate.format('YYYY-MM-DD'), reason: values.reason }), 'Đã gửi giải trình')}><Form.Item name="workDate" label="Ngày" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item><Form.Item name="reason" label="Lý do" rules={[{ required: true }]}><Input style={{ minWidth: 280 }} /></Form.Item><Button htmlType="submit" type="primary" loading={busy}>Gửi duyệt</Button></Form>}<Table rowKey="id" dataSource={explanations.data ?? []} columns={[{ title: 'Nhân viên', dataIndex: 'employeeId' }, { title: 'Ngày', dataIndex: 'workDate' }, { title: 'Lý do', dataIndex: 'reason' }, { title: 'Trạng thái', dataIndex: 'status' }]} scroll={{ x: 680 }} /></OperationCard> },
			...(hasPermission(PERMISSIONS.ATTENDANCE_CLOSE) ? [{ key: 'closure', label: 'Chốt công', children: <MonthClosure tenantId={tenantId} /> }] : []),
		]} />}
	</>;
}
function MonthClosure({ tenantId }: { tenantId: string }) {
	const [month, setMonth] = useState(currentMonth);
	const [busy, setBusy] = useState(false);
	const [showLines, setShowLines] = useState(false);
	const [yearNumber, monthNumber] = month.split('-').map(Number);
	const lines = useQuery({ queryKey: ['attendance-month-lines', tenantId, month], queryFn: () => attendanceApi.monthLines(tenantId, yearNumber, monthNumber), enabled: showLines });
	async function close() { setBusy(true); try { await attendanceApi.closeMonth(tenantId, yearNumber, monthNumber); message.success('Đã chốt bảng công'); setShowLines(true); await lines.refetch(); } catch (error) { message.error(getApiErrorMessage(error)); } finally { setBusy(false); } }
	return <OperationCard title="Bảng công tháng"><Flex gap={12} wrap style={{ marginBottom: 16 }}><Input type="month" value={month} onChange={e => { setMonth(e.target.value); setShowLines(false); }} style={{ width: 170 }} /><Button onClick={() => setShowLines(true)}>Xem bảng công</Button><Button type="primary" loading={busy} onClick={close}>Chốt tháng</Button></Flex><QueryError error={lines.error} retry={() => lines.refetch()} />{showLines && <Table rowKey="id" dataSource={lines.data ?? []} columns={[{ title: 'Nhân viên', dataIndex: 'employeeId' }, { title: 'Phút làm', dataIndex: 'workedMinutes' }, { title: 'Ngày có mặt', dataIndex: 'daysPresent' }, { title: 'Ngày giải trình', dataIndex: 'explanationDays' }]} />}</OperationCard>;
}
