import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Drawer, Flex, Form, Input, InputNumber, Modal, Select, Space, Table, Tabs, Tag, Tooltip, message } from 'antd';
import type { TabsProps } from 'antd';
import { isAxiosError } from 'axios';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import dayjs from 'dayjs';
import { attendanceApi, iamDirectoryApi, type DailyAttendance, type Shift, type TimesheetDispute, type TimesheetReview } from '../api/operationsApi';
import { workSiteApi } from '../api/workSiteApi';
import { useAuth } from '../auth/AuthContext';
import { EmployeePicker, EmployeeSelect, OperationCard, OperationHeader, TenantPicker, useEmployeeLabel } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { QueryError } from '../components/QueryError';
import { ManualPunchTab } from './ManualPunchTab';
import { FraudSuspectTab } from './FraudSuspectTab';
import { PunchAnomalyTab } from './PunchAnomalyTab';
import { SiteChannelsTab } from './SiteChannelsTab';
import { QrPunchForm } from './QrPunchForm';
import { FEATURES } from '../config/features';

import { useCompanyState } from '../hooks/useCompany';
import { useResponsiveDrawerSize } from '../hooks/useResponsiveDrawerSize';
import { PERMISSIONS } from '../constants/permissions';
import { punchDirectionLabel, punchSourceLabel, shiftModeLabel, statusLabel } from '../constants/labels';
import { dateTimeFormatter } from '../lib/format';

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
	const [editShift, setEditShift] = useState<Shift>();
	const [shiftForm] = Form.useForm();
	const client = useQueryClient();
	const [group, setGroup] = useState<string>(user?.employeeId ? 'mine' : 'manage');
	const [inner, setInner] = useState<Record<string, string>>({});
	/** Nhảy từ dòng bất thường sang tab Nhập tay với đúng nhân viên và ngày. */
	function jumpToAdjust(targetEmployeeId: string, workDate: string) { setEmployeeId(targetEmployeeId); setFrom(workDate); setTo(workDate); setGroup('config'); setInner(v => ({ ...v, config: 'adjust' })); }
	const shifts = useQuery({ queryKey: ['attendance-shifts', tenantId], queryFn: () => attendanceApi.shifts(tenantId!), enabled: !!tenantId });
	const sites = useQuery({ queryKey: ['attendance-sites', tenantId], queryFn: () => workSiteApi.listWorkSites(tenantId), enabled: !!tenantId && hasPermission(PERMISSIONS.WORKSITE_READ) });
	const schedules = useQuery({ queryKey: ['attendance-schedules', tenantId, employeeId, from, to], queryFn: () => attendanceApi.schedules(tenantId!, employeeId!, from, to), enabled: !!tenantId && !!employeeId });
	const punches = useQuery({ queryKey: ['attendance-punches', tenantId, employeeId, from, to], queryFn: () => attendanceApi.punches(tenantId!, employeeId!, from, to), enabled: !!tenantId && !!employeeId });
	const employeeLabel = useEmployeeLabel(tenantId);
	const actorIds = [...new Set((punches.data ?? []).map(p => p.actorUserId).filter((id): id is string => !!id))];
	const actorEmployees = useQuery({ queryKey: ['attendance-actors', actorIds.join(',')], queryFn: () => iamDirectoryApi.employeesOfUsers(actorIds), enabled: actorIds.length > 0 });
	const actorName = (p: { actorUserId: string | null; employeeId: string }) => {
		if (!p.actorUserId) return 'Thiết bị / hệ thống';
		const actorEmployee = actorEmployees.data?.[p.actorUserId];
		if (actorEmployee === p.employeeId) return 'Tự chấm';
		return actorEmployee ? employeeLabel(actorEmployee) : 'Tài khoản không gắn nhân viên';
	};
	const siteName = (id: string) => sites.data?.find(site => site.id === id)?.name ?? '—';
	const explanations = useQuery({ queryKey: ['attendance-explanations', tenantId, from, to], queryFn: () => attendanceApi.explanations(tenantId!, from, to), enabled: !!tenantId });
	async function run(task: () => Promise<unknown>, success: string) {
		setBusy(true);
		try { await task(); message.success(success); await client.invalidateQueries({ predicate: query => String(query.queryKey[0]).startsWith('attendance-') }); }
		catch (error) { message.error(getApiErrorMessage(error)); }
		finally { setBusy(false); }
	}
	/** Chấm công trên web: không kiểm tra khoảng cách; chọn nhân viên khác là chấm hộ, người thao tác được ghi lại. */
	async function punch(direction: 'IN' | 'OUT', proxyEmployeeId?: string) {
		setBusy(true);
		try {
			await attendanceApi.webPunch(tenantId!, { employeeId: proxyEmployeeId, direction, eventId: crypto.randomUUID() });
			message.success(proxyEmployeeId ? 'Đã chấm công hộ' : 'Đã ghi nhận chấm công');
			await client.invalidateQueries({ queryKey: ['attendance-punches'] });
		} catch (error) { message.error(getApiErrorMessage(error)); }
		finally { setBusy(false); }
	}
	return <>
		<OperationHeader eyebrow="THỜI GIAN LÀM VIỆC" title="Chấm công & lịch ca" description="Theo dõi lịch làm việc, điểm danh, giải trình và bảng công tháng." />
		<Flex gap={16} wrap align="end" style={{ marginBottom: 20 }}><TenantPicker value={tenantId} onChange={id => { setTenantId(id); setEmployeeId(undefined); }} options={options.tenantOptions} error={options.error} /><EmployeePicker tenantId={tenantId} value={employeeId} onChange={setEmployeeId} employees={options.employees} selfEmployeeId={options.selfEmployeeId} /><Space orientation="vertical"><span>Từ ngày</span><Input type="date" value={from} onChange={e => setFrom(e.target.value)} /></Space><Space orientation="vertical"><span>Đến ngày</span><Input type="date" value={to} onChange={e => setTo(e.target.value)} /></Space></Flex>
		{!tenantId ? <Alert type="info" showIcon title="Chọn công ty để xem dữ liệu chấm công." /> : <GroupedTabs group={group} onGroup={setGroup} inner={inner} onInner={(g, k) => setInner(v => ({ ...v, [g]: k }))} items={[
			{ key: 'punches', label: 'Điểm danh', children: <OperationCard title="Lượt chấm công"><QueryError error={punches.error} retry={() => punches.refetch()} /><QueryError error={sites.error} retry={() => sites.refetch()} />{((hasPermission(PERMISSIONS.ATTENDANCE_PUNCH) && user?.employeeId) || hasPermission(PERMISSIONS.ATTENDANCE_ADJUST)) && <Form layout="inline" style={{ marginBottom: 16, rowGap: 8 }} onFinish={values => punch(values.direction, values.proxyEmployeeId)}><Form.Item noStyle shouldUpdate={(a, b) => a.proxyEmployeeId !== b.proxyEmployeeId}>{({ getFieldValue }) => getFieldValue('proxyEmployeeId') && <Alert type="warning" showIcon style={{ width: '100%', marginBottom: 12 }} title={`Bạn đang chấm công cho ${employeeLabel(getFieldValue('proxyEmployeeId'))}. Thao tác được ghi lại dưới tên bạn.`} />}</Form.Item>{hasPermission(PERMISSIONS.ATTENDANCE_ADJUST) && <Form.Item name="proxyEmployeeId" label="Chấm công cho"><EmployeeSelect tenantId={tenantId} placeholder={user?.employeeId ? 'Chính tôi (mặc định)' : 'Chọn nhân viên'} /></Form.Item>}<Form.Item name="direction" initialValue="IN"><Select style={{ width: 110 }} options={[{ value: 'IN', label: 'Vào' }, { value: 'OUT', label: 'Ra' }]} /></Form.Item><Button htmlType="submit" type="primary" loading={busy}>Chấm công</Button></Form>}{FEATURES.qrScan && hasPermission(PERMISSIONS.ATTENDANCE_PUNCH) && user?.employeeId && <QrPunchForm tenantId={tenantId} />}{!employeeId ? <Alert type="info" title="Chọn nhân viên để xem lượt chấm công." /> : <Table rowKey="id" dataSource={punches.data ?? []} columns={[{ title: 'Thời gian', dataIndex: 'occurredAt', render: (v: string) => dateTimeFormatter.format(v) }, { title: 'Chiều', dataIndex: 'direction', render: v => <Tag>{punchDirectionLabel(v)}</Tag> }, { title: 'Nguồn', dataIndex: 'source', render: v => punchSourceLabel(v) }, { title: 'Địa điểm', dataIndex: 'workSiteId', render: v => siteName(v) }, { title: 'Người chấm', render: (_, p) => actorName(p) }]} scroll={{ x: 800 }} pagination={{ pageSize: 10 }} />}</OperationCard> },
			{ key: 'schedules', label: 'Lịch ca', children: <OperationCard title="Lịch phân ca"><QueryError error={schedules.error} retry={() => schedules.refetch()} />{hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE) && <Form layout="inline" style={{ marginBottom: 16 }} onFinish={values => run(() => attendanceApi.createSchedule(tenantId, { employeeId: employeeId!, from: values.range[0].format('YYYY-MM-DD'), to: values.range[1].format('YYYY-MM-DD'), shiftPatternIds: values.shiftPatternIds }), 'Đã phân ca')}><Form.Item name="range" label="Khoảng ngày" rules={[{ required: true }]}><DatePicker.RangePicker format="DD/MM/YYYY" /></Form.Item><Form.Item name="shiftPatternIds" label="Ca luân phiên" rules={[{ required: true }]}><Select mode="multiple" style={{ minWidth: 240 }} options={(shifts.data ?? []).map(s => ({ value: s.id, label: `${s.code} · ${s.name}` }))} /></Form.Item><Button type="primary" htmlType="submit" disabled={!employeeId} loading={busy}>Phân ca</Button></Form>}{employeeId ? <Table rowKey="id" dataSource={schedules.data ?? []} columns={[{ title: 'Ngày', dataIndex: 'workDate' }, { title: 'Ca', render: (_, row) => shifts.data?.find(s => s.id === row.shiftPatternId)?.name ?? 'Ca làm việc' }, { title: 'Địa điểm', render: (_, row) => siteName(row.workSiteId) }]} /> : <Alert type="info" title="Chọn nhân viên để xem lịch ca." />}</OperationCard> },
			{ key: 'shifts', label: 'Mẫu ca', children: <OperationCard title="Mẫu ca làm việc"><QueryError error={shifts.error} retry={() => shifts.refetch()} />{hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE) && <Form layout="inline" style={{ marginBottom: 16 }} onFinish={values => run(() => attendanceApi.createShift(tenantId, values), 'Đã tạo ca')}><Form.Item name="code" label="Mã" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="name" label="Tên" rules={[{ required: true }]}><Input /></Form.Item><Form.Item name="mode" label="Loại" rules={[{ required: true }]}><Select style={{ width: 130 }} options={[{ value: 'FIXED', label: 'Cố định' }, { value: 'ROTATING', label: 'Luân phiên' }]} /></Form.Item><Form.Item name="shiftStart" label="Bắt đầu" rules={[{ required: true }]}><Input type="time" /></Form.Item><Form.Item name="shiftEnd" label="Kết thúc" rules={[{ required: true }]}><Input type="time" /></Form.Item><Form.Item name="breakMinutes" label="Nghỉ giữa ca (phút)"><InputNumber min={0} max={240} /></Form.Item><Form.Item name="toleranceMinutes" label="Cho phép muộn/sớm (phút)"><InputNumber min={0} max={120} /></Form.Item><Button type="primary" htmlType="submit" loading={busy}>Tạo ca</Button></Form>}<Table rowKey="id" dataSource={shifts.data ?? []} columns={[{ title: 'Mã', dataIndex: 'code' }, { title: 'Tên', dataIndex: 'name' }, { title: 'Loại', dataIndex: 'mode', render: (v: string) => shiftModeLabel(v) }, { title: 'Bắt đầu', dataIndex: 'shiftStart' }, { title: 'Kết thúc', dataIndex: 'shiftEnd' }, { title: 'Nghỉ (phút)', dataIndex: 'breakMinutes' }, { title: 'Cho phép (phút)', dataIndex: 'toleranceMinutes' }, { title: 'Trạng thái', dataIndex: 'active', render: (v: boolean) => <Tag color={v ? 'success' : 'default'}>{v ? 'Đang dùng' : 'Ngừng dùng'}</Tag> }, ...(hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE) ? [{ title: '', render: (_: unknown, row: Shift) => <Space><Button size="small" onClick={() => { setEditShift(row); shiftForm.setFieldsValue(row); }}>Sửa</Button><Button size="small" onClick={() => run(() => attendanceApi.setShiftActive(tenantId!, row.id, !row.active), row.active ? 'Đã ngừng dùng ca' : 'Đã dùng lại ca')}>{row.active ? 'Ngừng dùng' : 'Dùng lại'}</Button></Space> }] : [])]} /><Modal title={editShift ? `Sửa ca ${editShift.code}` : ''} open={!!editShift} onCancel={() => setEditShift(undefined)} onOk={() => shiftForm.submit()} okText="Lưu" cancelText="Hủy" confirmLoading={busy} destroyOnHidden><Form form={shiftForm} layout="vertical" onFinish={async values => { if (!editShift) return; await run(() => attendanceApi.updateShift(tenantId!, editShift.id, { ...values, code: editShift.code, mode: editShift.mode }), 'Đã lưu ca'); setEditShift(undefined); }}><Form.Item name="name" label="Tên" rules={[{ required: true, whitespace: true }]}><Input /></Form.Item><Flex gap={12}><Form.Item name="shiftStart" label="Bắt đầu" rules={[{ required: true }]}><Input type="time" /></Form.Item><Form.Item name="shiftEnd" label="Kết thúc" rules={[{ required: true }]}><Input type="time" /></Form.Item></Flex><Flex gap={12}><Form.Item name="breakMinutes" label="Nghỉ giữa ca (phút)"><InputNumber min={0} max={240} /></Form.Item><Form.Item name="toleranceMinutes" label="Cho phép muộn/sớm (phút)"><InputNumber min={0} max={120} /></Form.Item></Flex><Alert type="info" showIcon title="Mã và loại ca không đổi được sau khi tạo." /></Form></Modal></OperationCard> },
			...(hasPermission(PERMISSIONS.ATTENDANCE_AUDIT) ? [{ key: 'anomalies', label: 'Tín hiệu bất thường', children: <PunchAnomalyTab tenantId={tenantId} from={from} to={to} siteName={siteName} /> }] : []),
			...(hasPermission(PERMISSIONS.ATTENDANCE_AUDIT) ? [{ key: 'fraud', label: 'Nghi vấn chấm hộ', children: <FraudSuspectTab tenantId={tenantId} canDetect={hasPermission(PERMISSIONS.GRAPH_FRAUD_DETECT)} /> }] : []),
			...(hasPermission(PERMISSIONS.ATTENDANCE_ADJUST) ? [{ key: 'adjust', label: 'Nhập tay chấm công', children: <ManualPunchTab tenantId={tenantId} employeeId={employeeId} from={from} to={to} /> }] : []),
			...(hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE) ? [{ key: 'channels', label: FEATURES.kioskQr ? 'Wifi & Kiosk QR' : 'Wifi chấm công', children: <SiteChannelsTab tenantId={tenantId} /> }] : []),
			{ key: 'review', label: 'Duyệt công', children: <ReviewTab tenantId={tenantId} /> },
			{ key: 'daily', label: 'Công ngày', children: <DailyTab tenantId={tenantId} employeeId={employeeId} from={from} to={to} onAdjust={hasPermission(PERMISSIONS.ATTENDANCE_ADJUST) ? jumpToAdjust : undefined} /> },
			{ key: 'explanations', label: 'Giải trình', children: <OperationCard title="Giải trình chấm công"><QueryError error={explanations.error} retry={() => explanations.refetch()} />{hasPermission(PERMISSIONS.ATTENDANCE_PUNCH) && <Form layout="inline" style={{ marginBottom: 16 }} onFinish={values => run(() => attendanceApi.explain(tenantId, { workDate: values.workDate.format('YYYY-MM-DD'), reason: values.reason, employeeId: values.employeeId }), 'Đã gửi giải trình')}>{hasPermission(PERMISSIONS.ATTENDANCE_EXPLAIN_ON_BEHALF) && <Form.Item name="employeeId" label="Giải trình cho"><EmployeeSelect tenantId={tenantId} placeholder={user?.employeeId ? 'Chính tôi (mặc định)' : 'Chọn nhân viên'} /></Form.Item>}<Form.Item name="workDate" label="Ngày" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item><Form.Item name="reason" label="Lý do" rules={[{ required: true }]}><Input style={{ minWidth: 280 }} /></Form.Item><Button htmlType="submit" type="primary" loading={busy}>Gửi duyệt</Button></Form>}<Table rowKey="id" dataSource={explanations.data ?? []} columns={[{ title: 'Nhân viên', dataIndex: 'employeeId', render: (v: string) => employeeLabel(v) }, { title: 'Ngày', dataIndex: 'workDate' }, { title: 'Lý do', dataIndex: 'reason' }, { title: 'Trạng thái', dataIndex: 'status', render: (v: string) => statusLabel(v) }]} scroll={{ x: 680 }} /></OperationCard> },
			...(hasPermission(PERMISSIONS.ATTENDANCE_CLOSE) ? [{ key: 'closure', label: 'Chốt công', children: <MonthClosure tenantId={tenantId} /> }] : []),
		]} />}
	</>;
}
const ANOMALY_LABEL: Record<string, string> = {
	MISSING_IN: 'Thiếu giờ vào', MISSING_OUT: 'Thiếu giờ ra', ABSENT_NO_LEAVE: 'Vắng không phép',
	OT_WITHOUT_REQUEST: 'Làm thêm không có đơn', LOW_HOURS: 'Thiếu giờ làm',
};
const hours = (minutes: number) => minutes ? `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}` : '—';
const time = (value: string | null) => value ? new Date(value).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—';

