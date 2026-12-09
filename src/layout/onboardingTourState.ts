import { useCallback, useEffect, useState } from 'react';

import { PERMISSIONS } from '../constants/permissions';

const STORAGE_PREFIX = 'crewlink.onboarding.admin.v1:';
/** Tài khoản có một trong các quyền này được coi là quản trị viên và tự thấy tour lần đầu. */
const ADMIN_PERMISSIONS = [PERMISSIONS.IAM_ADMIN, PERMISSIONS.ORG_UNIT_WRITE];

/** Thuộc tính đánh dấu phần tử để tour làm quen trỏ tới. */
export const tourAnchor = (id: string) => ({ 'data-tour': id });

/** Trạng thái mở tour; tự mở một lần cho quản trị viên chưa xem tour trên trình duyệt này. */
export function useOnboardingTour(userId: string | undefined, hasPermission: (code: string) => boolean) {
	const [open, setOpen] = useState(false);
	const key = userId ? STORAGE_PREFIX + userId : null;
	const isAdmin = ADMIN_PERMISSIONS.some(hasPermission);

	useEffect(() => {
		if (!key || !isAdmin) return;
		let seen = true;
		try { seen = localStorage.getItem(key) === 'done'; } catch { /* trình duyệt chặn lưu trữ: không tự mở để khỏi lặp lại mỗi lần tải */ }
		if (seen) return;
		// Chờ menu vẽ xong để các bước tìm được phần tử.
		const timer = window.setTimeout(() => setOpen(true), 600);
		return () => window.clearTimeout(timer);
	}, [key, isAdmin]);

	const close = useCallback(() => {
		setOpen(false);
		if (key) { try { localStorage.setItem(key, 'done'); } catch { /* bỏ qua */ } }
	}, [key]);

	return { open, start: useCallback(() => setOpen(true), []), close };
}

