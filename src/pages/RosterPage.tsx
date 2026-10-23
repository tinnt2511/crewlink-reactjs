import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, DatePicker, Empty, Flex, Modal, Popconfirm, Select, Space, Table, Tabs, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { rosterApi, type RosterSlot, type SwapCycleProposal, type SwapCycleStatus } from '../api/rosterApi';
import { useAuth } from '../auth/AuthContext';
import { EmployeeSelect, OperationCard, OperationHeader, TenantPicker, useEmployeeLabel } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { PERMISSIONS } from '../constants/permissions';
import { useCompanyState } from '../hooks/useCompany';
import { SkillConfig, SlotCreateModal, SlotMembersEditor } from './RosterConfig';
import { useOperationOptions } from '../hooks/useOperationOptions';

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const STATUS: Record<SwapCycleStatus, { label: string; color: string }> = {
	PROPOSED: { label: 'Chờ phản hồi', color: 'gold' }, ACCEPTED: { label: 'Đã đổi ca', color: 'green' }, REJECTED: { label: 'Bị từ chối', color: 'red' },
	EXPIRED: { label: 'Hết hạn', color: 'default' }, CANCELLED: { label: 'Đã huỷ', color: 'default' },
};
const PARTICIPANT: Record<string, { label: string; color: string }> = { PENDING: { label: 'Chờ', color: 'gold' }, ACCEPTED: { label: 'Đã đồng ý', color: 'green' }, REJECTED: { label: 'Từ chối', color: 'red' } };
const time = (iso: string) => dayjs(iso).format('HH:mm');
const hoursLeft = (iso: string) => Math.max(0, Math.ceil(dayjs(iso).diff(dayjs(), 'minute') / 60));

