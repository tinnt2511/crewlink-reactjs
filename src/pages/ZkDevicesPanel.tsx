import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, DatePicker, Flex, Form, Input, Popconfirm, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { zkApi } from '../api/operationsApi';
import { employeeApi } from '../api/employeeApi';
import { workSiteApi } from '../api/workSiteApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { PERMISSIONS } from '../constants/permissions';
import { OperationCard } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import type { ZkDevice, ZkEvent, ZkPin } from '../types/api';

const RESULT: Record<string, { label: string; color: string }> = { ACCEPTED: { label: 'Đã nhận', color: 'green' }, UNMATCHED: { label: 'Chưa gắn PIN', color: 'gold' }, REJECTED: { label: 'Bị từ chối', color: 'red' } };
const dateTimeFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' });

/** Quản trị máy chấm công ZKTeco (giao thức push ADMS): đăng ký máy, gắn PIN với nhân viên và xử lý log chưa khớp. */
export function ZkDevicesPanel({ tenantId }: { tenantId: string }) {
	const { hasPermission } = useAuth(); const { message } = App.useApp(); const client = useQueryClient();
	const canManage = hasPermission(PERMISSIONS.INTEGRATION_MANAGE), canIngest = hasPermission(PERMISSIONS.INTEGRATION_INGEST);
	const [range, setRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().subtract(7, 'day'), dayjs()]);
	const [result, setResult] = useState<string>();
	const from = range[0].format('YYYY-MM-DD'), to = range[1].format('YYYY-MM-DD');
	const devices = useQuery({ queryKey: ['zk-devices', tenantId], queryFn: () => zkApi.devices(tenantId), enabled: canManage });
	const pins = useQuery({ queryKey: ['zk-pins', tenantId], queryFn: () => zkApi.pins(tenantId), enabled: canIngest });
	const events = useQuery({ queryKey: ['zk-events', tenantId, from, to, result], queryFn: () => zkApi.events(tenantId, from, to, result), enabled: canIngest });
	const sites = useQuery({ queryKey: ['zk-sites', tenantId], queryFn: () => workSiteApi.listWorkSites(tenantId), enabled: canManage && hasPermission(PERMISSIONS.WORKSITE_READ) });
	const employees = useQuery({ queryKey: ['zk-employees', tenantId], queryFn: () => employeeApi.listEmployees({ tenantId }), enabled: canIngest });
	const refresh = () => client.invalidateQueries({ predicate: q => String(q.queryKey[0]).startsWith('zk-') });
	const fail = (e: unknown) => message.error(getApiErrorMessage(e));
	const create = useMutation({ mutationFn: (v: { serialNumber: string; name: string; workSiteId: string; directionMode: string; timezone?: string; allowedIps?: string }) => zkApi.createDevice(tenantId, v), onSuccess: () => { message.success('Đã đăng ký máy'); refresh(); }, onError: fail });
	const toggle = useMutation({ mutationFn: (d: ZkDevice) => zkApi.updateDevice(tenantId, d.id, { name: d.name, directionMode: d.directionMode, timezone: d.timezone ?? undefined, allowedIps: d.allowedIps ?? undefined, enabled: !d.enabled }), onSuccess: refresh, onError: fail });
	const mapPin = useMutation({ mutationFn: (v: { pin: string; employeeId: string }) => zkApi.mapPin(tenantId, v), onSuccess: () => { message.success('Đã gắn PIN'); refresh(); }, onError: fail });
	const unmap = useMutation({ mutationFn: (pin: string) => zkApi.unmapPin(tenantId, pin), onSuccess: refresh, onError: fail });
	const reprocess = useMutation({ mutationFn: () => zkApi.reprocess(tenantId), onSuccess: r => { message.success(`Đã nhận ${r.accepted} log vào chấm công`); refresh(); }, onError: fail });
	const employeeLabel = (id: string | null) => { const e = employees.data?.find(x => x.id === id); return e ? `${e.code} — ${e.fullName}` : id ?? '—'; };
	return <Flex vertical gap={16}>
		<Alert type="info" showIcon title="Cấu hình trên máy: Cloud Server / ADMS trỏ về địa chỉ và cổng của backend (HTTP). Máy chỉ được phục vụ khi số serial đã đăng ký, đang bật và đúng IP cho phép." />
		{canManage && <OperationCard title="Máy chấm công">
			<QueryError error={devices.error} retry={() => devices.refetch()} />
			<Table<ZkDevice> rowKey="id" size="small" loading={devices.isLoading} dataSource={devices.data ?? []} pagination={false} scroll={{ x: 820 }} columns={[
				{ title: 'Serial', dataIndex: 'serialNumber' }, { title: 'Tên', dataIndex: 'name' },
				{ title: 'Công trình', render: (_, d) => sites.data?.find(s => s.id === d.workSiteId)?.name ?? d.workSiteId },
				{ title: 'Chiều vào/ra', render: (_, d) => d.directionMode === 'STATUS' ? 'Theo mã máy' : 'Tự đảo chiều' },
				{ title: 'Kết nối', render: (_, d) => <Space orientation="vertical" size={0}><Tag color={d.online ? 'green' : 'red'}>{d.online ? 'Đang kết nối' : 'Mất kết nối'}</Tag><Typography.Text type="secondary" style={{ fontSize: 11 }}>{d.lastSeenAt ? dateTimeFormatter.format(new Date(d.lastSeenAt)) : 'Chưa từng kết nối'}</Typography.Text></Space> },
				{ title: 'IP cho phép', render: (_, d) => d.allowedIps ?? <Tag>Không giới hạn</Tag> },
				{ title: 'Bật', render: (_, d) => <Popconfirm title={d.enabled ? 'Tắt máy này?' : 'Bật lại máy?'} onConfirm={() => toggle.mutate(d)}><Switch checked={d.enabled} /></Popconfirm> },
			]} />
			<Form layout="inline" style={{ marginTop: 16, rowGap: 8 }} onFinish={create.mutate} initialValues={{ directionMode: 'STATUS' }}>
				<Form.Item name="serialNumber" label="Serial" rules={[{ required: true, pattern: /^[A-Za-z0-9_-]{4,60}$/, message: '4–60 ký tự chữ/số' }]}><Input /></Form.Item>
				<Form.Item name="name" label="Tên" rules={[{ required: true }]}><Input /></Form.Item>
				<Form.Item name="workSiteId" label="Công trình" rules={[{ required: true }]}><Select style={{ minWidth: 200 }} disabled={!sites.data?.length} placeholder={sites.data?.length ? 'Chọn công trình' : 'Không có công trình khả dụng'} options={(sites.data ?? []).map(s => ({ value: s.id, label: s.name }))} /></Form.Item>
				<Form.Item name="directionMode" label="Chiều"><Select style={{ width: 170 }} options={[{ value: 'STATUS', label: 'Theo mã máy' }, { value: 'AUTO_TOGGLE', label: 'Tự đảo chiều (máy gửi 0)' }]} /></Form.Item>
				<Form.Item name="allowedIps" label="IP cho phép"><Input placeholder="10.0.0.5, 192.168.1.0/24" /></Form.Item>
				<Form.Item name="timezone" label="Múi giờ máy"><Input placeholder="mặc định của công ty" /></Form.Item>
				<Button type="primary" htmlType="submit" loading={create.isPending}>Đăng ký máy</Button>
			</Form>
		</OperationCard>}
		{canIngest && <OperationCard title="PIN trên máy → nhân viên">
			<Typography.Paragraph type="secondary">PIN không gắn thủ công sẽ được khớp với mã nhân viên. Log của PIN chưa khớp được giữ lại và nhận vào chấm công sau khi bạn gắn PIN rồi bấm xử lý lại.</Typography.Paragraph>
			<QueryError error={pins.error} retry={() => pins.refetch()} />
			<Table<ZkPin> rowKey="pin" size="small" dataSource={pins.data ?? []} pagination={{ pageSize: 8 }} columns={[
				{ title: 'PIN', dataIndex: 'pin' }, { title: 'Nhân viên', render: (_, p) => employeeLabel(p.employeeId) },
				{ title: '', render: (_, p) => <Popconfirm title="Bỏ gắn PIN này?" onConfirm={() => unmap.mutate(p.pin)}><Button size="small" danger>Bỏ gắn</Button></Popconfirm> }]} />
			<Form layout="inline" style={{ marginTop: 12 }} onFinish={mapPin.mutate}>
				<Form.Item name="pin" label="PIN" rules={[{ required: true }]}><Input style={{ width: 120 }} /></Form.Item>
				<Form.Item name="employeeId" label="Nhân viên" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" style={{ minWidth: 260 }} options={employees.data?.map(e => ({ value: e.id, label: `${e.code} — ${e.fullName}` }))} /></Form.Item>
				<Button htmlType="submit" loading={mapPin.isPending}>Gắn PIN</Button>
			</Form>
		</OperationCard>}
		{canIngest && <OperationCard title="Log nhận từ máy">
			<Flex gap={12} wrap align="center" style={{ marginBottom: 12 }}>
				<DatePicker.RangePicker value={range} allowClear={false} onChange={v => v?.[0] && v[1] && setRange([v[0], v[1]])} />
				<Select allowClear placeholder="Mọi kết quả" style={{ width: 170 }} value={result} onChange={setResult} options={Object.entries(RESULT).map(([value, r]) => ({ value, label: r.label }))} />
				<Button onClick={() => reprocess.mutate()} loading={reprocess.isPending}>Xử lý lại log chưa gắn PIN</Button>
			</Flex>
			<QueryError error={events.error} retry={() => events.refetch()} />
			<Table<ZkEvent> rowKey="id" size="small" loading={events.isLoading} dataSource={events.data ?? []} pagination={{ pageSize: 15 }} scroll={{ x: 760 }} columns={[
				{ title: 'Thời điểm', render: (_, e) => dateTimeFormatter.format(new Date(e.occurredAt)) }, { title: 'PIN', dataIndex: 'pin' },
				{ title: 'Nhân viên', render: (_, e) => e.employeeId ? employeeLabel(e.employeeId) : '—' },
				{ title: 'Mã máy', render: (_, e) => `${e.statusCode} / ${e.verifyMode}` },
				{ title: 'Kết quả', render: (_, e) => <Tag color={RESULT[e.result].color}>{RESULT[e.result].label}</Tag> },
				{ title: 'Chi tiết', dataIndex: 'detail' }]} />
		</OperationCard>}
	</Flex>;
}
