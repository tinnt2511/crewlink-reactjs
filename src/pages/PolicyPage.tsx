import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Alert, App, Button, DatePicker, Empty, Flex, Form, Input, InputNumber, Modal, Select, Space, Statistic, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { employeeApi } from '../api/employeeApi';
import { getApiErrorMessage } from '../api/errors';
import { organizationApi } from '../api/organizationApi';
import { policyApi, type Policy, type PolicyAssignment, type PolicyResolution } from '../api/rosterApi';
import { useAuth } from '../auth/AuthContext';
import { EmployeeSelect, OperationCard, OperationHeader, TenantPicker, useEmployeeLabel } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { PERMISSIONS } from '../constants/permissions';
import { COLORS } from '../theme/colors';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';

/** Các trường giá trị của từng loại chính sách; khóa phải khớp PolicyTypes.VALUE_KEYS ở backend. */
const POLICY_VALUE_FIELDS: Record<string, { key: string; label: string }[]> = {
	SALARY: [{ key: 'multiplier', label: 'Hệ số lương' }],
	OVERTIME: [{ key: 'weekdayMultiplier', label: 'Hệ số làm thêm ngày thường' }, { key: 'restDayMultiplier', label: 'Hệ số làm thêm ngày nghỉ tuần' }, { key: 'holidayMultiplier', label: 'Hệ số làm thêm ngày lễ' }],
	ALLOWANCE: [{ key: 'amount', label: 'Phụ cấp (VND)' }],
	LEAVE: [{ key: 'annualDays', label: 'Số ngày phép năm' }, { key: 'seniorityYearsPerBonus', label: 'Số năm thâm niên mỗi lần được thêm 1 ngày' }, { key: 'carryoverMaxDays', label: 'Phép chuyển sang năm sau tối đa (ngày)' }, { key: 'carryoverExpiryMonth', label: 'Tháng hết hạn phép chuyển (0 = không hết hạn)' }],
};
const TYPE_LABEL: Record<string, string> = { SALARY: 'Lương', OVERTIME: 'Làm thêm', ALLOWANCE: 'Phụ cấp', LEAVE: 'Quỹ phép' };
const LEVEL_LABEL: Record<string, string> = { TENANT: 'Công ty', ORG_UNIT: 'Đơn vị', POSITION: 'Vị trí', EMPLOYEE: 'Cá nhân' };
const TYPE_COLOR: Record<string, string> = { SALARY: 'blue', OVERTIME: 'cyan', ALLOWANCE: 'gold', LEAVE: 'green' };
const CONFLICT_MESSAGE = {
	create: 'Đã có chính sách cùng loại với tên này. Hãy đặt tên khác.',
	assign: 'Đối tượng này đã có chính sách cùng loại áp dụng trong khoảng ngày bị trùng. Hãy chọn khoảng ngày khác hoặc kết thúc lượt gán cũ trước.',
	end: 'Chỉ được rút ngắn hiệu lực, không kéo dài. Hãy chọn ngày nằm trong khoảng hiệu lực hiện tại.',
} as const;
const fmt = (d?: string | null) => (d ? dayjs(d).format('DD/MM/YYYY') : '');
const range = (a: { effectiveFrom: string; effectiveTo: string | null }) => `${fmt(a.effectiveFrom)} → ${a.effectiveTo ? fmt(a.effectiveTo) : 'không thời hạn'}`;

