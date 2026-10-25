import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Empty, Flex, Form, Input, Menu, Modal, Popconfirm, Segmented, Select, Space, Table, Tag, Typography } from 'antd';
import { isAxiosError } from 'axios';
import dayjs from 'dayjs';
import { useState } from 'react';
import { groupApi, type Group, type GroupJoinRequest, type GroupMember, type GroupRole, type GroupType, type GroupVisibility } from '../api/groupApi';
import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { EmployeeSelect, OperationCard, OperationHeader, TenantPicker, useEmployeeLabel } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { PERMISSIONS } from '../constants/permissions';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';

const TYPE: Record<GroupType, string> = { DEPARTMENT: 'Phòng ban', PROJECT: 'Dự án', INTEREST: 'Sở thích' };
const VISIBILITY: Record<GroupVisibility, { label: string; color: string }> = {
	PUBLIC: { label: 'Công khai', color: 'green' }, PRIVATE: { label: 'Riêng tư', color: 'orange' },
};
const ROLE: Record<GroupRole, { label: string; color: string }> = {
	OWNER: { label: 'Chủ nhóm', color: 'gold' }, ADMIN: { label: 'Quản trị nhóm', color: 'green' }, MEMBER: { label: 'Thành viên', color: 'default' },
};
const fmt = (d: string) => dayjs(d).format('DD/MM/YYYY');

type Scope = 'all' | 'mine';
interface FormValues { name: string; description?: string; type: GroupType; visibility: GroupVisibility; parentId?: string }

export function GroupsPage() {
	const { hasPermission, user } = useAuth();
	const { message } = App.useApp();
	const client = useQueryClient();
	const operation = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [scope, setScope] = useState<Scope>('all');
	const [search, setSearch] = useState('');
	const [selectedId, setSelectedId] = useState<string>();
	const [editing, setEditing] = useState<Group | 'new'>();
	const [busy, setBusy] = useState(false);
	const [adding, setAdding] = useState(false);
	const [newMember, setNewMember] = useState<string>();
	const [form] = Form.useForm<FormValues>();
	const employeeLabel = useEmployeeLabel(tenantId);
	const canCreate = hasPermission(PERMISSIONS.GROUP_CREATE);
	const canJoin = hasPermission(PERMISSIONS.GROUP_JOIN);
	const me = user?.employeeId;

	const groups = useQuery({
		queryKey: ['groups', tenantId, scope, scope === 'all' ? search : ''],
		queryFn: () => (scope === 'mine' ? groupApi.mine(tenantId!) : groupApi.list(tenantId!, search)),
		enabled: !!tenantId, retry: false,
	});
	// "Nhóm của tôi" không có tìm kiếm phía server nên lọc tại chỗ.
	const list = (groups.data ?? []).filter(g => scope === 'all' || !search || g.name.toLowerCase().includes(search.toLowerCase()));
	const selected = list.find(g => g.id === selectedId);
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
				client.invalidateQueries({ queryKey: ['group-requests'] }), client.invalidateQueries({ queryKey: ['group-membership'] })]);
			done?.();
		} catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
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
							options={[{ label: 'Tất cả nhóm', value: 'all' }, { label: 'Nhóm của tôi', value: 'mine' }]} />
						<Input.Search allowClear placeholder="Tìm theo tên nhóm" onSearch={value => setSearch(value.trim())} />
					</Space>
					<QueryError error={groups.error} retry={() => groups.refetch()} />
					{!groups.isLoading && !list.length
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
					? <OperationCard><Empty description="Chọn một nhóm ở danh sách bên trái để xem thành viên" /></OperationCard>
					: <Space orientation="vertical" size={16} style={{ width: '100%' }}>
						<OperationCard title={selected.name}>
							<Space wrap style={{ marginBottom: 8 }}>
								<Tag>{TYPE[selected.type]}</Tag>
								<Tag color={VISIBILITY[selected.visibility].color}>{VISIBILITY[selected.visibility].label}</Tag>
								{myRole && <Tag color={ROLE[myRole].color}>{`Bạn là ${ROLE[myRole].label.toLowerCase()}`}</Tag>}
							</Space>
							<Typography.Paragraph type="secondary">{selected.description || 'Chưa có mô tả.'}</Typography.Paragraph>
							<Space wrap>
								{isOutsider && canJoin && pendingRequest && <Button disabled>Đang chờ chủ nhóm duyệt</Button>}
								{isOutsider && canJoin && !pendingRequest && <Button type="primary" loading={busy}
									onClick={() => run(() => groupApi.join(tenantId!, selected.id), r => r.joined ? 'Bạn đã vào nhóm' : 'Đã gửi yêu cầu, chờ chủ nhóm duyệt')}>
									{selected.visibility === 'PRIVATE' ? 'Gửi yêu cầu tham gia' : 'Tham gia nhóm'}
								</Button>}
								{canManage && <Button onClick={() => openForm(selected)}>Sửa nhóm</Button>}
								{myRole && me && <Popconfirm title="Rời khỏi nhóm này?" okText="Rời nhóm" cancelText="Hủy"
									onConfirm={() => run(() => groupApi.removeMember(tenantId!, selected.id, me), 'Đã rời nhóm')}>
									<Button>Rời nhóm</Button>
								</Popconfirm>}
								{myRole === 'OWNER' && <Popconfirm title="Xóa nhóm?" description="Thành viên không còn thấy nhóm; lịch của nhóm sẽ bị hủy." okText="Xóa nhóm" cancelText="Hủy"
									okButtonProps={{ danger: true }} onConfirm={() => run(() => groupApi.remove(tenantId!, selected.id), 'Đã xóa nhóm', () => setSelectedId(undefined))}>
									<Button danger>Xóa nhóm</Button>
								</Popconfirm>}
							</Space>
						</OperationCard>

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
				{editing === 'new' && <Form.Item name="parentId" label="Thuộc nhóm (tùy chọn)">
					<Select allowClear placeholder="Không thuộc nhóm nào" options={(groups.data ?? []).map(g => ({ value: g.id, label: g.name }))} />
				</Form.Item>}
			</Form>
		</Modal>
	</>;
}
