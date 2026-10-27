/**
 * Cờ bật/tắt các kênh chấm công cần thiết bị đầu vào. Mặc định tắt vì chưa có thiết bị;
 * bật lại bằng biến môi trường lúc build (vd VITE_FEATURE_ZKTECO=true npm run build).
 * Backend vẫn giữ nguyên các API này, cờ chỉ ẩn phần giao diện.
 */
const enabled = (name: string) => import.meta.env[name] === 'true';

/**
 * Công ty của trang blog `/blog` và `/blog/{slug}`: mỗi bản triển khai là một công ty nên link chia sẻ không chứa
 * tenantId, FE lấy từ biến môi trường lúc build (vd VITE_BLOG_TENANT_ID=<uuid> npm run build).
 */
export const BLOG_TENANT_ID: string | undefined = import.meta.env.VITE_BLOG_TENANT_ID || undefined;

export const FEATURES = {
	/** Máy chấm công ZKTeco (tab "Máy chấm công ZKTeco" ở trang Tích hợp). */
	zkteco: enabled('VITE_FEATURE_ZKTECO'),
	/** Kiosk QR động: trang `/kiosk` và phần cấu hình kiosk ở trang Chấm công. */
	kioskQr: enabled('VITE_FEATURE_KIOSK_QR'),
	/** Quét mã QR bằng camera để chấm công (form chấm công QR ở tab Điểm danh). */
	qrScan: enabled('VITE_FEATURE_QR_SCAN'),
	/** Tab "Nhập sự kiện" (nhập tay sự kiện chấm công) ở trang Tích hợp. Tạm ẩn. */
	ingestEvent: enabled('VITE_FEATURE_INGEST_EVENT'),
} as const;
