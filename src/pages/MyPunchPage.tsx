import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Card, Empty, Flex, Select, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { attendanceApi } from '../api/operationsApi';
import { workSiteApi } from '../api/workSiteApi';
import { useAuth } from '../auth/AuthContext';
import { QueryError } from '../components/QueryError';
import { FEATURES } from '../config/features';
import { useCompanyState } from '../hooks/useCompany';
import { punchSourceLabel } from '../constants/labels';
import { PageHeader } from '../layout/PageHeader';
import { QrPunchForm } from './QrPunchForm';

type Fix = { lat: number; lng: number; accuracy: number };
type GpsState = { status: 'idle' | 'loading' | 'ok' | 'denied' | 'unavailable'; fix?: Fix };

/** Khoảng cách (mét) giữa hai tọa độ theo công thức haversine; chỉ để gợi ý, máy chủ mới là nơi quyết định hợp lệ. */
function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
	const rad = (d: number) => (d * Math.PI) / 180, R = 6371000;
	const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
	return 2 * R * Math.asin(Math.sqrt(h));
}

/** Chấm công của chính mình trên điện thoại: GPS theo công trình, thêm QR kiosk khi bật cờ. */
export function MyPunchPage() {
	const { user } = useAuth();
	const { message } = App.useApp();
	const client = useQueryClient();
	const [tenantId] = useCompanyState();
	const employeeId = user?.employeeId ?? undefined;
	const [gps, setGps] = useState<GpsState>(() => ({ status: 'geolocation' in navigator ? 'loading' : 'unavailable' }));
	const [siteId, setSiteId] = useState<string>();
	const [clock, setClock] = useState(dayjs());
	useEffect(() => { const id = setInterval(() => setClock(dayjs()), 1000); return () => clearInterval(id); }, []);

	const sites = useQuery({ queryKey: ['punch-sites', tenantId], queryFn: () => workSiteApi.listWorkSites(tenantId), enabled: !!tenantId });
	const today = dayjs().format('YYYY-MM-DD');
	const punches = useQuery({ queryKey: ['attendance-punches', tenantId, employeeId, today, today], queryFn: () => attendanceApi.punches(tenantId!, employeeId!, today, today), enabled: !!tenantId && !!employeeId });

	function request() {
		if (!('geolocation' in navigator)) return;
		navigator.geolocation.getCurrentPosition(
			p => setGps({ status: 'ok', fix: { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy } }),
			e => setGps({ status: e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
			{ enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
	}
	function locate() { setGps({ status: 'geolocation' in navigator ? 'loading' : 'unavailable' }); request(); }
	useEffect(request, []);

	const active = useMemo(() => (sites.data ?? []).filter(s => s.status === 'ACTIVE' && s.lat != null && s.lng != null), [sites.data]);
	const ranked = useMemo(() => gps.fix ? active.map(s => ({ s, d: distanceM(gps.fix!, { lat: s.lat!, lng: s.lng! }) })).sort((a, b) => a.d - b.d) : [], [active, gps.fix]);
	const chosen = ranked.find(r => r.s.id === (siteId ?? ranked[0]?.s.id)) ?? undefined;
	const inside = chosen && chosen.s.radiusM ? chosen.d <= chosen.s.radiusM : undefined;

	const sorted = [...(punches.data ?? [])].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
	const last = sorted[sorted.length - 1];
	const direction: 'IN' | 'OUT' = last?.direction === 'IN' ? 'OUT' : 'IN';
	const siteName = (id: string) => sites.data?.find(s => s.id === id)?.name ?? 'Công trình';

	const punch = useMutation({
		mutationFn: () => attendanceApi.gpsPunch(tenantId!, { workSiteId: chosen!.s.id, direction, latitude: gps.fix!.lat, longitude: gps.fix!.lng, eventId: crypto.randomUUID() }),
		onSuccess: p => { message.success(`Đã ghi nhận ${p.direction === 'IN' ? 'vào ca' : 'ra ca'} lúc ${dayjs(p.occurredAt).format('HH:mm')} tại ${siteName(p.workSiteId)}`); client.invalidateQueries({ queryKey: ['attendance-punches'] }); },
		onError: e => message.error(getApiErrorMessage(e, 'Chưa chấm công được. Kiểm tra lại vị trí của bạn rồi thử lại.')),
	});

	if (!employeeId) return <><PageHeader title="Chấm công" description="Chấm công của chính bạn bằng định vị hoặc mã QR." /><Alert type="info" showIcon title="Tài khoản này chưa gắn hồ sơ nhân viên nên không tự chấm công được. Dùng trang Chấm công để chấm hộ." /></>;
	return <Flex vertical gap={16} style={{ maxWidth: 480, margin: '0 auto' }}>
		<PageHeader title="Chấm công" description="Chấm công của chính bạn bằng định vị hoặc mã QR." />
		<Card>
			<Typography.Text type="secondary">{clock.format('dddd, DD/MM/YYYY')}</Typography.Text>
			<div style={{ fontSize: 40, fontWeight: 800, fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>{clock.format('HH:mm:ss')}</div>
			<Typography.Text strong>{last ? (last.direction === 'IN' ? `Bạn đã vào ca lúc ${dayjs(last.occurredAt).format('HH:mm')}` : `Bạn đã ra ca lúc ${dayjs(last.occurredAt).format('HH:mm')}`) : 'Bạn chưa vào ca hôm nay'}</Typography.Text>
		</Card>
		<Card title="Vị trí của bạn" size="small">
			{gps.status === 'loading' && <Typography.Text type="secondary">Đang lấy vị trí…</Typography.Text>}
			{gps.status === 'denied' && <Alert type="warning" showIcon title="Chưa được cấp quyền vị trí" description="Bật quyền vị trí cho trình duyệt trong cài đặt rồi bấm Thử lại. Bạn vẫn có thể chấm công bằng mã QR tại cổng nếu được bật." action={<Button size="small" onClick={locate}>Thử lại</Button>} />}
			{gps.status === 'unavailable' && <Alert type="warning" showIcon title="Không lấy được vị trí" description="Thiết bị không hỗ trợ hoặc tín hiệu GPS yếu." action={<Button size="small" onClick={locate}>Thử lại</Button>} />}
			{gps.status === 'ok' && (ranked.length === 0 ? <Empty description="Chưa có công trình nào có tọa độ" /> : <Flex vertical gap={8}>
				<Select value={chosen?.s.id} onChange={setSiteId} options={ranked.map(r => ({ value: r.s.id, label: `${r.s.name} · cách ${Math.round(r.d)} m` }))} aria-label="Công trình" />
				{chosen && (inside === undefined ? <Tag>Công trình chưa đặt bán kính</Tag> : inside ? <Tag color="green">Trong vùng chấm công, cách {Math.round(chosen.d)} m</Tag> : <Tag color="orange">Ngoài vùng, cách {Math.round(chosen.d)} m (bán kính {chosen.s.radiusM} m)</Tag>)}
				<Typography.Text type="secondary" style={{ fontSize: 12 }}>Độ chính xác khoảng {Math.round(gps.fix!.accuracy)} m. Kết quả cuối cùng do hệ thống quyết định.</Typography.Text>
			</Flex>)}
			<QueryError error={sites.error} retry={() => sites.refetch()} />
		</Card>
		<Button type="primary" size="large" block loading={punch.isPending} disabled={!chosen || !tenantId} onClick={() => punch.mutate()} style={{ height: 52 }}>
			{direction === 'IN' ? 'Vào ca' : 'Ra ca'}{inside === false ? ' (ngoài vùng)' : ''}
		</Button>
		{FEATURES.qrScan && tenantId && <Card title="Hoặc quét mã QR tại cổng" size="small"><QrPunchForm tenantId={tenantId} /></Card>}
		<Card title="Hôm nay" size="small">
			<QueryError error={punches.error} retry={() => punches.refetch()} />
			{sorted.length === 0 ? <Typography.Text type="secondary">Chưa có lượt chấm công nào</Typography.Text> : sorted.map(p => <Flex key={p.id} justify="space-between" style={{ padding: '6px 0', borderBottom: '1px solid #f3f4f6' }}>
				<span>{p.direction === 'IN' ? 'Vào' : 'Ra'} · {siteName(p.workSiteId)}</span><span>{dayjs(p.occurredAt).format('HH:mm')} · {punchSourceLabel(p.source)}</span></Flex>)}
		</Card>
	</Flex>;
}
