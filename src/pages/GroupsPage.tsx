import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Breadcrumb, Button, Empty, Flex, Form, Input, Menu, Modal, Popconfirm, Segmented, Select, Space, Table, Tag, Tree, Typography } from 'antd';
import type { DataNode } from 'antd/es/tree';
import { isAxiosError } from 'axios';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { groupApi, type Group, type GroupJoinRequest, type GroupMember, type GroupRole, type GroupTreeNode, type GroupType, type GroupVisibility } from '../api/groupApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { EmployeeSelect, OperationCard, OperationHeader, TenantPicker, useEmployeeLabel } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { PERMISSIONS } from '../constants/permissions';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { GroupCalendarCard } from './GroupCalendarCard';
import { GroupSuggestions } from './GroupSuggestions';

const TYPE: Record<GroupType, string> = { DEPARTMENT: 'Phòng ban', PROJECT: 'Dự án', INTEREST: 'Sở thích' };
const VISIBILITY: Record<GroupVisibility, { label: string; color: string }> = {
	PUBLIC: { label: 'Công khai', color: 'green' }, PRIVATE: { label: 'Riêng tư', color: 'orange' },
};
const ROLE: Record<GroupRole, { label: string; color: string }> = {
	OWNER: { label: 'Chủ nhóm', color: 'gold' }, ADMIN: { label: 'Quản trị nhóm', color: 'green' }, MEMBER: { label: 'Thành viên', color: 'default' },
};
const fmt = (d: string) => dayjs(d).format('DD/MM/YYYY');
/** Giống backend: cây tối đa 5 cấp. */
const MAX_DEPTH = 5;
const ROOT = '__root__';

type Scope = 'all' | 'mine' | 'tree';

/** Cây nhóm dựng từ danh sách phẳng: con của từng nhóm, tổ tiên, nhóm con cháu và chiều cao cây con. */
function buildTree(nodes: GroupTreeNode[]) {
	const byId = new Map(nodes.map(n => [n.id, n]));
	const children = new Map<string, GroupTreeNode[]>();
	for (const n of nodes) if (n.parentId && byId.has(n.parentId)) children.set(n.parentId, [...(children.get(n.parentId) ?? []), n]);
	const roots = nodes.filter(n => !n.parentId || !byId.has(n.parentId));
	const ancestors = (id: string) => {
		const path: GroupTreeNode[] = [];
		const seen = new Set<string>();
		for (let cur = byId.get(id)?.parentId; cur && byId.has(cur) && !seen.has(cur); cur = byId.get(cur)!.parentId) { seen.add(cur); path.unshift(byId.get(cur)!); }
		return path;
	};
	const descendants = (id: string) => {
		const result = new Set<string>();
		const queue = [...(children.get(id) ?? [])];
		while (queue.length) { const n = queue.shift()!; if (!result.has(n.id)) { result.add(n.id); queue.push(...(children.get(n.id) ?? [])); } }
		return result;
	};
	const height = (id: string, depth = 0): number =>
		depth > MAX_DEPTH * 2 ? 1 : 1 + Math.max(0, ...(children.get(id) ?? []).map(c => height(c.id, depth + 1)));
	return { byId, children, roots, ancestors, descendants, height };
}
interface FormValues { name: string; description?: string; type: GroupType; visibility: GroupVisibility; parentId?: string }

