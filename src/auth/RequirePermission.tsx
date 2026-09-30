import { Result } from 'antd';
import type { ReactNode } from 'react';
import { useAuth } from './AuthContext';

export function RequirePermission({ permission, children }: { permission: string; children: ReactNode }) {
	const { hasPermission } = useAuth();
	return hasPermission(permission) ? children : <Result status="403" title="Không có quyền truy cập" subTitle="Vui lòng liên hệ quản trị viên để được cấp quyền." />;
}
