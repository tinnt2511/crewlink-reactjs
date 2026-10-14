import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { authApi } from '../api/authApi';
import { sessionApi } from '../api/sessionApi';
import { getTokens, setTokens, subscribeTokens, type StoredTokens } from '../api/tokenStore';
import { decodeJwtPayload } from '../lib/jwt';
import type { AuthLoginResponse, JwtClaims, SessionResponse } from '../types/api';

export interface AuthUser {
	id: string;
	phone: string;
	permissions: string[];
	roles: string[];
	employeeId?: string;
}

interface AuthContextValue {
	isAuthenticated: boolean;
	user: AuthUser | null;
	hasPermission: (code: string) => boolean;
	/** Nhãn hiển thị của permission lấy từ backend; chưa có dữ liệu thì trả về chính mã. */
	permissionLabel: (code: string) => string;
	/** Settings đã phân giải USER → TENANT → SYSTEM; rỗng cho tới khi session tải xong. */
	settings: SessionResponse['settings'];
	login: (phone: string, password: string) => Promise<AuthLoginResponse>;
	verifyMfa: (challengeToken: string, code: string) => Promise<void>;
	exchangeSso: (code: string) => Promise<AuthLoginResponse>;
	logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function toUser(tokens: StoredTokens | null): AuthUser | null {
	if (!tokens?.accessToken) {
		return null;
	}
	const claims = decodeJwtPayload<JwtClaims>(tokens.accessToken);
	if (!claims) {
		return null;
	}
	return {
		id: claims.sub,
		phone: claims.phone,
		permissions: claims.permissions ?? [],
		roles: [],
		employeeId: claims.employeeId,
	};
}

export function AuthProvider({ children }: { children: ReactNode }) {
	const [tokens, setTokensState] = useState<StoredTokens | null>(getTokens());

	const queryClient = useQueryClient();
	useEffect(() => subscribeTokens((next) => {
		// Xóa dữ liệu phiên cũ trước khi render tài khoản khác.
		if (toUser(tokens)?.id !== toUser(next)?.id) queryClient.clear();
		// Token mới (refresh) có thể mang quyền mới: tải lại session để UI và JWT cùng cập nhật.
		else if (next && tokens?.accessToken !== next.accessToken) void queryClient.invalidateQueries({ queryKey: ['session'] });
		setTokensState(next);
	}), [tokens, queryClient]);

	const jwtUser = useMemo(() => toUser(tokens), [tokens]);

	// Quyền/role/settings lấy từ DB nên phản ánh ngay thay đổi quyền; JWT chỉ là giá trị tạm trong lúc tải.
	const { data: session } = useQuery({
		queryKey: ['session', jwtUser?.id],
		queryFn: () => sessionApi.get(),
		enabled: jwtUser !== null,
		staleTime: 60_000,
	});

	const user = useMemo<AuthUser | null>(() => {
		if (!jwtUser) return null;
		if (!session) return jwtUser;
		return { ...jwtUser, permissions: session.permissions.map((p) => p.code), roles: session.roles };
	}, [jwtUser, session]);

	const labels = useMemo(() => new Map((session?.permissions ?? []).map((p) => [p.code, p.label])), [session]);
	const permissionLabel = useCallback((code: string) => labels.get(code) ?? code, [labels]);
	const settings = useMemo(() => session?.settings ?? [], [session]);

	const login = useCallback(async (phone: string, password: string) => {
		const data = await authApi.login({ phone, password });
		if ('accessToken' in data) setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
		return data;
	}, []);

	const verifyMfa = useCallback(async (challengeToken: string, code: string) => {
		const data = await authApi.verifyMfa(challengeToken, code);
		setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
	}, []);

	const exchangeSso = useCallback(async (code: string) => {
		const data = await authApi.exchangeSso(code);
		if ('accessToken' in data) setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
		return data;
	}, []);

	const logout = useCallback(async () => {
		const active = getTokens();
		if (active?.refreshToken) {
			try {
				await authApi.logout(active.refreshToken);
			} catch {
				// Bỏ qua lỗi logout phía server — vẫn xoá session cục bộ.
			}
		}
		setTokens(null);
	}, []);

	const hasPermission = useCallback((code: string) => user?.permissions.includes(code) ?? false, [user]);

	const value = useMemo<AuthContextValue>(
		() => ({ isAuthenticated: user !== null, user, hasPermission, permissionLabel, settings, login, verifyMfa, exchangeSso, logout }),
		[user, hasPermission, permissionLabel, settings, login, verifyMfa, exchangeSso, logout],
	);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error('useAuth phải được gọi bên trong AuthProvider');
	}
	return context;
}