const TAB_GROUPS = [
	{ key: 'mine', label: 'Của tôi', tabs: ['punches', 'schedules', 'explanations'] },
	{ key: 'manage', label: 'Quản lý', tabs: ['review', 'daily', 'closure'] },
	{ key: 'config', label: 'Cấu hình', tabs: ['shifts', 'channels', 'adjust'] },
];

/** Gom các tab chấm công thành ba cụm theo việc: của tôi, quản lý, cấu hình; chỉ hiện cụm có tab được phép. */
function GroupedTabs({ items, group, onGroup, inner, onInner }: { items: NonNullable<TabsProps['items']>; group: string; onGroup: (key: string) => void; inner: Record<string, string>; onInner: (group: string, key: string) => void }) {
	const groups = TAB_GROUPS.map(g => ({ ...g, sub: items.filter(i => g.tabs.includes(i.key)) })).filter(g => g.sub.length > 0);
	const active = groups.some(g => g.key === group) ? group : groups[0]?.key;
	return <Tabs type="card" activeKey={active} onChange={onGroup} items={groups.map(g => ({
		key: g.key, label: g.label,
		children: <Tabs activeKey={inner[g.key] ?? g.sub[0].key} onChange={key => onInner(g.key, key)} items={g.sub} />,
	}))} />;
}

