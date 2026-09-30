import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { authApi } from '../api/authApi';
import { getTokens, setTokens, subscribeTokens, type StoredTokens } from '../api/tokenStore';
import { decodeJwtPayload } from '../lib/jwt';
import type { JwtClaims } from '../types/api';

export interface AuthUser {
	id: string;
	phone: string;
	permissions: string[];
	employeeId?: string;
}

interface AuthContextValue {
	isAuthenticated: boolean;
	user: AuthUser | null;
	hasPermission: (code: string) => boolean;
	login: (phone: string, password: string) => Promise<void>;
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
		employeeId: claims.employeeId,
	};
}

export function AuthProvider({ children }: { children: ReactNode }) {
	const [tokens, setTokensState] = useState<StoredTokens | null>(getTokens());

	useEffect(() => subscribeTokens(setTokensState), []);

	const user = useMemo(() => toUser(tokens), [tokens]);

	const login = useCallback(async (phone: string, password: string) => {
		const data = await authApi.login({ phone, password });
		setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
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
		() => ({ isAuthenticated: user !== null, user, hasPermission, login, logout }),
		[user, hasPermission, login, logout],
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
