import { Alert, Card, Flex, Select, Space, Tag, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { employeeApi } from '../api/employeeApi';
import { workSiteApi } from '../api/workSiteApi';
import { COLORS } from '../theme/colors';
import { QueryError } from './QueryError';

export function OperationHeader({ eyebrow, title, description, children }: {
	eyebrow: string; title: string; description: string; children?: React.ReactNode;
}) {
	return <div style={{ marginBottom: 24 }}>
		<Flex align="center" gap={10} wrap style={{ marginBottom: 8 }}>
			<Tag style={{ background: COLORS.primary.light, color: COLORS.emerald.dark,
				borderColor: COLORS.emerald.border, borderRadius: 6, fontWeight: 700 }}>{eyebrow}</Tag>
			<Typography.Text style={{ color: COLORS.text.muted, fontSize: 12 }}>CREWLINK OPERATIONS</Typography.Text>
		</Flex>
		<Typography.Title level={2} style={{ margin: '0 0 6px', color: COLORS.text.main, letterSpacing: '-0.03em' }}>{title}</Typography.Title>
		<Typography.Paragraph style={{ margin: 0, color: COLORS.text.secondary, maxWidth: 680 }}>{description}</Typography.Paragraph>
		{children && <div style={{ marginTop: 18 }}>{children}</div>}
	</div>;
}

export function OperationCard({ children, title }: { children: React.ReactNode; title?: string }) {
	return <Card title={title} style={{ background: COLORS.bg.card, border: `1px solid ${COLORS.border.default}`,
		borderRadius: 12, boxShadow: 'var(--shadow-xs)' }}>{children}</Card>;
}

export function TenantPicker({ value, onChange, options, error }: {
	value?: string; onChange: (id: string | undefined) => void;
	options: { value: string; label: string }[]; error?: unknown;
}) {
	useEffect(() => { if (!value && options.length === 1) onChange(options[0].value); }, [value, options, onChange]);
	return <Space orientation="vertical" style={{ width: '100%', maxWidth: 420 }}>
		<Typography.Text strong style={{ color: COLORS.text.secondary }}>Công ty đang thao tác</Typography.Text>
		<Select showSearch optionFilterProp="label" aria-label="Chọn công ty" placeholder={options.length ? 'Chọn công ty' : 'Chưa có công ty khả dụng'}
			disabled={!options.length} value={value} onChange={onChange} options={options} style={{ width: '100%' }} />
		{error ? <QueryError error={error} /> : null}
		{!options.length && !error && <Alert type="info" showIcon title="Tài khoản chưa có công ty khả dụng. Liên hệ quản trị viên để được cấp quyền." />}
	</Space>;
}

export function EmployeePicker({ tenantId, value, onChange, employees, selfEmployeeId }: {
	tenantId?: string; value?: string; onChange: (id: string | undefined) => void;
	employees: { id: string; tenantId: string; code: string; fullName: string }[]; selfEmployeeId?: string;
}) {
	const scoped = employees.filter(e => !tenantId || e.tenantId === tenantId);
	useEffect(() => { if (tenantId && !value && selfEmployeeId && (!scoped.length || scoped.some(e => e.id === selfEmployeeId))) onChange(selfEmployeeId); }, [tenantId, value, selfEmployeeId, scoped, onChange]);
	if (!tenantId) return null;
	return <Space orientation="vertical" style={{ width: '100%', maxWidth: 420 }}>
		<Typography.Text strong style={{ color: COLORS.text.secondary }}>Nhân viên</Typography.Text>
		<Select showSearch optionFilterProp="label" aria-label="Chọn nhân viên" placeholder={scoped.length ? 'Chọn nhân viên' : 'Không có nhân viên khả dụng'}
			disabled={!scoped.length} value={value} onChange={onChange} options={scoped.map(e => ({ value: e.id, label: `${e.code} · ${e.fullName}` }))}
			style={{ minWidth: 260, width: '100%' }} />
	</Space>;
}

/** Chọn nhân viên theo "mã · họ tên" (gõ để tìm) thay cho việc nhập UUID. `multiple` giữ thứ tự chọn. */
export function EmployeeSelect({ tenantId, value, onChange, multiple, style, placeholder }: {
	tenantId?: string; value?: string | string[]; onChange?: (value: any) => void; multiple?: boolean; style?: React.CSSProperties; placeholder?: string;
}) {
	const employees = useQuery({ queryKey: ['employee-options', tenantId], queryFn: () => employeeApi.listEmployees({ tenantId }), enabled: !!tenantId, staleTime: 60_000 });
	return <Select showSearch optionFilterProp="label" mode={multiple ? 'multiple' : undefined} allowClear value={value} onChange={onChange}
		loading={employees.isLoading} disabled={!tenantId} placeholder={placeholder ?? 'Chọn nhân viên'} style={{ minWidth: 280, ...style }}
		options={(employees.data ?? []).map(e => ({ value: e.id, label: `${e.code} · ${e.fullName}` }))} />;
}
/** Tra "mã · họ tên" của nhân viên theo id từ cùng nguồn dữ liệu với `EmployeeSelect`. */
export function useEmployeeLabel(tenantId?: string) {
	const employees = useQuery({ queryKey: ['employee-options', tenantId], queryFn: () => employeeApi.listEmployees({ tenantId }), enabled: !!tenantId, staleTime: 60_000 });
	return (id: string) => { const e = employees.data?.find(x => x.id === id); return e ? `${e.code} · ${e.fullName}` : id; };
}

/** Chọn địa điểm/công trình theo tên thay cho việc nhập UUID. */
export function WorkSiteSelect({ tenantId, value, onChange, style, placeholder }: {
	tenantId?: string; value?: string; onChange?: (value: string | undefined) => void; style?: React.CSSProperties; placeholder?: string;
}) {
	const sites = useQuery({ queryKey: ['work-site-options', tenantId], queryFn: () => workSiteApi.listWorkSites(tenantId), enabled: !!tenantId, staleTime: 60_000 });
	return <Select showSearch optionFilterProp="label" allowClear value={value} onChange={onChange} loading={sites.isLoading}
		disabled={!tenantId || !(sites.data?.length ?? 0)} style={{ minWidth: 260, ...style }}
		placeholder={sites.isError ? 'Không có quyền xem danh sách địa điểm' : placeholder ?? 'Chọn địa điểm'}
		options={(sites.data ?? []).map(site => ({ value: site.id, label: site.name }))} />;
}