export function RosterPage() {
	const { hasPermission, user } = useAuth();
	const { message } = App.useApp();
	const client = useQueryClient();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const employeeLabel = useEmployeeLabel(tenantId);
	const [weekStart, setWeekStart] = useState(dayjs().startOf('week').add(1, 'day'));
	const [actorId, setActorId] = useState<string | undefined>(user?.employeeId ?? undefined);
	const [mineOnly, setMineOnly] = useState(true);
	const [cell, setCell] = useState<RosterSlot>();
	const [absentId, setAbsentId] = useState<string>();
	const from = weekStart.format('YYYY-MM-DD');
	const to = weekStart.add(6, 'day').format('YYYY-MM-DD');
	const canGraph = hasPermission(PERMISSIONS.GRAPH_ROSTER_QUERY);
	const canSwap = hasPermission(PERMISSIONS.ROSTER_SWAP);
	const canConfigure = hasPermission(PERMISSIONS.ROSTER_CONFIGURE);
	const [creating, setCreating] = useState(false);
	const enabled = !!tenantId;

	const lines = useQuery({ queryKey: ['roster-lines', tenantId], queryFn: () => rosterApi.lines(tenantId!), enabled });
	const skills = useQuery({ queryKey: ['roster-skills', tenantId], queryFn: () => rosterApi.skills(tenantId!), enabled });
	const slots = useQuery({ queryKey: ['roster-slots', tenantId, from, to], queryFn: () => rosterApi.slots(tenantId!, from, to), enabled });
	const proposals = useQuery({ queryKey: ['roster-proposals', tenantId, mineOnly && actorId ? actorId : 'all'], queryFn: () => rosterApi.proposals(tenantId!, mineOnly ? actorId : undefined), enabled });
	const cycles = useQuery({ queryKey: ['roster-cycles', tenantId, from, to, actorId], queryFn: () => rosterApi.swapCycles(tenantId!, from, to, actorId), enabled: enabled && canGraph });
	const shortages = useQuery({ queryKey: ['roster-shortages', tenantId, from, to], queryFn: () => rosterApi.shortages(tenantId!, from, to), enabled: enabled && canGraph, retry: false });
	const shortageBySlot = useMemo(() => new Map((shortages.data ?? []).map(s => [s.slotId, s])), [shortages.data]);
	const training = useQuery({ queryKey: ['roster-cross-training', tenantId], queryFn: () => rosterApi.crossTraining(tenantId!), enabled: enabled && canGraph, retry: false });
	const risks = useQuery({ queryKey: ['roster-risks', tenantId], queryFn: () => rosterApi.skillRisks(tenantId!), enabled: enabled && canGraph });
	const replacements = useQuery({ queryKey: ['roster-replacements', tenantId, cell?.id, absentId], queryFn: () => rosterApi.replacements(tenantId!, cell!.id, absentId), enabled: enabled && canGraph && !!cell && !!absentId });

	const lineName = (id: string) => lines.data?.find(l => l.id === id)?.name ?? 'Dây chuyền';
	const skillName = (id: string) => skills.data?.find(s => s.id === id)?.name ?? 'Kỹ năng';
	const slotLabel = (id: string) => { const s = slots.data?.find(x => x.id === id); return s ? `${WEEKDAY[dayjs(s.workDate).day()]} ${dayjs(s.workDate).format('DD/MM')} ${time(s.startAt)}–${time(s.endAt)} · ${lineName(s.lineId)}` : 'Ô ca ngoài tuần đang xem'; };

	const refreshProposals = () => client.invalidateQueries({ queryKey: ['roster-proposals'] });
	const fail = (e: unknown) => message.error(getApiErrorMessage(e));
	const propose = useMutation({
		mutationFn: (steps: { employeeId: string; givesSlotId: string; receivesSlotId: string }[]) => rosterApi.propose(tenantId!, { proposerEmployeeId: actorId!, steps }),
		onSuccess: () => { message.success('Đã gửi đề nghị đổi ca cho những người trong vòng'); refreshProposals(); }, onError: fail,
	});
	const respond = useMutation({
		mutationFn: (v: { id: string; decision: 'ACCEPT' | 'REJECT' }) => rosterApi.respond(tenantId!, v.id, actorId!, v.decision),
		onSuccess: (p) => { message.success(p.status === 'ACCEPTED' ? 'Tất cả đã đồng ý, ô ca đã được đổi' : 'Đã ghi nhận phản hồi'); refreshProposals(); client.invalidateQueries({ queryKey: ['roster-slots'] }); }, onError: fail,
	});
	const cancel = useMutation({ mutationFn: (id: string) => rosterApi.cancel(tenantId!, id, actorId!), onSuccess: () => { message.success('Đã huỷ đề nghị'); refreshProposals(); }, onError: fail });
	const want = useMutation({ mutationFn: (slotId: string) => rosterApi.createSwapWant(tenantId!, actorId!, slotId), onSuccess: () => message.success('Đã ghi nguyện vọng nhận ca này'), onError: fail });

	// Lưới tuần: mỗi dây chuyền là một bảng, hàng là khung giờ, cột là ngày.
	const days = useMemo(() => Array.from({ length: 7 }, (_, i) => weekStart.add(i, 'day')), [weekStart]);
	const byLine = useMemo(() => {
		const map = new Map<string, RosterSlot[]>();
		(slots.data ?? []).forEach(s => map.set(s.lineId, [...(map.get(s.lineId) ?? []), s]));
		return [...map.entries()];
	}, [slots.data]);

	const visibleProposals = proposals.data ?? [];
	const needsActor = !actorId;

	function renderGrid(lineId: string, list: RosterSlot[]) {
		const rows = [...new Set(list.map(s => `${time(s.startAt)}–${time(s.endAt)}`))].sort();
		const req = lines.data?.find(l => l.id === lineId)?.requirements ?? {};
		return <OperationCard key={lineId} title={`Dây chuyền: ${lineName(lineId)}`}>
			<Space wrap style={{ marginBottom: 8 }}>{Object.entries(req).map(([id, lvl]) => <Tag key={id} color="blue">{skillName(id)} ≥ {lvl}</Tag>)}</Space>
			<div style={{ overflowX: 'auto' }}><table style={{ width: '100%', minWidth: 640, borderCollapse: 'collapse' }}>
				<thead><tr><th style={{ textAlign: 'left', padding: 6 }}>Ca</th>{days.map(d => <th key={d.format()} style={{ padding: 6 }}>{WEEKDAY[d.day()]} {d.format('DD/MM')}</th>)}</tr></thead>
				<tbody>{rows.map(r => <tr key={r}><td style={{ padding: 6, whiteSpace: 'nowrap' }}>{r}</td>{days.map(d => {
					const s = list.find(x => x.workDate === d.format('YYYY-MM-DD') && `${time(x.startAt)}–${time(x.endAt)}` === r);
					return <td key={d.format()} style={{ padding: 4, borderTop: '1px solid #f3f4f6', verticalAlign: 'top' }}>
						{s ? <Button type="text" size="small" onClick={() => { setCell(s); setAbsentId(undefined); }} style={{ height: 'auto', whiteSpace: 'normal', textAlign: 'left' }}>
							{s.memberIds.map(id => <Tag key={id} style={{ margin: 1 }}>{employeeLabel(id).split(' · ')[1] ?? employeeLabel(id)}</Tag>)}{shortageBySlot.get(s.id) ? <Tag color="red" style={{ margin: 1 }}>Thiếu {shortageBySlot.get(s.id)!.missing}</Tag> : (s.minMembers ?? 0) > s.memberIds.length ? <Tag color="gold" style={{ margin: 1 }}>Thiếu {(s.minMembers ?? 0) - s.memberIds.length}</Tag> : s.memberIds.length === 0 ? <Tag color="gold" style={{ margin: 1 }}>Chưa xếp người</Tag> : null}
						</Button> : null}
					</td>;
				})}</tr>)}</tbody>
			</table></div>
		</OperationCard>;
	}

	const proposalCard = (p: SwapCycleProposal) => {
		const me = p.participants.find(x => x.employeeId === actorId);
		const open = p.status === 'PROPOSED';
		return <OperationCard key={p.id} title={`Vòng ${p.steps.length} người`}>
			<Flex gap={8} wrap align="center" style={{ marginBottom: 8 }}>
				<Tag color={STATUS[p.status].color}>{STATUS[p.status].label}</Tag>
				{open && <Typography.Text type="secondary">Còn {hoursLeft(p.expiresAt)} giờ để trả lời</Typography.Text>}
				{p.reason && !open && <Typography.Text type="secondary">{p.reason}</Typography.Text>}
			</Flex>
			<Flex gap={8} wrap align="stretch">{p.steps.map((s, i) => {
				const part = p.participants.find(x => x.employeeId === s.employeeId);
				return <Flex key={s.employeeId} align="center" gap={8}>
					<div style={{ border: `1px solid ${s.employeeId === actorId ? '#059669' : '#e5e7eb'}`, background: s.employeeId === actorId ? '#def8ed' : undefined, borderRadius: 6, padding: '8px 10px', minWidth: 190 }}>
						<strong>{s.employeeName}</strong> {part && <Tag color={PARTICIPANT[part.status].color}>{PARTICIPANT[part.status].label}</Tag>}
						<div style={{ fontSize: 12 }}>Nhường: {WEEKDAY[dayjs(s.givesDate).day()]} {dayjs(s.givesDate).format('DD/MM')} {time(s.givesStartAt)}–{time(s.givesEndAt)} · {s.givesLineName}</div>
						<div style={{ fontSize: 12 }}>Nhận: {WEEKDAY[dayjs(s.receivesDate).day()]} {dayjs(s.receivesDate).format('DD/MM')} {time(s.receivesStartAt)}–{time(s.receivesEndAt)} · {s.receivesLineName}</div>
					</div>{i < p.steps.length - 1 && <span aria-hidden>→</span>}
				</Flex>;
			})}</Flex>
			{open && canSwap && actorId && <Flex gap={8} style={{ marginTop: 10 }}>
				{me?.status === 'PENDING' && <><Button type="primary" loading={respond.isPending} onClick={() => respond.mutate({ id: p.id, decision: 'ACCEPT' })}>Đồng ý đổi ca</Button>
					<Popconfirm title="Từ chối đề nghị này?" description="Từ chối của một người sẽ kết thúc cả vòng." okText="Từ chối" cancelText="Quay lại" onConfirm={() => respond.mutate({ id: p.id, decision: 'REJECT' })}><Button danger>Từ chối</Button></Popconfirm></>}
				{p.proposerEmployeeId === actorId && <Popconfirm title="Huỷ đề nghị?" okText="Huỷ đề nghị" cancelText="Quay lại" onConfirm={() => cancel.mutate(p.id)}><Button>Huỷ đề nghị</Button></Popconfirm>}
			</Flex>}
		</OperationCard>;
	};

	return <>
		<OperationHeader eyebrow="CHẤM CÔNG" title="Lịch ca & đổi ca" description="Xếp ô ca theo dây chuyền, tìm người thay và đổi ca vòng giữa 2–4 người." actions={canConfigure && tenantId ? <Button type="primary" onClick={() => setCreating(true)}>+ Tạo ô ca</Button> : undefined} />
		<Flex gap={16} wrap align="end" style={{ marginBottom: 16 }}>
			<TenantPicker value={tenantId} onChange={id => { setTenantId(id); setActorId(user?.employeeId ?? undefined); }} options={options.tenantOptions} error={options.error} />
			<Space orientation="vertical"><span>Tuần bắt đầu từ</span><DatePicker value={weekStart} format="DD/MM/YYYY" allowClear={false} onChange={d => d && setWeekStart(d.startOf('week').add(1, 'day'))} picker="week" /></Space>
			{!user?.employeeId && canSwap && <Space orientation="vertical"><span>Thao tác với tư cách</span><EmployeeSelect tenantId={tenantId} value={actorId} onChange={setActorId} /></Space>}
		</Flex>
		{!tenantId ? <Alert type="info" showIcon title="Chọn công ty để xem lịch ca." /> : <Tabs items={[
			{ key: 'grid', label: 'Lịch ô ca', children: <>
				<QueryError error={slots.error} retry={() => slots.refetch()} />
				{byLine.length === 0 && !slots.isLoading ? <Empty description="Tuần này chưa có ô ca nào" /> : byLine.map(([id, list]) => renderGrid(id, list))}
			</> },
			{ key: 'cycles', label: `Đổi ca vòng${proposals.data?.filter(p => p.status === 'PROPOSED').length ? ` (${proposals.data.filter(p => p.status === 'PROPOSED').length})` : ''}`, children: <Flex vertical gap={16}>
				{needsActor && canSwap && <Alert type="warning" showIcon title="Chọn nhân viên ở trên để gửi đề nghị hoặc phản hồi." />}
				<OperationCard title="Đề xuất sẵn từ đồ thị">
					{!canGraph ? <Alert type="info" showIcon title="Tài khoản chưa có quyền xem gợi ý đổi ca vòng." /> : <>
						<QueryError error={cycles.error} retry={() => cycles.refetch()} />
						<Typography.Paragraph type="secondary">Chuỗi 2–4 người trong tuần đã chọn, mỗi người đủ kỹ năng, không trùng ca, đủ giờ nghỉ và không vượt trần làm thêm. Chuỗi ngắn xếp trước. Gửi đề nghị thì cần tất cả mọi người trong vòng (kể cả bạn) đồng ý.</Typography.Paragraph>
						{(cycles.data ?? []).length === 0 && !cycles.isLoading ? <Empty description="Tuần này chưa có chuỗi đổi ca phù hợp" /> :
							[...(cycles.data ?? [])].sort((a, b) => a.length - b.length).map((c, i) => <div key={i} style={{ border: '1px solid #e5e7eb', borderRadius: 6, padding: 10, marginBottom: 8 }}>
								<Tag color="blue">{c.length === 2 ? 'Đổi trực tiếp' : `Vòng ${c.length} người`}</Tag>
								{c.steps.map((s, j) => <div key={s.employeeId} style={{ fontSize: 13 }}>{j + 1}. <strong>{s.fullName}</strong>: nhường {slotLabel(s.givesSlotId)}, nhận {slotLabel(s.receivesSlotId)}</div>)}
								{canSwap && <Button type="primary" size="small" style={{ marginTop: 8 }} disabled={!actorId || !c.steps.some(s => s.employeeId === actorId)} loading={propose.isPending}
									onClick={() => propose.mutate(c.steps.map(s => ({ employeeId: s.employeeId, givesSlotId: s.givesSlotId, receivesSlotId: s.receivesSlotId })))}>
									{c.steps.some(s => s.employeeId === actorId) ? `Gửi đề nghị cho cả ${c.length}` : 'Chỉ người trong vòng mới gửi được'}</Button>}
							</div>)}
					</>}
				</OperationCard>
				<Flex justify="space-between" align="center"><Typography.Title level={5} style={{ margin: 0 }}>Đề nghị đã gửi</Typography.Title>
					<Button type={mineOnly ? 'primary' : 'default'} aria-pressed={mineOnly} onClick={() => setMineOnly(v => !v)}>Chỉ việc của tôi</Button></Flex>
				<QueryError error={proposals.error} retry={() => proposals.refetch()} />
				{visibleProposals.length === 0 ? <Empty description="Chưa có đề nghị đổi ca nào" /> : visibleProposals.map(proposalCard)}
			</Flex> },
			...(canGraph ? [{ key: 'shortages', label: `Dự báo thiếu người${shortages.data?.length ? ` (${shortages.data.length})` : ''}`, children: <OperationCard title="Ô ca có thể thiếu người trong tuần">
				<Typography.Paragraph type="secondary">Chỉ tính ô ca đã đặt số người tối thiểu. Người nghỉ phép đã duyệt (nghỉ cả ngày) hoặc không còn làm việc không được tính. Đặt số người tối thiểu khi tạo ô ca hoặc trong hộp thoại của ô ca.</Typography.Paragraph>
				<QueryError error={shortages.error} retry={() => shortages.refetch()} />
				<Table size="small" rowKey="slotId" loading={shortages.isLoading} dataSource={shortages.data ?? []} pagination={{ pageSize: 10 }} scroll={{ x: 680 }} locale={{ emptyText: 'Không có ô ca nào thiếu người trong tuần này' }}
					columns={[{ title: 'Ngày', render: (_, r) => `${WEEKDAY[dayjs(r.workDate).day()]} ${dayjs(r.workDate).format('DD/MM')}` }, { title: 'Ca', render: (_, r) => `${time(r.startAt)}–${time(r.endAt)}` }, { title: 'Dây chuyền', dataIndex: 'lineName' },
						{ title: 'Cần / Đủ', render: (_, r) => <><b>{r.available}</b> / {r.minMembers} <Tag color="red">Thiếu {r.missing}</Tag></> },
						{ title: 'Vắng', render: (_, r) => r.absent.map(a => <Tag key={a.employeeId} color={a.reason === 'ON_LEAVE' ? 'orange' : 'default'}>{a.fullName ?? 'Nhân viên'} · {a.reason === 'ON_LEAVE' ? 'nghỉ phép' : 'không còn làm việc'}</Tag>) }]} />
			</OperationCard> }] : []),
			{ key: 'risks', label: 'Rủi ro kỹ năng', children: <><OperationCard title="Kỹ năng chỉ ít người làm được">
				{!canGraph ? <Alert type="info" showIcon title="Tài khoản chưa có quyền xem phân tích kỹ năng." /> : <>
					<QueryError error={risks.error} retry={() => risks.refetch()} />
					<Table size="small" rowKey="skillId" loading={risks.isLoading} dataSource={[...(risks.data ?? [])].sort((a, b) => Number(b.singlePoint) - Number(a.singlePoint) || a.minQualifiedHolders - b.minQualifiedHolders)} pagination={false} scroll={{ x: 560 }}
						columns={[{ title: 'Kỹ năng', dataIndex: 'name' }, { title: 'Dây chuyền cần', dataIndex: 'lines', align: 'right' }, { title: 'Người có kỹ năng', dataIndex: 'holders', align: 'right' },
							{ title: 'Người đủ cấp tối thiểu', dataIndex: 'minQualifiedHolders', align: 'right' }, { title: 'Đánh giá', render: (_, r) => r.singlePoint ? <Tag color="red">Điểm đơn lẻ</Tag> : <Tag color="green">Ổn</Tag> }]} />
					<Typography.Paragraph type="secondary" style={{ marginTop: 8 }}>"Điểm đơn lẻ" nghĩa là chỉ còn tối đa một người đủ cấp. Nên đào tạo thêm người cho kỹ năng này.</Typography.Paragraph>
				</>}
			</OperationCard>
			{canGraph && <div style={{ marginTop: 16 }}><OperationCard title="Gợi ý đào tạo chéo">
				<Typography.Paragraph type="secondary">Người đã đủ mọi kỹ năng còn lại của dây chuyền và chỉ thiếu đúng một cấp ở kỹ năng này. Đào tạo thêm một cấp là họ đủ điều kiện. Kỹ năng điểm đơn lẻ xếp trước.</Typography.Paragraph>
				<QueryError error={training.error} retry={() => training.refetch()} />
				<Table size="small" rowKey={r => `${r.lineId}-${r.skillId}-${r.employeeId}`} loading={training.isLoading} dataSource={training.data ?? []} pagination={{ pageSize: 10 }} scroll={{ x: 640 }} locale={{ emptyText: 'Chưa có gợi ý nào' }}
					columns={[{ title: 'Nhân viên', render: (_, r) => `${r.employeeCode} · ${r.employeeName}` }, { title: 'Kỹ năng cần tăng', render: (_, r) => <>{r.skillName} {r.singlePoint && <Tag color="red">Điểm đơn lẻ</Tag>}</> },
						{ title: 'Cấp', render: (_, r) => `${r.currentLevel} → ${r.requiredLevel}` }, { title: 'Để đủ điều kiện dây chuyền', dataIndex: 'lineName' }]} />
			</OperationCard></div>}
			</> },
			{ key: 'lines', label: 'Kỹ năng & dây chuyền', children: <><OperationCard title="Dây chuyền và kỹ năng bắt buộc">
				<QueryError error={lines.error} retry={() => lines.refetch()} />
				<Table size="small" rowKey="id" loading={lines.isLoading} dataSource={lines.data ?? []} pagination={false} scroll={{ x: 520 }}
					columns={[{ title: 'Dây chuyền', dataIndex: 'name' }, { title: 'Kỹ năng yêu cầu', render: (_, l) => Object.entries(l.requirements).map(([id, lvl]) => <Tag key={id}>{skillName(id)} ≥ {lvl}</Tag>) }]} />
			</OperationCard>{canConfigure && <div style={{ marginTop: 16 }}><SkillConfig tenantId={tenantId} skills={skills.data ?? []} lines={lines.data ?? []} /></div>}</> },
		]} />}
		{canConfigure && tenantId && <SlotCreateModal tenantId={tenantId} lines={lines.data ?? []} open={creating} onClose={() => setCreating(false)} />}
		<Modal open={!!cell} onCancel={() => setCell(undefined)} footer={null} title={cell ? slotLabel(cell.id) : ''} destroyOnHidden>
			{cell && <Flex vertical gap={12}>
				{canConfigure && <SlotMembersEditor key={cell.id} tenantId={tenantId!} slot={cell} onSaved={() => setCell(undefined)} />}
				<div>Đang xếp: {cell.memberIds.length ? cell.memberIds.map(id => employeeLabel(id)).join(', ') : 'chưa có ai'}</div>
				{canSwap && actorId && !cell.memberIds.includes(actorId) && <Button loading={want.isPending} onClick={() => want.mutate(cell.id)}>Tôi muốn nhận ca này</Button>}
				{canGraph && cell.memberIds.length > 0 && <>
					<Select placeholder="Chọn người vắng để tìm người thay" value={absentId} onChange={setAbsentId} options={cell.memberIds.map(id => ({ value: id, label: employeeLabel(id) }))} />
					<QueryError error={replacements.error} retry={() => replacements.refetch()} />
					{replacements.data && (replacements.data.candidates.length === 0 ? <Alert type="warning" showIcon title="Không có ai đủ điều kiện thay (kỹ năng, nghỉ giữa ca, trần OT)." /> :
						<>{replacements.data.candidates.map((c, i) => <Flex key={c.employeeId} justify="space-between" style={{ borderBottom: '1px solid #f3f4f6', padding: '6px 0' }}>
							<div><strong>{i + 1}. {c.fullName}</strong><div style={{ fontSize: 12, color: '#6b7280' }}>OT tháng {c.otHoursMonth}h, sau ca này {c.otHoursAfter}h · tổng cấp kỹ năng {c.skillScore}</div></div><Tag color="green">Đủ điều kiện</Tag></Flex>)}
							<Typography.Text type="secondary" style={{ fontSize: 12 }}>Xếp theo OT tăng dần, rồi tổng cấp kỹ năng giảm dần. Trần OT {replacements.data.otCapHours}h/tháng. Người không đủ điều kiện không được liệt kê.</Typography.Text></>)}
				</>}
			</Flex>}
		</Modal>
	</>;
}