function DailyTab({ tenantId, employeeId, from, to, onAdjust }: { tenantId: string; employeeId?: string; from: string; to: string; onAdjust?: (employeeId: string, workDate: string) => void }) {
	const { hasPermission } = useAuth(); const client = useQueryClient();
	const daily = useQuery({ queryKey: ['attendance-daily', tenantId, employeeId, from, to], queryFn: () => attendanceApi.daily(tenantId, employeeId!, from, to), enabled: !!employeeId });
	const canSeeCompany = hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE) || hasPermission(PERMISSIONS.ATTENDANCE_CLOSE);
	const anomalies = useQuery({ queryKey: ['attendance-anomalies', tenantId, from, to], queryFn: () => attendanceApi.anomalies(tenantId, from, to), enabled: canSeeCompany });
	const recalc = useMutation({ mutationFn: () => attendanceApi.recalculate(tenantId, { from, to, employeeId }),
		onSuccess: r => { message.success(`Đã tính lại ${r.days} ngày${r.skippedClosedDays ? `, bỏ qua ${r.skippedClosedDays} ngày đã chốt` : ''}`); client.invalidateQueries({ predicate: q => String(q.queryKey[0]).startsWith('attendance-') }); },
		onError: e => message.error(getApiErrorMessage(e)) });
	const columns = [
		{ title: 'Ngày', dataIndex: 'workDate', fixed: 'left' as const },
		{ title: 'Nhân viên', fixed: 'left' as const, render: (_: unknown, r: DailyAttendance) => r.employeeCode ? `${r.employeeCode} — ${r.employeeName}` : 'Nhân viên chưa có thông tin' },
		{ title: 'Công', render: (_: unknown, r: DailyAttendance) => <Tag color={r.workCode === 'X' ? 'green' : r.workCode === 'V' ? 'red' : 'default'}>{r.workCode || r.status}</Tag> },
		{ title: 'Vào / Ra', render: (_: unknown, r: DailyAttendance) => `${time(r.firstIn)} – ${time(r.lastOut)}` },
		{ title: 'Giờ làm', render: (_: unknown, r: DailyAttendance) => hours(r.workedMinutes) },
		{ title: 'Muộn / Sớm', render: (_: unknown, r: DailyAttendance) => `${r.lateMinutes}′ / ${r.earlyMinutes}′` },
		{ title: 'OT', render: (_: unknown, r: DailyAttendance) => { const total = r.otWeekdayMinutes + r.otRestMinutes + r.otHolidayMinutes; return total ? <Tooltip title={`Ngày thường ${hours(r.otWeekdayMinutes)} · Ngày nghỉ ${hours(r.otRestMinutes)} · Ngày lễ ${hours(r.otHolidayMinutes)}`}><span>{hours(total)}</span></Tooltip> : '—'; } },
		{ title: 'Đêm', render: (_: unknown, r: DailyAttendance) => hours(r.nightMinutes) },
		{ title: 'Bất thường', render: (_: unknown, r: DailyAttendance) => r.anomalies.map(a => <Tag key={a} color="orange">{ANOMALY_LABEL[a] ?? a}</Tag>) },
	];
	return <Flex vertical gap={16}>
		<OperationCard title="Công ngày của nhân viên">
			<Flex justify="space-between" align="center" style={{ marginBottom: 12 }} wrap gap={8}>
				<span>Công ngày được tính tự động từ ca, log chấm công và đơn đã duyệt; không sửa trực tiếp.</span>
				{hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE) && <Button onClick={() => recalc.mutate()} loading={recalc.isPending}>Tính lại khoảng đã chọn</Button>}
			</Flex>
			{!employeeId ? <Alert type="info" showIcon title="Chọn nhân viên để xem công ngày." /> : <><QueryError error={daily.error} retry={() => daily.refetch()} /><Table rowKey="workDate" size="small" dataSource={daily.data ?? []} columns={columns} scroll={{ x: 900 }} pagination={{ pageSize: 31 }} /></>}
		</OperationCard>
		{canSeeCompany && <OperationCard title="Bất thường cần xử lý">
			<QueryError error={anomalies.error} retry={() => anomalies.refetch()} />
			<Table rowKey={r => `${r.employeeId}-${r.workDate}`} size="small" loading={anomalies.isLoading} dataSource={[...(anomalies.data ?? [])].sort((a, b) => a.workDate.localeCompare(b.workDate))} columns={onAdjust ? [...columns, { title: 'Xử lý', fixed: 'right' as const, render: (_: unknown, r: DailyAttendance) => <Button size="small" onClick={() => onAdjust(r.employeeId, r.workDate)}>Nhập tay</Button> }] : columns} scroll={{ x: 900 }} pagination={{ pageSize: 20 }} />
		</OperationCard>}
	</Flex>;
}
const REVIEW_STATUS: Record<string, { label: string; color: string }> = {
	PENDING_TEAM: { label: 'Chờ tổ trưởng', color: 'gold' }, TEAM_CONFIRMED: { label: 'Chờ quản lý', color: 'blue' }, MANAGER_CONFIRMED: { label: 'Đã đủ hai cấp', color: 'green' },
};

