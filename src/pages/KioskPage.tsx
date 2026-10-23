import { useQuery } from '@tanstack/react-query';
import { Button, Flex, Input, Progress, Typography } from 'antd';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { kioskApi } from '../api/operationsApi';
import { COLORS } from '../theme/colors';

const STORAGE_KEY = 'crewlink.kiosk.key';
const read = () => { try { return localStorage.getItem(STORAGE_KEY) ?? ''; } catch { return ''; } };
const write = (value: string | null) => { try { if (value) localStorage.setItem(STORAGE_KEY, value); else localStorage.removeItem(STORAGE_KEY); } catch { /* trình duyệt chặn lưu trữ: kiosk vẫn chạy nhưng phải nhập lại key sau khi tải lại */ } };

/**
 * Màn hình kiosk hiển thị QR động tại cổng công trình (AT-03). Không cần đăng nhập: xác thực bằng key kiosk
 * do HR tạo (lưu trong trình duyệt của thiết bị kiosk). Mã đổi mỗi ~30 giây nên chụp màn hình gửi đi sẽ nhanh hết hạn;
 * trang tự lấy mã mới ngay khi hết cửa sổ.
 */
export function KioskPage() {
	const [key, setKey] = useState(read);
	const [draft, setDraft] = useState('');
	const [now, setNow] = useState(() => Date.now());
	const qr = useQuery({
		queryKey: ['kiosk-qr', key], enabled: !!key, retry: false,
		queryFn: async () => ({ data: await kioskApi.qr(key), fetchedAt: Date.now() }),
		// Làm mới đúng lúc cửa sổ kết thúc (tối thiểu 2 giây để không dồn request khi mạng lỗi).
		refetchInterval: q => q.state.data ? Math.max(2000, q.state.data.data.secondsLeft * 1000 - (Date.now() - q.state.data.fetchedAt)) : 5000,
	});
	useEffect(() => { const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id); }, []);
	// Kiosk chạy cả ngày: xin giữ màn hình sáng khi trình duyệt hỗ trợ; không hỗ trợ thì bỏ qua.
	useEffect(() => {
		type WakeLockSentinelLike = { release: () => Promise<void> };
		const nav = navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> } };
		let lock: WakeLockSentinelLike | undefined;
		const request = () => { nav.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => undefined); };
		request();
		const onVisible = () => { if (document.visibilityState === 'visible') request(); };
		document.addEventListener('visibilitychange', onVisible);
		return () => { document.removeEventListener('visibilitychange', onVisible); void lock?.release().catch(() => undefined); };
	}, []);
	const unauthorized = axios.isAxiosError(qr.error) && qr.error.response?.status === 401;
	// Key sai/bị thu hồi: quay về màn nhập key (suy ra khi render) và xóa key đã lưu.
	useEffect(() => { if (unauthorized) write(null); }, [unauthorized]);

	const page = { minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#fff' } as const;
	if (!key || unauthorized) return <div style={page}><Flex vertical gap={12} style={{ width: 'min(420px, 100%)' }}>
		<Typography.Title level={3} style={{ margin: 0 }}>Thiết lập kiosk chấm công</Typography.Title>
		<Typography.Text type="secondary">Nhập key kiosk do HR cấp (hiện một lần khi tạo kiosk). {unauthorized && 'Key không đúng hoặc kiosk đã bị tắt/xoay key.'}</Typography.Text>
		<Input.Password value={draft} onChange={e => setDraft(e.target.value)} placeholder="kk_…" onPressEnter={() => { write(draft.trim()); setKey(draft.trim()); }} />
		<Button type="primary" disabled={!draft.trim()} onClick={() => { write(draft.trim()); setKey(draft.trim()); }}>Bắt đầu</Button>
	</Flex></div>;

	const current = qr.data;
	const left = current ? Math.max(0, Math.ceil(current.data.secondsLeft - (now - current.fetchedAt) / 1000)) : 0;
	const stale = !current || left <= 0;
	return <div style={page}><Flex vertical align="center" gap={16}>
		<Typography.Title level={2} style={{ margin: 0 }}>{current?.data.kioskName ?? 'Kiosk chấm công'}</Typography.Title>
		<Typography.Text style={{ fontSize: 22, fontVariantNumeric: 'tabular-nums' }}>{new Date(now).toLocaleTimeString('vi-VN')} · {new Date(now).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}</Typography.Text>
		<div style={{ padding: 20, border: '1px solid #ddd', borderRadius: COLORS.radius.lg, opacity: stale ? 0.25 : 1, transition: 'opacity .2s' }}>
			{current ? <QRCodeSVG value={current.data.token} size={Math.max(200, Math.min(560, window.innerWidth - 120, window.innerHeight - 320))} level="M" /> : <div style={{ width: 280, height: 280 }} />}
		</div>
		<Flex align="center" gap={12}>{!qr.isError && !stale && <Progress type="circle" size={56} percent={Math.min(100, (left / Math.max(30, current?.data.secondsLeft ?? 30)) * 100)} format={() => left} strokeColor="#059669" />}<Typography.Text style={{ fontSize: 18 }}>{qr.isError ? 'Mất kết nối, đang thử lại…' : stale ? 'Đang lấy mã mới…' : `Mã đổi sau ${left} giây`}</Typography.Text></Flex>
		<Typography.Text type="secondary">Mở ứng dụng CrewLink và quét mã để chấm công. Không chụp màn hình gửi cho người khác.</Typography.Text>
		<Button type="link" size="small" onClick={() => { write(null); setKey(''); setDraft(''); }}>Đổi key kiosk</Button>
	</Flex></div>;
}
