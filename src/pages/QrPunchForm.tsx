import { useMutation, useQueryClient } from '@tanstack/react-query';
import { App, Button, Flex, Input, Select, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { attendanceApi } from '../api/operationsApi';
import { getApiErrorMessage } from '../api/errors';
import { COLORS } from '../theme/colors';

/** Phần tối thiểu của Barcode Detection API (chưa có trong lib DOM của TypeScript). */
interface BarcodeDetectorLike { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> }
type BarcodeDetectorCtor = new (options: { formats: string[] }) => BarcodeDetectorLike;

/**
 * Chấm công bằng QR kiosk: quét bằng camera khi trình duyệt hỗ trợ Barcode Detection API (Chrome/Android),
 * hoặc dán mã. Ứng dụng di động là nơi quét QR chính; đây là đường dự phòng và để kiểm thử.
 */
export function QrPunchForm({ tenantId }: { tenantId: string }) {
	const { message } = App.useApp(); const client = useQueryClient();
	const [token, setToken] = useState(''); const [direction, setDirection] = useState<'IN' | 'OUT'>('IN');
	const [scanning, setScanning] = useState(false);
	const video = useRef<HTMLVideoElement>(null); const stream = useRef<MediaStream | null>(null);
	const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
	const punch = useMutation({
		// eventId sinh một lần cho mỗi lần bấm; gửi lại cùng mã khi mạng lỗi không tạo log trùng nhờ idempotency của backend.
		mutationFn: () => attendanceApi.qrPunch(tenantId, { token: token.trim(), eventId: crypto.randomUUID(), direction }),
		onSuccess: () => { message.success('Đã chấm công bằng QR'); setToken(''); client.invalidateQueries({ queryKey: ['attendance-punches'] }); },
		onError: e => message.error(getApiErrorMessage(e)),
	});
	function stop() { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; setScanning(false); }
	useEffect(() => stop, []);
	useEffect(() => {
		if (!scanning || !Detector) return;
		let cancelled = false;
		(async () => {
			try {
				stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
				if (!video.current) return;
				video.current.srcObject = stream.current; await video.current.play();
				const detector = new Detector({ formats: ['qr_code'] });
				while (!cancelled && video.current) {
					const codes = await detector.detect(video.current).catch(() => []);
					if (codes[0]) { setToken(codes[0].rawValue); stop(); return; }
					await new Promise(r => setTimeout(r, 300));
				}
			} catch { message.error('Không mở được camera. Hãy cấp quyền camera hoặc dán mã thủ công.'); stop(); }
		})();
		return () => { cancelled = true; };
	}, [scanning, Detector, message]);
	return <Flex vertical gap={8} style={{ marginBottom: 16 }}>
		<Typography.Text strong>Chấm công bằng mã QR của kiosk</Typography.Text>
		<Flex gap={8} wrap>
			<Select value={direction} onChange={setDirection} style={{ width: 100 }} options={[{ value: 'IN', label: 'Vào' }, { value: 'OUT', label: 'Ra' }]} />
			<Input value={token} onChange={e => setToken(e.target.value)} placeholder="Quét hoặc dán mã QR (v1.…)" style={{ minWidth: 280, flex: 1 }} />
			{Detector && <Button onClick={() => scanning ? stop() : setScanning(true)}>{scanning ? 'Dừng quét' : 'Quét bằng camera'}</Button>}
			<Button type="primary" disabled={!token.trim()} loading={punch.isPending} onClick={() => punch.mutate()}>Chấm công QR</Button>
		</Flex>
		{scanning && <video ref={video} muted playsInline style={{ width: 280, borderRadius: COLORS.radius.md }} />}
		<Typography.Text type="secondary">Mã hết hạn sau khoảng 30–60 giây; nếu báo hết hạn hãy quét lại mã đang hiển thị. Chấm bằng Wifi cần ứng dụng điện thoại (trình duyệt không đọc được BSSID).</Typography.Text>
	</Flex>;
}
