import { useQuery } from '@tanstack/react-query';
import { useCallback, useSyncExternalStore } from 'react';

import { companyApi } from '../api/companyApi';
import { useAuth } from '../auth/AuthContext';

// Công ty người dùng tự chọn, dùng chung giữa các trang; gắn với userId để không rò sang phiên khác.
let selection: { userId: string; companyId: string | undefined } | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const getSelection = () => selection;

export function useCompanyContext() {
	const { isAuthenticated } = useAuth();
	return useQuery({ queryKey: ['company-context'], queryFn: companyApi.context, enabled: isAuthenticated, staleTime: 5 * 60_000 });
}

/**
 * Công ty đang thao tác của trang. Luôn có giá trị mặc định khi hệ thống có công ty:
 * SINGLE → công ty đầu tiên; MULTIPLE → công ty của nhân viên, không có thì công ty đầu tiên.
 * Chế độ SINGLE bỏ qua lựa chọn thủ công.
 */
export function useCompanyState(): [string | undefined, (id: string | undefined) => void] {
	const { user } = useAuth();
	const context = useCompanyContext().data;
	const picked = useSyncExternalStore(subscribe, getSelection);
	const userId = user?.id;
	const setCompany = useCallback((id: string | undefined) => {
		if (!userId) return;
		selection = { userId, companyId: id };
		listeners.forEach(listener => listener());
	}, [userId]);
	const own = picked && picked.userId === userId ? picked.companyId : undefined;
	const value = context?.mode === 'SINGLE' ? context.companyId : own ?? context?.companyId;
	return [value ?? undefined, setCompany];
}
