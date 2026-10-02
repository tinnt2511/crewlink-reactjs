import { Alert, Card, Flex, Input, Select, Space, Tag, Typography } from 'antd';
import { useEffect } from 'react';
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
		{options.length ? <Select showSearch optionFilterProp="label" aria-label="Chọn công ty" placeholder="Chọn công ty"
			value={value} onChange={onChange} options={options} style={{ width: '100%' }} /> :
			<Input aria-label="Mã công ty" placeholder="Nhập UUID công ty được cấp quyền" value={value ?? ''}
				onChange={event => onChange(event.target.value || undefined)} />}
		{error ? <QueryError error={error} /> : null}
		{!options.length && !error && <Alert type="info" showIcon title="Nhập mã công ty từ quản trị viên nếu tài khoản không có quyền xem danh sách công ty." />}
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
		{scoped.length ? <Select showSearch optionFilterProp="label" aria-label="Chọn nhân viên" placeholder="Chọn nhân viên"
			value={value} onChange={onChange} options={scoped.map(e => ({ value: e.id, label: `${e.code} · ${e.fullName}` }))}
			style={{ minWidth: 260, width: '100%' }} /> :
			<Input aria-label="Mã nhân viên" placeholder="UUID nhân viên" value={value ?? ''}
				onChange={event => onChange(event.target.value || undefined)} style={{ minWidth: 260 }} />}
	</Space>;
}
