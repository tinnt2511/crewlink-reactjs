import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Checkbox, DatePicker, Flex, Form, Input, Modal, Popconfirm, Select, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { organizationApi } from '../api/organizationApi';
import { workSiteApi } from '../api/workSiteApi';
import { iamAdminApi, type RoleWithPermissions } from '../api/operationsApi';
import { QueryError } from '../components/QueryError';
import { PERMISSIONS, PERMISSION_GROUP_LABELS, ROLES, SCOPE_TYPES, SCOPE_TYPE_LABELS } from '../constants/permissions';
import { COLORS } from '../theme/colors';

const tagStyle = { background: COLORS.emerald.light, borderColor: COLORS.emerald.border, color: COLORS.emerald.dark };

/** Nhóm permission theo tiền tố (EMPLOYEE_READ → EMPLOYEE). */
const groupOf = (code: string) => code.split('_')[0];

export function RolePermissionEditor({ roles, loading }: { roles: RoleWithPermissions[]; loading: boolean }) {
	const client = useQueryClient(); const { message } = App.useApp();
	const [keyword, setKeyword] = useState('');
	const [group, setGroup] = useState<string>();
	const [roleId, setRoleId] = useState<string>();
	const [draft, setDraft] = useState<Record<string, Set<string>> | null>(null);
	const all = useQuery({ queryKey: ['iam-admin-permissions'], queryFn: iamAdminApi.permissions });
	const editing = draft !== null;
	const role = roles.find(r => r.id === roleId) ?? roles[0];
	const granted = useMemo(() => new Map(roles.map(r => [r.id, new Set(r.permissions.map(p => p.code))])), [roles]);
	const current = (id: string) => draft?.[id] ?? granted.get(id) ?? new Set<string>();
	const total = all.data?.length ?? 0;
	const groupOptions = useMemo(() => [...new Set((all.data ?? []).map(p => groupOf(p.code)))]
		.map(g => ({ value: g, label: PERMISSION_GROUP_LABELS[g] ?? g })).sort((x, y) => x.label.localeCompare(y.label, 'vi')), [all.data]);
	const sections = useMemo(() => {
		const kw = keyword.trim().toLowerCase();
		const map = new Map<string, { code: string; name: string }[]>();
		[...(all.data ?? [])].sort((x, y) => x.code.localeCompare(y.code))
			.filter(p => !group || groupOf(p.code) === group)
			.filter(p => !kw || p.code.toLowerCase().includes(kw) || p.name.toLowerCase().includes(kw))
			.forEach(p => map.set(groupOf(p.code), [...(map.get(groupOf(p.code)) ?? []), p]));
		return [...map.entries()].map(([g, items]) => ({ key: g, label: PERMISSION_GROUP_LABELS[g] ?? g, items }))
			.sort((x, y) => x.label.localeCompare(y.label, 'vi'));
	}, [all.data, keyword, group]);
	const setMany = (id: string, codes: string[], on: boolean) => setDraft(d => {
		const next = new Set(d![id]); codes.forEach(c => on ? next.add(c) : next.delete(c));
		return { ...d!, [id]: next };
	});
	const locked = (id: string, code: string) => roles.find(r => r.id === id)?.code === ROLES.ADMIN && code === PERMISSIONS.IAM_ADMIN;
	const changed = roles.filter(r => editing && [...current(r.id)].sort().join() !== [...(granted.get(r.id) ?? [])].sort().join());
	const save = useMutation({
		mutationFn: () => Promise.all(changed.map(r => iamAdminApi.setRolePermissions(r.id, [...current(r.id)]))),
		onSuccess: () => { setDraft(null); client.invalidateQueries({ queryKey: ['iam-admin-roles-permissions'] }); message.success('Đã cập nhật quyền'); },
		onError: e => message.error(String(e)),
	});
	return <Flex gap={16} wrap align="start">
		<div style={{ flex: '0 0 240px', width: 240, maxWidth: '100%' }}>
			<Flex vertical gap={8}>
				{roles.map(r => {
					const active = r.id === role?.id; const count = current(r.id).size; const dirty = changed.some(c => c.id === r.id);
					return <button key={r.id} type="button" onClick={() => setRoleId(r.id)} style={{ textAlign: 'left', cursor: 'pointer', padding: '10px 12px', borderRadius: COLORS.radius.sm, border: `1px solid ${active ? COLORS.emerald.border : COLORS.border.default}`, background: active ? COLORS.emerald.light : COLORS.bg.card, color: COLORS.text.main }}>
						<Flex justify="space-between" align="center"><Typography.Text strong>{r.name}</Typography.Text>{dirty && <Tag color="orange" style={{ marginInlineEnd: 0 }}>Đã sửa</Tag>}</Flex>
						<div style={{ fontSize: 12, color: active ? COLORS.emerald.dark : COLORS.text.muted }}>{count}/{total} quyền</div>
					</button>;
				})}
			</Flex>
		</div>
		<div style={{ flex: '1 1 420px', minWidth: 0 }}>
			<Flex justify="space-between" gap={8} wrap style={{ marginBottom: 12 }}>
				<Flex gap={8} wrap>
					<Select allowClear showSearch optionFilterProp="label" placeholder="Tất cả nhóm" style={{ width: 200 }} value={group} onChange={setGroup} options={groupOptions} />
					<Input.Search allowClear placeholder="Tìm quyền…" style={{ width: 240 }} onChange={e => setKeyword(e.target.value)} />
				</Flex>
				{editing
					? <Flex gap={8}><Button onClick={() => setDraft(null)}>Hủy</Button><Button type="primary" disabled={changed.length === 0} loading={save.isPending} onClick={() => save.mutate()}>Lưu ({changed.length} vai trò)</Button></Flex>
					: <Button disabled={roles.length === 0} onClick={() => setDraft(Object.fromEntries(roles.map(r => [r.id, new Set(granted.get(r.id))])))}>Chỉnh sửa</Button>}
			</Flex>
			<QueryError error={all.error} retry={() => all.refetch()} />
			{(loading || all.isLoading) && <Typography.Text style={{ color: COLORS.text.muted }}>Đang tải…</Typography.Text>}
			{role && sections.map(sec => {
				const codes = sec.items.map(i => i.code); const on = codes.filter(c => current(role.id).has(c)).length;
				return <div key={sec.key} style={{ border: `1px solid ${COLORS.border.default}`, borderRadius: COLORS.radius.sm, marginBottom: 12, overflow: 'hidden' }}>
					<Flex justify="space-between" align="center" style={{ background: COLORS.bg.muted, padding: '8px 12px' }}>
						{editing
							? <Checkbox checked={on === codes.length} indeterminate={on > 0 && on < codes.length} onChange={e => setMany(role.id, codes.filter(c => !locked(role.id, c)), e.target.checked)}><Typography.Text strong style={{ color: COLORS.text.main }}>{sec.label}</Typography.Text></Checkbox>
							: <Typography.Text strong style={{ color: COLORS.text.main }}>{sec.label}</Typography.Text>}
						<Typography.Text style={{ color: COLORS.text.muted, fontSize: 12 }}>{on}/{codes.length}</Typography.Text>
					</Flex>
					<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
						{sec.items.map(p => {
							const has = current(role.id).has(p.code);
							return <div key={p.code} style={{ padding: '8px 12px', borderTop: `1px solid ${COLORS.border.subtle}`, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
								{editing
									? <Checkbox checked={has} disabled={locked(role.id, p.code)} onChange={e => setMany(role.id, [p.code], e.target.checked)} />
									: <span style={{ width: 16, textAlign: 'center', color: has ? COLORS.primary.main : COLORS.text.muted, fontWeight: 700 }}>{has ? '✓' : '–'}</span>}
								<div style={{ minWidth: 0, opacity: !editing && !has ? 0.55 : 1 }}>
									<Typography.Text strong title={p.code}>{p.name}</Typography.Text>
								</div>
							</div>;
						})}
					</div>
				</div>;
			})}
			{!loading && !all.isLoading && sections.length === 0 && <Typography.Text style={{ color: COLORS.text.muted }}>Không có quyền phù hợp bộ lọc.</Typography.Text>}
		</div>
	</Flex>;
}

export function UserRolesModal({ user, roles, onClose }: { user: { id: string; phone: string } | null; roles: RoleWithPermissions[]; onClose: () => void }) {
	const client = useQueryClient(); const { message } = App.useApp();
	const [form] = Form.useForm();
	const scopeType = Form.useWatch('scopeType', form);
	const userId = user?.id;
	// Đơn vị, địa điểm và công ty tra theo tên để không phải nhập/hiển thị UUID.
	const tenants = useQuery({ queryKey: ['iam-scope-tenants'], queryFn: organizationApi.listTenants, enabled: !!user, staleTime: 60_000 });
	const orgUnits = useQuery({ queryKey: ['iam-scope-org-units'], queryFn: () => organizationApi.listOrgUnits(), enabled: !!user, staleTime: 60_000 });
	const workSites = useQuery({ queryKey: ['iam-scope-work-sites'], queryFn: () => workSiteApi.listWorkSites(), enabled: !!user, staleTime: 60_000 });
	const tenantName = (id: string) => tenants.data?.find(t => t.id === id)?.name;
	const scopeOptions = (type: string) => type === SCOPE_TYPES.ORG_UNIT
		? [...new Map((orgUnits.data ?? []).map(u => [u.id, { value: u.id, label: tenants.data && tenants.data.length > 1 ? `${u.name} · ${tenantName(u.tenantId) ?? ''}` : u.name }])).values()]
		: (workSites.data ?? []).map(w => ({ value: w.id, label: tenants.data && tenants.data.length > 1 ? `${w.name} · ${tenantName(w.tenantId) ?? ''}` : w.name }));
	const scopeName = (type: string, id: string | null) => {
		if (!id) return undefined;
		if (type === SCOPE_TYPES.ORG_UNIT) return orgUnits.data?.find(u => u.id === id)?.name;
		if (type === SCOPE_TYPES.WORK_SITE) return workSites.data?.find(w => w.id === id)?.name;
		if (type === SCOPE_TYPES.COMPANY) return tenantName(id);
		return undefined;
	};
	const key = ['iam-admin-assignments', userId];
	const assignments = useQuery({ queryKey: key, queryFn: () => iamAdminApi.assignments(userId!), enabled: !!userId });
	const roleName = (id: string) => roles.find(r => r.id === id)?.name ?? id;
	const assign = useMutation({
		mutationFn: (v: { roleId: string; scopeType: string; scopeId?: string; validFrom: dayjs.Dayjs }) => iamAdminApi.assign(userId!, { ...v, scopeId: v.scopeId || undefined, validFrom: v.validFrom.format('YYYY-MM-DD') }),
		onSuccess: () => { form.resetFields(); form.setFieldsValue({ scopeType: SCOPE_TYPES.COMPANY, validFrom: dayjs() }); client.invalidateQueries({ queryKey: key }); message.success('Đã gán vai trò'); },
		onError: e => message.error(String(e)),
	});
	const revoke = useMutation({
		mutationFn: (id: string) => iamAdminApi.revoke(userId!, id),
		onSuccess: () => { client.invalidateQueries({ queryKey: key }); message.success('Đã thu hồi vai trò'); },
		onError: e => message.error(String(e)),
	});
	return <Modal title={`Vai trò của ${user?.phone ?? ''}`} width={820} open={!!user} onCancel={onClose} footer={null} destroyOnHidden afterOpenChange={o => { if (o) form.setFieldsValue({ scopeType: SCOPE_TYPES.COMPANY, validFrom: dayjs() }); }}>
		<Form form={form} layout="vertical" onFinish={assign.mutate} style={{ background: COLORS.bg.muted, borderRadius: COLORS.radius.sm, padding: 12, marginBottom: 16 }}>
			<Flex gap={12} wrap align="end">
				<Form.Item name="roleId" label="Vai trò" rules={[{ required: true }]} style={{ flex: '1 1 200px', marginBottom: 0 }}><Select options={roles.map(r => ({ value: r.id, label: r.name }))} /></Form.Item>
				<Form.Item name="scopeType" label="Phạm vi dữ liệu" rules={[{ required: true }]} style={{ flex: '1 1 160px', marginBottom: 0 }}><Select onChange={() => form.setFieldValue('scopeId', undefined)} options={Object.values(SCOPE_TYPES).map(v => ({ value: v, label: SCOPE_TYPE_LABELS[v] }))} /></Form.Item>
				{(scopeType === SCOPE_TYPES.ORG_UNIT || scopeType === SCOPE_TYPES.WORK_SITE) && <Form.Item name="scopeId" label={scopeType === SCOPE_TYPES.ORG_UNIT ? 'Đơn vị' : 'Địa điểm'} rules={[{ required: true, message: scopeType === SCOPE_TYPES.ORG_UNIT ? 'Chọn đơn vị' : 'Chọn địa điểm' }]} style={{ flex: '1 1 220px', marginBottom: 0 }}><Select showSearch optionFilterProp="label" options={scopeOptions(scopeType)} loading={orgUnits.isLoading || workSites.isLoading} /></Form.Item>}
				<Form.Item name="validFrom" label="Hiệu lực từ" rules={[{ required: true }]} style={{ flex: '0 1 150px', marginBottom: 0 }}><DatePicker style={{ width: '100%' }} /></Form.Item>
				<Button type="primary" htmlType="submit" loading={assign.isPending}>Gán vai trò</Button>
			</Flex>
		</Form>
		<QueryError error={assignments.error} retry={() => assignments.refetch()} />
		<Table size="small" rowKey="id" loading={assignments.isLoading} dataSource={assignments.data ?? []} locale={{ emptyText: 'Chưa có vai trò nào' }} pagination={false}
			columns={[
				{ title: 'Vai trò', dataIndex: 'roleId', render: v => <Tag style={tagStyle}>{roleName(v)}</Tag> },
				{ title: 'Phạm vi', dataIndex: 'scopeType', render: (v, r) => <span>{SCOPE_TYPE_LABELS[v] ?? v}{scopeName(r.scopeType, r.scopeId) ? <span style={{ color: COLORS.text.muted }}> · {scopeName(r.scopeType, r.scopeId)}</span> : null}</span> },
				{ title: 'Hiệu lực từ', dataIndex: 'validFrom' },
				{ title: 'Đến', dataIndex: 'validTo', render: v => v ?? <Typography.Text style={{ color: COLORS.text.muted }}>Không giới hạn</Typography.Text> },
				{ title: '', width: 110, render: (_, r) => r.validTo && dayjs(r.validTo).isBefore(dayjs()) ? <Tag>Đã thu hồi</Tag> : <Popconfirm title="Thu hồi vai trò này?" onConfirm={() => revoke.mutate(r.id)}><Button size="small" danger>Thu hồi</Button></Popconfirm> },
			]} />
	</Modal>;
}