export function GroupsPage() {
	const { hasPermission, user } = useAuth();
	const { message } = App.useApp();
	const client = useQueryClient();
	const operation = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [scope, setScope] = useState<Scope>('all');
	const [search, setSearch] = useState('');
	// `?group=` (từ thông báo hoặc liên kết) mở sẵn một nhóm; đổi tham số khi đang ở trang cũng mở nhóm mới.
	const [searchParams] = useSearchParams();
	const groupParam = searchParams.get('group');
	const [selectedId, setSelectedId] = useState<string | undefined>(groupParam ?? undefined);
	const [lastGroupParam, setLastGroupParam] = useState(groupParam);
	if (groupParam !== lastGroupParam) {
		setLastGroupParam(groupParam);
		if (groupParam) setSelectedId(groupParam);
	}
	const [editing, setEditing] = useState<Group | 'new'>();
	const [busy, setBusy] = useState(false);
	const [adding, setAdding] = useState(false);
	const [newMember, setNewMember] = useState<string>();
	const [moving, setMoving] = useState(false);
	const [newParent, setNewParent] = useState<string>(ROOT);
	const [form] = Form.useForm<FormValues>();
	const employeeLabel = useEmployeeLabel(tenantId);
	const canCreate = hasPermission(PERMISSIONS.GROUP_CREATE);
	const canJoin = hasPermission(PERMISSIONS.GROUP_JOIN);
	const me = user?.employeeId;

	const groups = useQuery({
		queryKey: ['groups', tenantId, scope === 'mine' ? 'mine' : 'all', scope === 'all' ? search : ''],
		queryFn: () => (scope === 'mine' ? groupApi.mine(tenantId!) : groupApi.list(tenantId!, scope === 'all' ? search : '')),
		enabled: !!tenantId, retry: false,
	});
	// Mọi nhóm (không lọc) để mở được nhóm chọn từ cây hoặc từ gợi ý dù danh sách đang lọc.
	const allGroups = useQuery({
		queryKey: ['groups', tenantId, 'all', ''], queryFn: () => groupApi.list(tenantId!, ''), enabled: !!tenantId, retry: false,
	});
	const treeQuery = useQuery({ queryKey: ['group-tree', tenantId], queryFn: () => groupApi.tree(tenantId!), enabled: !!tenantId, retry: false });
	const tree = useMemo(() => buildTree(treeQuery.data ?? []), [treeQuery.data]);
	// Nhóm mình là chủ nhóm/quản trị nhóm: chỉ gắn nhóm con được vào những nhóm này.
	const myGroups = useQuery({ queryKey: ['groups', tenantId, 'mine', ''], queryFn: () => groupApi.mine(tenantId!), enabled: !!tenantId, retry: false });
	const myMemberships = useQueries({
		queries: (myGroups.data ?? []).map(g => ({
			queryKey: ['group-membership', tenantId, g.id], queryFn: () => groupApi.membership(tenantId!, g.id), enabled: !!tenantId,
		})),
	});
	const managedGroups = (myGroups.data ?? []).filter((_, i) => ['OWNER', 'ADMIN'].includes(myMemberships[i]?.data?.role ?? ''));
	// "Nhóm của tôi" không có tìm kiếm phía server nên lọc tại chỗ.
	const list = (groups.data ?? []).filter(g => scope === 'all' || !search || g.name.toLowerCase().includes(search.toLowerCase()));
	const selected = list.find(g => g.id === selectedId) ?? allGroups.data?.find(g => g.id === selectedId);
	const members = useQuery({
		queryKey: ['group-members', tenantId, selectedId], queryFn: () => groupApi.members(tenantId!, selectedId!),
		enabled: !!tenantId && !!selected, retry: false,
	});
	// Vai trò và yêu cầu đang chờ của chính mình: đọc riêng vì nhóm riêng tư không cho người ngoài xem danh sách thành viên.
	const membership = useQuery({
		queryKey: ['group-membership', tenantId, selectedId], queryFn: () => groupApi.membership(tenantId!, selectedId!),
		enabled: !!tenantId && !!selected, retry: false,
	});
	const myRole = membership.data?.role ?? undefined;
	const pendingRequest = !!membership.data?.pendingRequestId;
	const canManage = myRole === 'OWNER' || myRole === 'ADMIN';
	const requests = useQuery({
		queryKey: ['group-requests', tenantId, selectedId], queryFn: () => groupApi.requests(tenantId!, selectedId!),
		enabled: !!tenantId && !!selected && canManage, retry: false,
	});
	// Nhóm riêng tư trả 403 cho người ngoài: đây là trạng thái bình thường, không phải lỗi.
	const membersHidden = isAxiosError(members.error) && members.error.response?.status === 403;
	const isOutsider = !!membership.data && !myRole;
	const nameOf = (id: string) => { const label = employeeLabel(id); return label === id ? 'Nhân viên' : label; };

	async function run<T>(task: () => Promise<T>, ok: string | ((result: T) => string), done?: () => void) {
		setBusy(true);
		try {
			const result = await task();
			message.success(typeof ok === 'string' ? ok : ok(result));
			await Promise.all([client.invalidateQueries({ queryKey: ['groups'] }), client.invalidateQueries({ queryKey: ['group-members'] }),
				client.invalidateQueries({ queryKey: ['group-requests'] }), client.invalidateQueries({ queryKey: ['group-membership'] }),
								client.invalidateQueries({ queryKey: ['group-tree'] }), client.invalidateQueries({ queryKey: ['group-suggestions'] })]);
			done?.();
		} catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}

	function treeNodes(nodes: GroupTreeNode[]): DataNode[] {
		return nodes.map(n => ({
			key: n.id,
			title: <span>{n.name} <Typography.Text type="secondary" style={{ fontSize: 12 }}>({n.memberCount})</Typography.Text>
				{n.visibility === 'PRIVATE' && <Tag color={VISIBILITY.PRIVATE.color} style={{ marginLeft: 6 }}>{VISIBILITY.PRIVATE.label}</Tag>}</span>,
			children: treeNodes(tree.children.get(n.id) ?? []),
		}));
	}

	/** Nhóm cha hợp lệ: nhóm mình quản lý, không phải chính nhóm này hay nhóm con của nó, và cây không vượt 5 cấp. */
	function parentOptions(groupId?: string) {
		const blocked = groupId ? tree.descendants(groupId) : new Set<string>();
		const subtree = groupId ? tree.height(groupId) : 1;
		return managedGroups.filter(g => g.id !== groupId && !blocked.has(g.id) && tree.ancestors(g.id).length + 1 + subtree <= MAX_DEPTH)
			.map(g => ({ value: g.id, label: g.name }));
	}

	function openForm(group?: Group) {
		form.resetFields();
		form.setFieldsValue(group
			? { name: group.name, description: group.description ?? undefined, type: group.type, visibility: group.visibility }
			: { type: 'PROJECT', visibility: 'PUBLIC' });
		setEditing(group ?? 'new');
	}

	function save(v: FormValues) {
		if (editing === 'new') {
			return run(() => groupApi.create(tenantId!, { name: v.name, description: v.description || undefined, type: v.type, visibility: v.visibility, parentId: v.parentId }),
				'Đã tạo nhóm', () => setEditing(undefined));
		}
		const id = editing!.id;
		return run(() => groupApi.update(tenantId!, id, { name: v.name, description: v.description ?? '', visibility: v.visibility }),
			'Đã lưu nhóm', () => setEditing(undefined));
	}

	return <>
		<OperationHeader eyebrow="NHÓM" title="Nhóm" description="Phòng ban, dự án và nhóm sở thích: tham gia nhóm, duyệt thành viên mới và phân vai trò trong nhóm."
			actions={canCreate ? <Button type="primary" disabled={!tenantId} onClick={() => openForm()}>+ Tạo nhóm</Button> : undefined} />
		<TenantPicker value={tenantId} onChange={v => { setTenantId(v); setSelectedId(undefined); }} options={operation.tenantOptions} error={operation.error} />
		<Flex gap={16} align="flex-start" wrap>
			<div style={{ width: 300, flex: '0 0 300px' }}>
				<OperationCard title="Danh sách nhóm">
					<Space orientation="vertical" style={{ width: '100%', marginBottom: 8 }}>
						<Segmented<Scope> block value={scope} onChange={setScope}
							options={[{ label: 'Tất cả', value: 'all' }, { label: 'Của tôi', value: 'mine' }, { label: 'Cây nhóm', value: 'tree' }]} />
						{scope !== 'tree' && <Input.Search allowClear placeholder="Tìm theo tên nhóm" onSearch={value => setSearch(value.trim())} />}
					</Space>
					<QueryError error={scope === 'tree' ? treeQuery.error : groups.error} retry={() => (scope === 'tree' ? treeQuery.refetch() : groups.refetch())} />
					{scope === 'tree'
						? (!treeQuery.isLoading && !tree.roots.length
							? <Empty description="Chưa có nhóm nào" />
							: <Tree blockNode showLine defaultExpandAll key={treeQuery.dataUpdatedAt} selectedKeys={selectedId ? [selectedId] : []}
								onSelect={keys => { if (keys[0]) setSelectedId(String(keys[0])); }} treeData={treeNodes(tree.roots)} />)
						: !groups.isLoading && !list.length
							? <Empty description={scope === 'mine' ? 'Bạn chưa tham gia nhóm nào' : 'Chưa có nhóm nào'} />
							: <Menu mode="inline" style={{ border: 0 }} selectedKeys={selectedId ? [selectedId] : []} onClick={e => setSelectedId(e.key)}
								items={list.map(g => ({ key: g.id, label: <Flex justify="space-between" align="center" gap={8}>
									<Typography.Text ellipsis>{g.name}</Typography.Text>
									{g.visibility === 'PRIVATE' && <Tag color={VISIBILITY.PRIVATE.color}>{VISIBILITY.PRIVATE.label}</Tag>}
								</Flex> }))} />}
				</OperationCard>
			</div>
			<div style={{ flex: 1, minWidth: 320 }}>
				{!selected
					? <Space orientation="vertical" size={16} style={{ width: '100%' }}>
						<OperationCard><Empty description="Chọn một nhóm ở danh sách bên trái để xem thành viên" /></OperationCard>
						{tenantId && <GroupSuggestions tenantId={tenantId} canJoin={canJoin} onOpen={setSelectedId} />}
					</Space>
					: <Space orientation="vertical" size={16} style={{ width: '100%' }}>
						<OperationCard title={selected.name}>
							<Space wrap style={{ marginBottom: 8 }}>
								<Tag>{TYPE[selected.type]}</Tag>
								<Tag color={VISIBILITY[selected.visibility].color}>{VISIBILITY[selected.visibility].label}</Tag>
								{myRole && <Tag color={ROLE[myRole].color}>{`Bạn là ${ROLE[myRole].label.toLowerCase()}`}</Tag>}
							</Space>
							{tree.ancestors(selected.id).length > 0 && <Breadcrumb style={{ marginBottom: 8 }} items={[
								...tree.ancestors(selected.id).map(a => ({ title: <Typography.Link onClick={() => setSelectedId(a.id)}>{a.name}</Typography.Link> })),
								{ title: selected.name },
							]} />}
							<Typography.Paragraph type="secondary">{selected.description || 'Chưa có mô tả.'}</Typography.Paragraph>
							{!!tree.children.get(selected.id)?.length && <div style={{ marginBottom: 12 }}>
								<Typography.Text type="secondary">Nhóm con: </Typography.Text>
								{tree.children.get(selected.id)!.map(c => <Tag key={c.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedId(c.id)}>{c.name}</Tag>)}
							</div>}
							<Space wrap>
								{isOutsider && canJoin && pendingRequest && <Button disabled>Đang chờ chủ nhóm duyệt</Button>}
								{isOutsider && canJoin && !pendingRequest && <Button type="primary" loading={busy}
									onClick={() => run(() => groupApi.join(tenantId!, selected.id), r => r.joined ? 'Bạn đã vào nhóm' : 'Đã gửi yêu cầu, chờ chủ nhóm duyệt')}>
									{selected.visibility === 'PRIVATE' ? 'Gửi yêu cầu tham gia' : 'Tham gia nhóm'}
								</Button>}
								{canManage && <Button onClick={() => openForm(selected)}>Sửa nhóm</Button>}
								{canManage && <Button onClick={() => { setNewParent(selected.parentId && tree.byId.has(selected.parentId) ? selected.parentId : ROOT); setMoving(true); }}>Chuyển nhóm</Button>}
								{myRole && me && <Popconfirm title="Rời khỏi nhóm này?" okText="Rời nhóm" cancelText="Hủy"
									onConfirm={() => run(() => groupApi.removeMember(tenantId!, selected.id, me), 'Đã rời nhóm')}>
									<Button>Rời nhóm</Button>
								</Popconfirm>}
								{myRole === 'OWNER' && <Popconfirm title="Xóa nhóm?" okText="Xóa nhóm" cancelText="Hủy"
									description={tree.children.get(selected.id)?.length ? 'Nhóm còn nhóm con: hãy chuyển hoặc xóa nhóm con trước.' : 'Thành viên không còn thấy nhóm; lịch của nhóm sẽ bị hủy.'}
									okButtonProps={{ danger: true }} onConfirm={() => run(() => groupApi.remove(tenantId!, selected.id), 'Đã xóa nhóm', () => setSelectedId(undefined))}>
									<Button danger>Xóa nhóm</Button>
								</Popconfirm>}
							</Space>
						</OperationCard>

						{myRole && tenantId && <GroupCalendarCard tenantId={tenantId} groupId={selected.id} />}

						{canManage && !!requests.data?.length && <OperationCard title={`Yêu cầu tham gia (${requests.data.length})`}>
							<QueryError error={requests.error} retry={() => requests.refetch()} />
							<Table<GroupJoinRequest> rowKey="id" size="small" pagination={false} dataSource={requests.data}
								columns={[
									{ title: 'Người gửi', render: (_, r) => nameOf(r.employeeId) },
									{ title: 'Gửi lúc', render: (_, r) => fmt(r.createdAt) },
									{ title: '', render: (_, r) => <Space size={4}>
										<Button size="small" type="primary" loading={busy} onClick={() => run(() => groupApi.review(tenantId!, selected.id, r.id, true), 'Đã duyệt vào nhóm')}>Duyệt</Button>
										<Button size="small" loading={busy} onClick={() => run(() => groupApi.review(tenantId!, selected.id, r.id, false), 'Đã từ chối yêu cầu')}>Từ chối</Button>
									</Space> },
								]} />
						</OperationCard>}

						<OperationCard title={`Thành viên${members.data ? ` (${members.data.length})` : ''}`}>
							{membersHidden
								? <Alert type="info" showIcon title="Nhóm riêng tư" description="Chỉ thành viên mới xem được danh sách. Gửi yêu cầu tham gia và chờ chủ nhóm duyệt." />
								: <>
									{canManage && <Button type="primary" style={{ marginBottom: 12 }} onClick={() => { setNewMember(undefined); setAdding(true); }}>+ Thêm thành viên</Button>}
									<QueryError error={members.error} retry={() => members.refetch()} />
									<Table<GroupMember> rowKey="employeeId" size="small" loading={members.isLoading} dataSource={members.data ?? []} pagination={false} scroll={{ x: 640 }}
										locale={{ emptyText: <Empty description="Nhóm chưa có thành viên" /> }}
										columns={[
											{ title: 'Nhân viên', width: 240, render: (_, m) => <span>{m.fullName ?? nameOf(m.employeeId)}{m.employeeId === me && <Typography.Text type="secondary"> (bạn)</Typography.Text>}</span> },
											{ title: 'Vai trò', width: 180, render: (_, m) => myRole === 'OWNER'
												? <Select<GroupRole> size="small" style={{ width: 150 }} value={m.role} disabled={busy}
													onChange={role => run(() => groupApi.changeRole(tenantId!, selected.id, m.employeeId, role), 'Đã đổi vai trò')}
													options={(Object.keys(ROLE) as GroupRole[]).map(value => ({ value, label: ROLE[value].label }))} />
												: <Tag color={ROLE[m.role].color}>{ROLE[m.role].label}</Tag> },
											{ title: 'Vào nhóm', width: 120, render: (_, m) => fmt(m.joinedAt) },
											{ title: '', render: (_, m) => canManage && m.employeeId !== me && (m.role !== 'OWNER' || myRole === 'OWNER')
												? <Popconfirm title="Xóa thành viên khỏi nhóm?" okText="Xóa" cancelText="Hủy"
													onConfirm={() => run(() => groupApi.removeMember(tenantId!, selected.id, m.employeeId), 'Đã xóa khỏi nhóm')}>
													<Button size="small" type="link" danger>Xóa khỏi nhóm</Button>
												</Popconfirm>
												: null },
										]} />
								</>}
						</OperationCard>
					</Space>}
			</div>
		</Flex>

		<Modal title={`Thêm thành viên vào ${selected?.name ?? 'nhóm'}`} open={adding} onCancel={() => setAdding(false)} destroyOnHidden
			okText="Thêm vào nhóm" cancelText="Hủy" confirmLoading={busy} okButtonProps={{ disabled: !newMember }}
			onOk={() => run(() => groupApi.addMember(tenantId!, selected!.id, newMember!), 'Đã thêm vào nhóm', () => setAdding(false))}>
			<Space orientation="vertical" style={{ width: '100%' }}>
				<EmployeeSelect tenantId={tenantId} value={newMember} onChange={setNewMember} style={{ width: '100%' }} placeholder="Gõ mã hoặc tên nhân viên" />
				<Typography.Text type="secondary">Người được thêm vào nhóm với vai trò Thành viên. Nếu họ đang chờ duyệt, yêu cầu sẽ được duyệt luôn.</Typography.Text>
			</Space>
		</Modal>

		<Modal title={`Chuyển ${selected?.name ?? 'nhóm'}`} open={moving} onCancel={() => setMoving(false)} destroyOnHidden
			okText="Chuyển" cancelText="Hủy" confirmLoading={busy}
			onOk={() => run(() => groupApi.move(tenantId!, selected!.id, newParent === ROOT ? null : newParent), 'Đã chuyển nhóm', () => setMoving(false))}>
			<Space orientation="vertical" style={{ width: '100%' }}>
				<Select style={{ width: '100%' }} value={newParent} onChange={setNewParent}
					options={[{ value: ROOT, label: 'Không thuộc nhóm nào (đưa lên gốc)' }, ...(selected ? parentOptions(selected.id) : [])]} />
				<Typography.Text type="secondary">
					Nhóm con của nhóm này đi theo. Chỉ chọn được nhóm bạn là chủ nhóm hoặc quản trị nhóm, không chọn được chính nhóm này hay nhóm con của nó.
				</Typography.Text>
			</Space>
		</Modal>

		<Modal title={editing === 'new' ? 'Tạo nhóm' : 'Sửa nhóm'} open={!!editing} onCancel={() => setEditing(undefined)} onOk={() => form.submit()}
			confirmLoading={busy} okText={editing === 'new' ? 'Tạo nhóm' : 'Lưu'} cancelText="Hủy" destroyOnHidden>
			<Form form={form} layout="vertical" onFinish={save}>
				<Form.Item name="name" label="Tên nhóm" rules={[{ required: true, whitespace: true, message: 'Nhập tên nhóm' }]}>
					<Input maxLength={255} placeholder="Ví dụ: Phòng Kỹ thuật" />
				</Form.Item>
				<Form.Item name="description" label="Mô tả"><Input.TextArea rows={3} maxLength={2000} placeholder="Nhóm này dùng để làm gì?" /></Form.Item>
				<Form.Item name="type" label="Loại nhóm" extra={editing !== 'new' ? 'Không đổi được loại nhóm sau khi tạo.' : undefined}>
					<Select disabled={editing !== 'new'} options={(Object.keys(TYPE) as GroupType[]).map(value => ({ value, label: TYPE[value] }))} />
				</Form.Item>
				<Form.Item name="visibility" label="Ai được vào nhóm">
					<Select options={[{ value: 'PUBLIC', label: 'Công khai — ai cũng vào được' }, { value: 'PRIVATE', label: 'Riêng tư — cần chủ nhóm duyệt' }]} />
				</Form.Item>
				{editing === 'new' && <Form.Item name="parentId" label="Thuộc nhóm (tùy chọn)"
					extra="Chỉ chọn được nhóm bạn là chủ nhóm hoặc quản trị nhóm; cây nhóm tối đa 5 cấp.">
					<Select allowClear placeholder="Không thuộc nhóm nào" options={parentOptions()} />
				</Form.Item>}
			</Form>
		</Modal>
	</>;
}
