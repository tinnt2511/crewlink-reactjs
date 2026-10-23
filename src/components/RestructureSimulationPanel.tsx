import { useMutation } from '@tanstack/react-query';
import { Alert, Button, Collapse, Select, Space, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { graphApi, type SimScopeChange } from '../api/graphApi';

const ROOT = '__root__';

function Changes({ title, color, rows }: { title: string; color: string; rows: SimScopeChange[] }) {
	return <div style={{ marginTop: 8 }}>
		<b>{title}</b>{' '}
		{rows.length === 0 ? <span style={{ color: '#6b7280' }}>Không có ai</span> : rows.map(r => <Tag key={r.managerEmployeeId} color={color}>{r.managerName ?? 'Người quản lý'} · qua {r.viaUnit.name ?? 'đơn vị khác'}</Tag>)}
	</div>;
}

/** Xem trước tác động lên phạm vi quản lý khi chuyển một đơn vị sang đơn vị cha khác; không ghi gì. */
export function RestructureSimulationPanel({ tenantId, units }: { tenantId: string; units: { value: string; label: string }[] }) {
	const [unitId, setUnitId] = useState<string>();
	const [parentId, setParentId] = useState<string>();
	const sim = useMutation({ mutationFn: () => graphApi.simulateMove(tenantId, unitId!, parentId === ROOT ? undefined : parentId, dayjs().format('YYYY-MM-DD')) });
	const data = sim.data;
	return <Collapse style={{ marginBottom: 16 }} items={[{
		key: 'simulate',
		label: <b>Mô phỏng tái cơ cấu</b>,
		children: <>
			<Typography.Paragraph type="secondary">Chọn đơn vị và nơi định chuyển đến để xem ai mất hoặc được thêm quyền xem nhân viên của đơn vị đó. Chỉ xem trước, chưa thay đổi gì. Chưa tính chuỗi người duyệt, chính sách gán theo đơn vị hay quyền theo vai trò.</Typography.Paragraph>
			<Space wrap style={{ marginBottom: 12 }}>
				<Select showSearch optionFilterProp="label" placeholder="Đơn vị cần chuyển" style={{ width: 240 }} value={unitId} onChange={v => { setUnitId(v); sim.reset(); }} options={units} />
				<Select showSearch optionFilterProp="label" placeholder="Chuyển đến dưới" style={{ width: 240 }} value={parentId} onChange={v => { setParentId(v); sim.reset(); }} options={[{ value: ROOT, label: '(Đưa lên cấp cao nhất)' }, ...units.filter(u => u.value !== unitId)]} />
				<Button type="primary" disabled={!unitId || !parentId} loading={sim.isPending} onClick={() => sim.mutate()}>Mô phỏng</Button>
			</Space>
			{sim.error && <Alert type="warning" showIcon title={getApiErrorMessage(sim.error, 'Không mô phỏng được. Dịch vụ đồ thị có thể đang tạm ngưng.')} />}
			{data && <div>
				<div><b>{data.unit.name}</b>: {data.currentParent?.name ?? 'cấp cao nhất'} → {data.newParent?.name ?? 'cấp cao nhất'}</div>
				<div style={{ color: '#4b5563', marginTop: 4 }}>Chuyển theo {data.movedUnits} đơn vị và {data.movedEmployees} nhân viên.</div>
				<Changes title="Mất quyền xem nhóm này:" color="red" rows={data.losing} />
				<Changes title="Được thêm quyền xem nhóm này:" color="green" rows={data.gaining} />
			</div>}
		</>,
	}]} />;
}
