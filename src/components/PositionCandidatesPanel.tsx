import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Collapse, InputNumber, Select, Space, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { employeeApi } from '../api/employeeApi';
import { getApiErrorMessage } from '../api/errors';
import { rosterApi } from '../api/rosterApi';
import { useAuth } from '../auth/AuthContext';
import { PERMISSIONS } from '../constants/permissions';

/** Khai báo kỹ năng tối thiểu của vị trí (cần ROSTER_CONFIGURE) và xem người có thể điều động vào vị trí đó. Chỉ là gợi ý. */
export function PositionCandidatesPanel({ tenantId }: { tenantId: string }) {
	const { message } = App.useApp(); const client = useQueryClient();
	const { hasPermission } = useAuth();
	const canEdit = hasPermission(PERMISSIONS.ROSTER_CONFIGURE);
	const [positionId, setPositionId] = useState<string>();
	const [draft, setDraft] = useState<Record<string, number>>();
	const positions = useQuery({ queryKey: ['positions'], queryFn: () => employeeApi.listPositions() });
	const skills = useQuery({ queryKey: ['roster-skills', tenantId], queryFn: () => rosterApi.skills(tenantId) });
	const result = useQuery({ queryKey: ['position-candidates', tenantId, positionId], queryFn: () => rosterApi.positionCandidates(tenantId, positionId!), enabled: !!positionId, retry: false });
	const save = useMutation({
		mutationFn: () => rosterApi.setPositionRequirements(tenantId, positionId!, Object.fromEntries(Object.entries(draft ?? {}).filter(([, v]) => v > 0))),
		onSuccess: () => { message.success('Đã lưu yêu cầu kỹ năng'); setDraft(undefined); client.invalidateQueries({ queryKey: ['position-candidates', tenantId, positionId] }); },
		onError: e => message.error(getApiErrorMessage(e, 'Không lưu được yêu cầu kỹ năng')),
	});
	const current = Object.fromEntries((result.data?.requirements ?? []).map(r => [r.skillId, r.minLevel]));
	const levels = draft ?? current;
	const skillName = (id: string) => skills.data?.find(s => s.id === id)?.name ?? 'Kỹ năng';
	return <Collapse style={{ marginBottom: 16 }} items={[{
		key: 'candidates',
		label: <b>Gợi ý điều động theo kỹ năng</b>,
		children: <>
			<Typography.Paragraph type="secondary">Chọn vị trí để xem nhân viên đang làm việc, đạt mọi kỹ năng tối thiểu và không nghỉ phép trong 14 ngày tới. Chỉ là gợi ý để cân nhắc; chưa tính trần làm thêm, khoảng cách đơn vị hay nguyện vọng của nhân viên (hệ thống chưa lưu).</Typography.Paragraph>
			<Select showSearch optionFilterProp="label" placeholder="Chọn vị trí" style={{ width: 320, marginBottom: 12 }} value={positionId} onChange={v => { setPositionId(v); setDraft(undefined); }}
				options={(positions.data ?? []).map(p => ({ value: p.id, label: p.title }))} />
			{result.error && <Alert type="warning" showIcon title={getApiErrorMessage(result.error, 'Chưa tra được gợi ý.')} />}
			{positionId && result.data && <>
				<div style={{ marginBottom: 12 }}>
					<b>Kỹ năng tối thiểu (cấp 1–5)</b>
					<Space wrap style={{ display: 'flex', marginTop: 8 }}>
						{(skills.data ?? []).map(s => <span key={s.id}>{s.name}: <InputNumber size="small" min={0} max={5} disabled={!canEdit} value={levels[s.id] ?? 0} onChange={v => setDraft({ ...levels, [s.id]: v ?? 0 })} style={{ width: 64 }} /></span>)}
						{canEdit && draft && <Button type="primary" size="small" loading={save.isPending} onClick={() => save.mutate()}>Lưu yêu cầu</Button>}
					</Space>
					<div style={{ color: '#6b7280', fontSize: 12, marginTop: 4 }}>Để 0 nếu vị trí không cần kỹ năng đó.{!canEdit && ' Bạn chỉ xem được; cần quyền cấu hình ca để sửa.'}</div>
				</div>
				{!result.data.requirementsConfigured ? <Alert type="info" showIcon title="Vị trí này chưa khai báo kỹ năng tối thiểu nên chưa có gợi ý." /> :
					<Table size="small" rowKey="employeeId" pagination={false} dataSource={result.data.candidates} locale={{ emptyText: 'Không có nhân viên nào đủ điều kiện' }}
						columns={[
							{ title: 'Nhân viên', render: (_, c) => `${c.fullName} · ${c.code}` },
							{ title: 'Kỹ năng yêu cầu', render: (_, c) => result.data!.requirements.map(r => <Tag key={r.skillId} color="green">{skillName(r.skillId)} {c.levels[r.skillId]}/{r.minLevel}</Tag>) },
							{ title: 'Vượt yêu cầu', dataIndex: 'surplus', align: 'right' },
						]} />}
			</>}
		</>,
	}]} />;
}
