import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Flex, Form, Input, Modal, Popconfirm, Select, Switch, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { attendanceApi } from '../api/operationsApi';
import { workSiteApi } from '../api/workSiteApi';
import { getApiErrorMessage } from '../api/errors';
import { OperationCard } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { PERMISSIONS } from '../constants/permissions';
import { useAuth } from '../auth/AuthContext';
import { FEATURES } from '../config/features';
import type { Kiosk, KioskWithKey, SiteWifi } from '../types/api';

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' });

/** HR cấu hình Wifi chấm công theo công trình và kiosk QR động (AT-03). */
export function SiteChannelsTab({ tenantId }: { tenantId: string }) {
	const { hasPermission } = useAuth(); const { message } = App.useApp(); const client = useQueryClient();
	const [siteId, setSiteId] = useState<string>();
	const [issued, setIssued] = useState<KioskWithKey>();
	const sites = useQuery({ queryKey: ['attendance-channel-sites', tenantId], queryFn: () => workSiteApi.listWorkSites(tenantId), enabled: hasPermission(PERMISSIONS.WORKSITE_READ) });
	const wifi = useQuery({ queryKey: ['attendance-wifi', tenantId, siteId], queryFn: () => attendanceApi.wifi(tenantId, siteId!), enabled: !!siteId });
	const kiosks = useQuery({ queryKey: ['attendance-kiosks', tenantId], queryFn: () => attendanceApi.kiosks(tenantId), enabled: FEATURES.kioskQr });
	const refresh = () => client.invalidateQueries({ predicate: q => String(q.queryKey[0]).startsWith('attendance-') });
	const fail = (e: unknown) => message.error(getApiErrorMessage(e));
	const addWifi = useMutation({ mutationFn: (v: { bssid: string; ssid?: string }) => attendanceApi.addWifi(tenantId, siteId!, v), onSuccess: () => { message.success('Đã thêm Wifi'); refresh(); }, onError: fail });
	const removeWifi = useMutation({ mutationFn: (id: string) => attendanceApi.removeWifi(tenantId, id), onSuccess: refresh, onError: fail });
	const create = useMutation({ mutationFn: (v: { name: string; workSiteId: string }) => attendanceApi.createKiosk(tenantId, v), onSuccess: r => { setIssued(r); refresh(); }, onError: fail });
	const rotate = useMutation({ mutationFn: (id: string) => attendanceApi.rotateKiosk(tenantId, id), onSuccess: r => { setIssued(r); refresh(); }, onError: fail });
	const toggle = useMutation({ mutationFn: (k: Kiosk) => attendanceApi.updateKiosk(tenantId, k.id, { name: k.name, enabled: !k.enabled }), onSuccess: refresh, onError: fail });
	const siteName = (id: string) => sites.data?.find(s => s.id === id)?.name ?? id;
	const siteOptions = sites.data?.map(s => ({ value: s.id, label: s.name }));
	const kioskUrl = `${window.location.origin}/kiosk`;
	return <Flex vertical gap={16}>
		<OperationCard title="Wifi chấm công của công trình">
			<Alert type="warning" showIcon style={{ marginBottom: 12 }} title="BSSID do ứng dụng điện thoại khai báo nên chỉ là bằng chứng yếu (trình duyệt web không đọc được BSSID). Nên dùng kèm GPS hoặc QR ở công trình rủi ro cao." />
			<Select showSearch optionFilterProp="label" placeholder="Chọn công trình" style={{ minWidth: 280, marginBottom: 12 }} value={siteId} onChange={setSiteId} options={siteOptions} />
			{siteId && <>
				<QueryError error={wifi.error} retry={() => wifi.refetch()} />
				<Table<SiteWifi> rowKey="id" size="small" loading={wifi.isLoading} dataSource={wifi.data ?? []} pagination={false} columns={[
					{ title: 'BSSID', render: (_, w) => <Typography.Text code>{w.bssid}</Typography.Text> }, { title: 'Tên Wifi (SSID)', dataIndex: 'ssid' },
					{ title: '', render: (_, w) => <Popconfirm title="Xóa Wifi này? Nhân viên sẽ không chấm công được bằng Wifi này nữa." onConfirm={() => removeWifi.mutate(w.id)}><Button size="small" danger>Xóa</Button></Popconfirm> }]} />
				<Form layout="inline" style={{ marginTop: 12, rowGap: 8 }} onFinish={addWifi.mutate}>
					<Form.Item name="bssid" label="BSSID" rules={[{ required: true, pattern: /^([0-9a-fA-F]{2}[:-]){5}[0-9a-fA-F]{2}$/, message: 'Dạng AA:BB:CC:00:11:22' }]}><Input placeholder="AA:BB:CC:00:11:22" style={{ width: 200 }} /></Form.Item>
					<Form.Item name="ssid" label="SSID"><Input style={{ width: 180 }} /></Form.Item>
					<Button htmlType="submit" type="primary" loading={addWifi.isPending}>Thêm Wifi</Button>
				</Form>
			</>}
		</OperationCard>
		{FEATURES.kioskQr && <>
			<OperationCard title="Kiosk QR động">
				<Typography.Paragraph type="secondary">Mở <Typography.Text code>{kioskUrl}</Typography.Text> trên máy tính bảng/màn hình đặt ở cổng, nhập key kiosk một lần. Mã QR đổi mỗi 30 giây; nhân viên quét bằng ứng dụng để chấm công đúng công trình được điều động.</Typography.Paragraph>
				<QueryError error={kiosks.error} retry={() => kiosks.refetch()} />
				<Table<Kiosk> rowKey="id" size="small" loading={kiosks.isLoading} dataSource={kiosks.data ?? []} pagination={false} scroll={{ x: 720 }} columns={[
					{ title: 'Tên', dataIndex: 'name' }, { title: 'Công trình', render: (_, k) => siteName(k.workSiteId) },
					{ title: 'Kết nối', render: (_, k) => <Tag color={k.online ? 'green' : 'default'}>{k.online ? 'Đang hiển thị' : k.lastSeenAt ? `Lần cuối ${dateTimeFormatter.format(new Date(k.lastSeenAt))}` : 'Chưa kết nối'}</Tag> },
					{ title: 'Bật', render: (_, k) => <Switch checked={k.enabled} onChange={() => toggle.mutate(k)} /> },
					{ title: '', render: (_, k) => <Popconfirm title="Cấp key mới?" description="Key cũ và mọi mã QR đang hiển thị mất hiệu lực ngay; phải nhập key mới trên thiết bị kiosk." onConfirm={() => rotate.mutate(k.id)}><Button size="small">Xoay key</Button></Popconfirm> }]} />
				<Form layout="inline" style={{ marginTop: 12, rowGap: 8 }} onFinish={create.mutate}>
					<Form.Item name="name" label="Tên kiosk" rules={[{ required: true }]}><Input placeholder="Kiosk cổng 1" style={{ width: 200 }} /></Form.Item>
					<Form.Item name="workSiteId" label="Công trình" rules={[{ required: true }]}><Select style={{ minWidth: 220 }} disabled={!siteOptions?.length} placeholder={siteOptions?.length ? 'Chọn công trình' : 'Không có công trình khả dụng'} options={siteOptions ?? []} /></Form.Item>
					<Button htmlType="submit" type="primary" loading={create.isPending}>Tạo kiosk</Button>
				</Form>
			</OperationCard>
			<Modal open={!!issued} onCancel={() => setIssued(undefined)} onOk={() => setIssued(undefined)} okText="Đã lưu key" cancelButtonProps={{ style: { display: 'none' } }} closable={false} maskClosable={false} title="Key kiosk — chỉ hiển thị một lần">
				<Typography.Paragraph>Nhập key này trên thiết bị kiosk tại <Typography.Text code>{kioskUrl}</Typography.Text>. Hệ thống chỉ lưu bản băm nên không xem lại được; mất key thì dùng "Xoay key".</Typography.Paragraph>
				<Typography.Paragraph copyable={{ text: issued?.key }} code>{issued?.key}</Typography.Paragraph>
			</Modal>
		</>}
	</Flex>;
}