/** Luồng xác nhận bảng công: tổ trưởng → quản lý → HR chốt tháng; kèm khiếu nại của nhân viên. */
function ReviewTab({ tenantId }: { tenantId: string }) {
	const { hasPermission, user } = useAuth(); const client = useQueryClient();
	const [period, setPeriod] = useState(dayjs().subtract(1, 'month'));
	const year = period.year(), month = period.month() + 1;
	const [unit, setUnit] = useState<TimesheetReview>();
	const [action, setAction] = useState<{ review: TimesheetReview; kind: 'team-confirm' | 'manager-confirm' | 'return' }>();
	const [resolving, setResolving] = useState<TimesheetDispute>();
	const [form] = Form.useForm(); const [resolveForm] = Form.useForm(); const [disputeForm] = Form.useForm();
	const drawerSize = useResponsiveDrawerSize('wide');
	const reviews = useQuery({ queryKey: ['attendance-reviews', tenantId, year, month], queryFn: () => attendanceApi.reviews(tenantId, year, month) });
	const disputes = useQuery({ queryKey: ['attendance-disputes', tenantId, year, month], queryFn: () => attendanceApi.disputes(tenantId, year, month) });
	const sheet = useQuery({ queryKey: ['attendance-review-sheet', tenantId, unit?.orgUnitId, year, month], queryFn: () => attendanceApi.reviewTimesheet(tenantId, unit!.orgUnitId, year, month), enabled: !!unit });
	const refresh = () => client.invalidateQueries({ predicate: q => String(q.queryKey[0]).startsWith('attendance-') });
	const run = useMutation({
		mutationFn: (v: { reason?: string }) => attendanceApi.reviewAction(tenantId, action!.review.orgUnitId, year, month, action!.kind,
			action!.kind === 'return' ? { reason: v.reason } : { onBehalfReason: v.reason }),
		onSuccess: () => { message.success('Đã cập nhật'); setAction(undefined); form.resetFields(); refresh(); }, onError: e => message.error(getApiErrorMessage(e)),
	});
	const resolve = useMutation({
		mutationFn: (v: { outcome: 'ACCEPTED' | 'REJECTED'; note: string }) => attendanceApi.resolveDispute(tenantId, resolving!.id, v),
		onSuccess: () => { message.success('Đã xử lý khiếu nại'); setResolving(undefined); resolveForm.resetFields(); refresh(); }, onError: e => message.error(getApiErrorMessage(e)),
	});
	const submitDispute = useMutation({
		mutationFn: (v: { workDate: dayjs.Dayjs; reason: string }) => attendanceApi.dispute(tenantId, { workDate: v.workDate.format('YYYY-MM-DD'), reason: v.reason }),
		onSuccess: () => { message.success('Đã gửi khiếu nại'); disputeForm.resetFields(); refresh(); }, onError: e => message.error(getApiErrorMessage(e)),
	});
	const hr = hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE);
	return <Flex vertical gap={16}>
		<OperationCard title="Xác nhận bảng công theo đơn vị">
			<Flex gap={12} align="center" wrap style={{ marginBottom: 12 }}>
				<DatePicker picker="month" format="MM/YYYY" allowClear={false} value={period} onChange={d => d && setPeriod(d)} />
				<span>Tổ trưởng xác nhận → hết hạn khiếu nại → quản lý xác nhận → HR chốt tháng. Còn bất thường hoặc khiếu nại mở thì không xác nhận được.</span>
			</Flex>
			<QueryError error={reviews.error} retry={() => reviews.refetch()} />
			<Table<TimesheetReview> rowKey="orgUnitId" size="small" loading={reviews.isLoading} dataSource={reviews.data ?? []} scroll={{ x: 900 }} columns={[
				{ title: 'Đơn vị', render: (_, r) => r.orgUnitName ?? 'Đơn vị không xác định' },
				{ title: 'Trạng thái', render: (_, r) => <Tag color={REVIEW_STATUS[r.status].color}>{REVIEW_STATUS[r.status].label}</Tag> },
				{ title: 'Nhân viên', dataIndex: 'memberCount', align: 'right' },
				{ title: 'Bất thường', align: 'right', render: (_, r) => r.anomalyCount ? <Tag color="orange">{r.anomalyCount}</Tag> : 0 },
				{ title: 'Khiếu nại mở', align: 'right', render: (_, r) => r.openDisputes ? <Tag color="red">{r.openDisputes}</Tag> : 0 },
				{ title: 'Hạn khiếu nại', render: (_, r) => r.disputeUntil && r.status === 'TEAM_CONFIRMED' ? dateTimeFormatter.format(new Date(r.disputeUntil)) : '—' },
				{ title: 'Ghi chú', render: (_, r) => r.returnReason ? <Tag>Trả về: {r.returnReason}</Tag> : null },
				{ title: '', render: (_, r) => <Space wrap>
					<Button size="small" onClick={() => setUnit(r)}>Xem bảng công</Button>
					{r.canTeamConfirm && <Button size="small" type="primary" onClick={() => setAction({ review: r, kind: 'team-confirm' })}>Xác nhận (tổ trưởng)</Button>}
					{r.canManagerConfirm && <Button size="small" type="primary" onClick={() => setAction({ review: r, kind: 'manager-confirm' })}>Xác nhận (quản lý)</Button>}
					{r.status !== 'PENDING_TEAM' && <Button size="small" danger onClick={() => setAction({ review: r, kind: 'return' })}>Trả về</Button>}
				</Space> },
			]} />
		</OperationCard>
		<OperationCard title="Khiếu nại công">
			{hasPermission(PERMISSIONS.ATTENDANCE_PUNCH) && user?.employeeId && <Form form={disputeForm} layout="inline" style={{ marginBottom: 16 }} onFinish={submitDispute.mutate}>
				<Form.Item name="workDate" label="Ngày công" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
				<Form.Item name="reason" label="Lý do" rules={[{ required: true }]}><Input style={{ minWidth: 300 }} /></Form.Item>
				<Button htmlType="submit" loading={submitDispute.isPending}>Gửi khiếu nại</Button>
			</Form>}
			<QueryError error={disputes.error} retry={() => disputes.refetch()} />
			<Table<TimesheetDispute> rowKey="id" size="small" loading={disputes.isLoading} dataSource={disputes.data ?? []} scroll={{ x: 760 }} columns={[
				{ title: 'Ngày', dataIndex: 'workDate' }, { title: 'Nhân viên', render: (_, d) => d.employeeCode ? `${d.employeeCode} — ${d.employeeName}` : d.employeeId },
				{ title: 'Lý do', dataIndex: 'reason' },
				{ title: 'Trạng thái', render: (_, d) => <Tag color={d.status === 'OPEN' ? 'gold' : d.status === 'ACCEPTED' ? 'green' : 'default'}>{d.status === 'OPEN' ? 'Đang mở' : d.status === 'ACCEPTED' ? 'Chấp nhận' : 'Từ chối'}</Tag> },
				{ title: 'Phản hồi', dataIndex: 'resolutionNote' },
				{ title: '', render: (_, d) => d.status === 'OPEN' && (hasPermission(PERMISSIONS.ATTENDANCE_CONFIRM) || hr) && <Button size="small" onClick={() => setResolving(d)}>Xử lý</Button> },
			]} />
		</OperationCard>
		<Drawer open={!!unit} onClose={() => setUnit(undefined)} size={drawerSize} title={`Bảng công ${unit?.orgUnitName ?? ''} — ${String(month).padStart(2, '0')}/${year}`}>
			<QueryError error={sheet.error} retry={() => sheet.refetch()} />
			<Table<DailyAttendance> rowKey={r => `${r.employeeId}-${r.workDate}`} size="small" loading={sheet.isLoading} dataSource={sheet.data ?? []} pagination={{ pageSize: 31 }} scroll={{ x: 'max-content' }} columns={[
				{ title: 'Ngày', dataIndex: 'workDate' }, { title: 'Nhân viên', render: (_, r) => `${r.employeeCode ?? ''} ${r.employeeName ?? ''}` },
				{ title: 'Công', render: (_, r) => <Tag>{r.workCode || r.status}</Tag> }, { title: 'Giờ làm', render: (_, r) => hours(r.workedMinutes) },
				{ title: 'Muộn / Sớm', render: (_, r) => `${r.lateMinutes}′ / ${r.earlyMinutes}′` },
				{ title: 'OT', render: (_, r) => hours(r.otWeekdayMinutes + r.otRestMinutes + r.otHolidayMinutes) },
				{ title: 'Bất thường', render: (_, r) => r.anomalies.map(a => <Tag key={a} color="orange">{ANOMALY_LABEL[a] ?? a}</Tag>) },
			]} />
		</Drawer>
		<Modal open={!!action} onCancel={() => setAction(undefined)} onOk={() => form.submit()} confirmLoading={run.isPending}
			title={action?.kind === 'return' ? 'Trả bảng công về tổ trưởng' : action?.kind === 'team-confirm' ? 'Xác nhận cấp tổ trưởng' : 'Xác nhận cấp quản lý'}>
			<Form form={form} layout="vertical" onFinish={run.mutate}>
				{action?.kind === 'return' ? <Form.Item name="reason" label="Lý do trả về" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item>
					: hr ? <Form.Item name="reason" label="Lý do xác nhận thay (chỉ cần khi bạn không phải trưởng đơn vị tương ứng)"><Input /></Form.Item>
						: <p>Xác nhận bảng công đơn vị này cho kỳ {String(month).padStart(2, '0')}/{year}?</p>}
			</Form>
		</Modal>
		<Modal open={!!resolving} onCancel={() => setResolving(undefined)} onOk={() => resolveForm.submit()} confirmLoading={resolve.isPending} title="Xử lý khiếu nại">
			<p>{resolving?.workDate}: {resolving?.reason}</p>
			<Form form={resolveForm} layout="vertical" onFinish={resolve.mutate} initialValues={{ outcome: 'REJECTED' }}>
				<Form.Item name="outcome" label="Kết quả"><Select options={[{ value: 'ACCEPTED', label: 'Chấp nhận (cần chỉnh dữ liệu, hủy xác nhận hiện có)' }, { value: 'REJECTED', label: 'Từ chối (dữ liệu đúng)' }]} /></Form.Item>
				<Form.Item name="note" label="Phản hồi cho nhân viên" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item>
			</Form>
		</Modal>
	</Flex>;
}
function MonthClosure({ tenantId }: { tenantId: string }) {
	const employeeLabel = useEmployeeLabel(tenantId);
	const [month, setMonth] = useState(currentMonth);
	const [busy, setBusy] = useState(false);
	const [showLines, setShowLines] = useState(false);
	const [yearNumber, monthNumber] = month.split('-').map(Number);
	const lines = useQuery({ queryKey: ['attendance-month-lines', tenantId, month], queryFn: () => attendanceApi.monthLines(tenantId, yearNumber, monthNumber), enabled: showLines });
	/** Hỏi xác nhận kèm số bất thường còn lại của tháng, để người chốt biết mình đang bỏ qua bao nhiêu. */
	async function askClose() {
		const from = `${month}-01`, to = dayjs(from).endOf('month').format('YYYY-MM-DD');
		let count: number | undefined;
		try { count = (await attendanceApi.anomalies(tenantId, from, to)).length; } catch { /* không đếm được thì vẫn cho xác nhận */ }
		Modal.confirm({
			title: `Chốt bảng công ${String(monthNumber).padStart(2, '0')}/${yearNumber}?`,
			content: `${count ? `${count} bất thường chưa xử lý: lượt Vào/Ra trùng lấy Vào đầu – Ra cuối, còn thiếu giờ vào/ra mà chưa có giải trình được duyệt sẽ chặn chốt. ` : ''}Sau khi chốt, dữ liệu không chỉnh trực tiếp được nữa và mới chạy được kỳ lương.`,
			okText: 'Chốt bảng công', cancelText: 'Hủy', onOk: close,
		});
	}
	async function close() { setBusy(true); try { await attendanceApi.closeMonth(tenantId, yearNumber, monthNumber); message.success('Đã chốt bảng công'); setShowLines(true); await lines.refetch(); } catch (error) { message.error(getApiErrorMessage(error)); } finally { setBusy(false); } }
	return <OperationCard title="Bảng công tháng"><Flex gap={12} wrap style={{ marginBottom: 16 }}><Input type="month" value={month} onChange={e => { setMonth(e.target.value); setShowLines(false); }} style={{ width: 170 }} /><Button onClick={() => setShowLines(true)}>Xem bảng công</Button><Button type="primary" loading={busy} onClick={askClose}>Chốt tháng</Button></Flex>{isAxiosError(lines.error) && lines.error.response?.status === 404 ? <Alert type="info" showIcon style={{ marginBottom: 16 }} title="Tháng này chưa chốt công nên chưa có bảng công tháng. Bấm Chốt tháng khi đã sẵn sàng." /> : <QueryError error={lines.error} retry={() => lines.refetch()} />}{showLines && <Table rowKey="id" dataSource={lines.data ?? []} columns={[{ title: 'Nhân viên', dataIndex: 'employeeId', render: (id: string) => employeeLabel(id) }, { title: 'Phút làm', dataIndex: 'workedMinutes' }, { title: 'Ngày có mặt', dataIndex: 'daysPresent' }, { title: 'Ngày giải trình', dataIndex: 'explanationDays' }]} />}</OperationCard>;
}