export function PolicyPage() {
	const { hasPermission } = useAuth();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const employeeLabel = useEmployeeLabel(tenantId);
	const [employeeId, setEmployeeId] = useState<string>();
	const [type, setType] = useState('OVERTIME');
	const [date, setDate] = useState(dayjs());
	const [resolution, setResolution] = useState<{ data?: PolicyResolution; none?: boolean }>();
	const [resolveError, setResolveError] = useState<unknown>();
	const [busy, setBusy] = useState(false);
	const { message } = App.useApp();
	const client = useQueryClient();
	const canConfigure = hasPermission(PERMISSIONS.POLICY_CONFIGURE);
	const [createOpen, setCreateOpen] = useState(false);
	const [assigning, setAssigning] = useState<Policy>();
	const [ending, setEnding] = useState<{ policy: Policy; assignment: PolicyAssignment }>();
	const [createForm] = Form.useForm(); const [assignForm] = Form.useForm(); const [endForm] = Form.useForm();
	const [saving, setSaving] = useState(false);
	async function save(task: () => Promise<unknown>, ok: string, done: () => void, conflict?: keyof typeof CONFLICT_MESSAGE) {
		setSaving(true);
		try { await task(); message.success(ok); await client.invalidateQueries({ predicate: q => String(q.queryKey[0]).startsWith('polic') }); done();
			// Đồ thị Neo4j được đồng bộ bất đồng bộ nên tải lại số liệu phủ chính sách thêm một lần sau khi đồng bộ xong.
			setTimeout(() => { void client.invalidateQueries({ queryKey: ['policy-coverage'] }); }, 3000); }
		catch (e) { message.error(conflict && isAxiosError(e) && e.response?.status === 409 ? CONFLICT_MESSAGE[conflict] : getApiErrorMessage(e)); } finally { setSaving(false); }
	}
	const [typeFilter, setTypeFilter] = useState<string>();
		const policies = useQuery({ queryKey: ['policies', tenantId], queryFn: () => policyApi.list(tenantId!), enabled: !!tenantId });
	const orgUnits = useQuery({ queryKey: ['policy-org-units', tenantId], queryFn: () => organizationApi.listOrgUnits(tenantId), enabled: !!tenantId });
	const positions = useQuery({ queryKey: ['policy-positions'], queryFn: () => employeeApi.listPositions(), enabled: !!tenantId && hasPermission(PERMISSIONS.EMPLOYEE_READ) });
	const targetName = (a: PolicyAssignment) => {
		if (a.targetType === 'TENANT') return 'Toàn công ty';
		if (a.targetType === 'EMPLOYEE') return a.targetId ? employeeLabel(a.targetId) : 'Cá nhân';
		if (a.targetType === 'ORG_UNIT') return orgUnits.data?.find(u => u.id === a.targetId)?.name ?? 'Đơn vị';
		return positions.data?.find(p => p.id === a.targetId)?.title ?? 'Vị trí';
	};
	async function lookup() {
		if (!tenantId || !employeeId) return;
		setBusy(true); setResolveError(undefined);
		try { setResolution({ data: await policyApi.resolve(tenantId, employeeId, type, date.format('YYYY-MM-DD')) }); }
		catch (error: any) {
			if (error?.response?.status === 404) setResolution({ none: true }); else { setResolution(undefined); setResolveError(error); }
		} finally { setBusy(false); }
	}
	const canResolve = hasPermission(PERMISSIONS.GRAPH_POLICY_QUERY);
	const [coverType, setCoverType] = useState('OVERTIME');
	const coverage = useQuery({ queryKey: ['policy-coverage', tenantId, coverType, date.format('YYYY-MM-DD')], queryFn: () => policyApi.coverage(tenantId!, coverType, date.format('YYYY-MM-DD')), enabled: !!tenantId && canResolve, retry: false });
	return <>
		<OperationHeader eyebrow="NHÂN SỰ" title="Chính sách" description="Chính sách lương, làm thêm, phụ cấp và quỹ phép theo công ty, đơn vị, vị trí hoặc cá nhân." actions={canConfigure && tenantId ? <Button type="primary" onClick={() => setCreateOpen(true)}>+ Tạo chính sách</Button> : undefined} />
		<TenantPicker value={tenantId} onChange={id => { setTenantId(id); setEmployeeId(undefined); setResolution(undefined); }} options={options.tenantOptions} error={options.error} />
		<Alert type="warning" showIcon style={{ marginBottom: 16 }} title="Chính sách chưa ảnh hưởng đến tính lương và quỹ phép" description="Hiện hệ thống mới lưu và tra cứu chính sách. Bảng lương và trang Phép chưa đọc chính sách này, nên thay đổi ở đây chưa làm đổi số tiền hay số ngày phép." />
		{!tenantId ? <Alert type="info" showIcon title="Chọn công ty để xem chính sách." /> : <Flex gap={16} wrap align="start">
			<div style={{ flex: '2 1 520px', minWidth: 0 }}>
				<OperationCard title="Danh sách chính sách">
						<Select allowClear placeholder="Tất cả loại" value={typeFilter} onChange={setTypeFilter} style={{ minWidth: 180, marginBottom: 12 }} options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
					<QueryError error={policies.error} retry={() => policies.refetch()} />
					<Table<Policy> rowKey="id" size="small" loading={policies.isLoading} dataSource={(policies.data ?? []).filter(p => !typeFilter || p.type === typeFilter)} locale={{ emptyText: <Empty description="Công ty chưa có chính sách nào" /> }} scroll={{ x: 560 }}
							expandable={{ rowExpandable: p => !!p.value && Object.keys(p.value).length > 0, expandedRowRender: p => <pre style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: 12.5, color: COLORS.text.secondary }}>{JSON.stringify(p.value, null, 2)}</pre> }}
						columns={[
							{ title: 'Loại', dataIndex: 'type', render: (v: string) => <Tag color={TYPE_COLOR[v]}>{TYPE_LABEL[v] ?? v}</Tag> },
							{ title: 'Tên', dataIndex: 'name' },
							{ title: 'Áp dụng cho', render: (_, p) => p.assignments.length ? <Space orientation="vertical" size={2}>{p.assignments.map(a => <span key={a.id}>{LEVEL_LABEL[a.targetType]}: {targetName(a)}</span>)}</Space> : <Typography.Text type="secondary">Chưa gán</Typography.Text> },
							{ title: 'Hiệu lực', render: (_, p) => p.assignments.length ? <Space orientation="vertical" size={2}>{p.assignments.map(a => <span key={a.id}>{range(a)}{canConfigure && !a.effectiveTo && <Button type="link" size="small" onClick={() => { setEnding({ policy: p, assignment: a }); endForm.resetFields(); }}>Kết thúc</Button>}</span>)}</Space> : '' },
							...(canConfigure ? [{ title: '', render: (_: unknown, p: Policy) => <Button size="small" onClick={() => { setAssigning(p); assignForm.resetFields(); }}>Gán</Button> }] : []),
						]} />
				</OperationCard>
			</div>
			{canResolve && <div style={{ flex: '1 1 100%', minWidth: 0 }}>
				<OperationCard title="Phủ chính sách">
					<Flex gap={12} wrap align="center" style={{ marginBottom: 12 }}>
						<Select value={coverType} onChange={setCoverType} style={{ minWidth: 160 }} options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
						<DatePicker value={date} onChange={d => d && setDate(d)} allowClear={false} format="DD/MM/YYYY" />
					</Flex>
					<QueryError error={coverage.error} retry={() => coverage.refetch()} />
					{coverage.data && <>
						<Flex gap={24} wrap style={{ marginBottom: 12 }}>
							<Statistic title="Nhân viên đang làm việc" value={coverage.data.activeEmployees} />
							{(['EMPLOYEE', 'POSITION', 'ORG_UNIT', 'TENANT'] as const).map(l => <Statistic key={l} title={`Theo cấp ${LEVEL_LABEL[l].toLowerCase()}`} value={coverage.data!.byLevel[l] ?? 0} />)}
							<Statistic title="Chưa có chính sách" value={coverage.data.uncovered} styles={{ content: coverage.data.uncovered ? { color: COLORS.status.warning } : undefined }} />
						</Flex>
						{coverage.data.uncovered > 0 && <Alert type="warning" showIcon title={`${coverage.data.uncovered} nhân viên chưa chịu chính sách ${TYPE_LABEL[coverType].toLowerCase()} nào`}
							description={<>{coverage.data.uncoveredEmployeeIds.map(id => <Tag key={id}>{employeeLabel(id)}</Tag>)}{coverage.data.uncovered > coverage.data.uncoveredEmployeeIds.length && <Typography.Text type="secondary"> … và {coverage.data.uncovered - coverage.data.uncoveredEmployeeIds.length} người nữa</Typography.Text>}</>} />}
					</>}
				</OperationCard>
			</div>}
			{canResolve && <div style={{ flex: '1 1 320px', minWidth: 0 }}>
				<OperationCard title="Tra chính sách của một người">
					<Flex vertical gap={12}>
						<EmployeeSelect tenantId={tenantId} value={employeeId} onChange={setEmployeeId} style={{ width: '100%' }} />
						<Flex gap={8} wrap>
							<Select value={type} onChange={setType} style={{ minWidth: 140 }} options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
							<DatePicker value={date} onChange={d => d && setDate(d)} allowClear={false} format="DD/MM/YYYY" />
						</Flex>
						<Button type="primary" onClick={lookup} loading={busy} disabled={!employeeId}>Tra cứu</Button>
						{resolveError ? <Alert type="error" showIcon title={getApiErrorMessage(resolveError, 'Không tra cứu được. Dịch vụ đồ thị có thể đang tạm ngưng.')} /> : null}
						{resolution?.none && <Alert type="info" showIcon title="Không có chính sách loại này áp dụng cho người này vào ngày đã chọn." />}
						{resolution?.data && <Flex vertical gap={8}>
							{resolution.data.candidates.map((c, i) => <div key={c.assignmentId} style={{ border: `1px solid ${i === 0 ? COLORS.primary.main : COLORS.border.default}`, background: i === 0 ? COLORS.primary.light : undefined, opacity: i === 0 ? 1 : 0.75, borderRadius: 6, padding: '10px 12px' }}>
								<Typography.Text strong>{c.policyName}</Typography.Text> {i === 0 && <Tag color="green">Đang áp dụng</Tag>}
								<div style={{ fontSize: 12.5, color: COLORS.text.secondary }}>
									{i === 0 ? `Cấp ${LEVEL_LABEL[c.level]?.toLowerCase() ?? c.level}: ${targetName({ targetType: c.level as PolicyAssignment['targetType'], targetId: c.targetId } as PolicyAssignment)}${c.level === 'ORG_UNIT' ? (c.depth === 0 ? ' (đơn vị của chính người này)' : `, cách ${c.depth} cấp`) : ''} · ${range(c)}` : `Cấp ${LEVEL_LABEL[c.level]?.toLowerCase() ?? c.level}: ${targetName({ targetType: c.level as PolicyAssignment['targetType'], targetId: c.targetId } as PolicyAssignment)} · ${range(c)}. Bị thay bởi chính sách cụ thể hơn.`}
								</div>
							</div>)}
						</Flex>}
					</Flex>
				</OperationCard>
			</div>}
		</Flex>}
		<Modal open={createOpen} onCancel={() => setCreateOpen(false)} title="Tạo chính sách" okText="Tạo" cancelText="Hủy" onOk={() => createForm.submit()} confirmLoading={saving} destroyOnHidden>
			<Form form={createForm} layout="vertical" initialValues={{ type: 'OVERTIME' }} onFinish={(v: { type: string; name: string; value?: Record<string, number | null> }) => {
				const value = Object.fromEntries(Object.entries(v.value ?? {}).filter(([, n]) => n != null));
				return save(() => policyApi.create(tenantId!, { type: v.type, name: v.name, value: Object.keys(value).length ? value : null }), 'Đã tạo chính sách', () => { setCreateOpen(false); createForm.resetFields(); }, 'create');
			}}>
				<Form.Item name="type" label="Loại" rules={[{ required: true }]}><Select options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} onChange={() => createForm.setFieldValue('value', undefined)} /></Form.Item>
				<Form.Item name="name" label="Tên (không trùng trong cùng loại)" rules={[{ required: true, whitespace: true }]}><Input maxLength={255} /></Form.Item>
				<Form.Item noStyle shouldUpdate={(a, b) => a.type !== b.type}>{({ getFieldValue }) => (POLICY_VALUE_FIELDS[getFieldValue('type')] ?? []).map(f => <Form.Item key={f.key} name={['value', f.key]} label={f.label}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>)}</Form.Item>
			</Form>
		</Modal>
		<Modal open={!!assigning} onCancel={() => setAssigning(undefined)} title={`Gán chính sách: ${assigning?.name ?? ''}`} okText="Gán" cancelText="Hủy" onOk={() => assignForm.submit()} confirmLoading={saving} destroyOnHidden>
			<Form form={assignForm} layout="vertical" initialValues={{ targetType: 'TENANT' }} onFinish={(v: { targetType: PolicyAssignment['targetType']; targetId?: string; from: dayjs.Dayjs; to?: dayjs.Dayjs }) =>
				save(() => policyApi.assign(tenantId!, assigning!.id, { targetType: v.targetType, targetId: v.targetType === 'TENANT' ? tenantId! : v.targetId ?? null, effectiveFrom: v.from.format('YYYY-MM-DD'), effectiveTo: v.to ? v.to.format('YYYY-MM-DD') : null }), 'Đã gán chính sách', () => setAssigning(undefined), 'assign')}>
				<Form.Item name="targetType" label="Áp dụng cho" rules={[{ required: true }]}><Select options={Object.entries(LEVEL_LABEL).map(([value, label]) => ({ value, label }))} onChange={() => assignForm.setFieldValue('targetId', undefined)} /></Form.Item>
				<Form.Item noStyle shouldUpdate={(a, b) => a.targetType !== b.targetType}>{({ getFieldValue }) => {
					const t = getFieldValue('targetType');
					if (t === 'TENANT') return null;
					return <Form.Item name="targetId" label={LEVEL_LABEL[t]} rules={[{ required: true }]}>
						{t === 'EMPLOYEE' ? <EmployeeSelect tenantId={tenantId} style={{ width: '100%' }} /> :
							<Select showSearch optionFilterProp="label" options={t === 'ORG_UNIT' ? (orgUnits.data ?? []).map(u => ({ value: u.id, label: u.name })) : (positions.data ?? []).map(p => ({ value: p.id, label: p.title }))} />}
					</Form.Item>;
				}}</Form.Item>
				<Flex gap={12} wrap>
					<Form.Item name="from" label="Từ ngày" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
					<Form.Item name="to" label="Đến ngày (trước ngày này)" extra="Để trống nếu không thời hạn"><DatePicker format="DD/MM/YYYY" /></Form.Item>
				</Flex>
			</Form>
		</Modal>
		<Modal open={!!ending} onCancel={() => setEnding(undefined)} title="Kết thúc lượt gán" okText="Kết thúc" cancelText="Hủy" okButtonProps={{ danger: true }} onOk={() => endForm.submit()} confirmLoading={saving} destroyOnHidden>
			<Alert type="info" showIcon style={{ marginBottom: 12 }} title="Chỉ rút ngắn được hiệu lực, không kéo dài" description={ending ? `${ending.policy.name} · ${LEVEL_LABEL[ending.assignment.targetType]}: ${targetName(ending.assignment)}, từ ${fmt(ending.assignment.effectiveFrom)}` : ''} />
			<Form form={endForm} layout="vertical" onFinish={(v: { to: dayjs.Dayjs }) => save(() => policyApi.endAssignment(tenantId!, ending!.policy.id, ending!.assignment.id, v.to.format('YYYY-MM-DD')), 'Đã kết thúc lượt gán', () => setEnding(undefined), 'end')}>
				<Form.Item name="to" label="Hết hiệu lực từ ngày" rules={[{ required: true }]}><DatePicker format="DD/MM/YYYY" /></Form.Item>
			</Form>
		</Modal>
	</>;
}
