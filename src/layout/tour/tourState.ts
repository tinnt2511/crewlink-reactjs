import { useCallback, useEffect, useState } from 'react';

import { PERMISSIONS } from '../../constants/permissions';

const STORAGE_PREFIX = 'crewlink.tour.v1:';
/** Tài khoản có một trong các quyền này được coi là quản trị viên và tự thấy các tour lần đầu. */
const ADMIN_PERMISSIONS = [PERMISSIONS.IAM_ADMIN, PERMISSIONS.ORG_UNIT_WRITE];

export const isTourAdmin = (hasPermission: (code: string) => boolean) => ADMIN_PERMISSIONS.some(hasPermission);

/** Thuộc tính đánh dấu phần tử để tour trỏ tới. */
export const tourAnchor = (id: string) => ({ 'data-tour': id });

function readSeen(key: string) {
	// Trình duyệt chặn lưu trữ: coi như đã xem để không tự mở lại mỗi lần tải trang.
	try { return localStorage.getItem(key) === 'done'; } catch { return true; }
}

/**
 * Trạng thái của một tour. `tourId` null nghĩa là không có tour (ví dụ page chưa có tour riêng).
 * Khi `autoStart` bật, tour tự mở một lần cho tài khoản chưa xem trên trình duyệt này.
 * Đổi `tourId` (chuyển page) thì tour đang mở của page cũ tự đóng.
 */
export function useGuidedTour(tourId: string | null, userId: string | undefined, autoStart: boolean) {
	const key = tourId && userId ? `${STORAGE_PREFIX}${userId}:${tourId}` : null;
	const [openKey, setOpenKey] = useState<string | null>(null);
	// Tăng sau khi ghi "đã xem" để render lại và đọc lại localStorage.
	const [, setVersion] = useState(0);
	const seen = key ? readSeen(key) : true;

	useEffect(() => {
		if (!key || !autoStart || seen) return;
		// Chờ menu và nội dung page vẽ xong để các bước tìm được phần tử.
		const timer = window.setTimeout(() => setOpenKey(key), 800);
		return () => window.clearTimeout(timer);
	}, [key, autoStart, seen]);

	const start = useCallback(() => setOpenKey(key), [key]);
	const close = useCallback(() => {
		setOpenKey(null);
		if (key) { try { localStorage.setItem(key, 'done'); } catch { /* bỏ qua */ } }
		setVersion((v) => v + 1);
	}, [key]);

	return { available: key !== null, open: key !== null && openKey === key, seen, start, close };
}
