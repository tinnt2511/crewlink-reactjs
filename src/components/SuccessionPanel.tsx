import { useQuery } from '@tanstack/react-query';
import { Alert, Collapse, Empty, Select, Skeleton, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { graphApi, type SuccessionRisk } from '../api/graphApi';
import { getApiErrorMessage } from '../api/errors';

const REASON: Record<SuccessionRisk['reason'], { label: string; color: string }> = {
	NO_HEAD: { label: 'Chưa có trưởng đơn vị', color: 'red' },
	HEAD_INACTIVE: { label: 'Trưởng không còn làm việc', color: 'red' },
	HEAD_ON_LEAVE: { label: 'Trưởng sắp vắng', color: 'orange' },
};
const SOURCE = { CHILD_UNIT_HEAD: 'Trưởng đơn vị con', MEMBER: 'Thành viên đơn vị' } as const;

/** Rủi ro kế nhiệm quản lý từ đồ thị: đơn vị thiếu trưởng hoặc trưởng sắp vắng, kèm người có thể kế nhiệm. */
export function SuccessionPanel({ tenantId }: { tenantId: string }) {
	const [days, setDays] = useState(30);
	const date = dayjs().format('YYYY-MM-DD');
	const query = useQuery({ queryKey: ['succession', tenantId, date, days], queryFn: () => graphApi.succession(tenantId, date, days), retry: false });
	const rows = query.data ?? [];
	return <Collapse style={{ marginBottom: 16 }} items={[{
		key: 'succession',
		label: <span><b>Kế nhiệm quản lý</b> {query.isLoading ? null : rows.length > 0 ? <Tag color="orange">{rows.length} đơn vị cần chú ý</Tag> : <Tag color="green">Ổn</Tag>}</span>,
		children: <>
			<Typography.Paragraph type="secondary">Đơn vị chưa có trưởng, trưởng không còn làm việc hoặc có nghỉ phép đã duyệt trong số ngày tới. Ứng viên chỉ là gợi ý: trưởng đơn vị con trước, rồi thành viên vào làm lâu nhất. Hệ thống chưa lưu cấp bậc hay ngày nghỉ việc dự kiến.</Typography.Paragraph>
			<div style={{ marginBottom: 12 }}>Xét nghỉ phép trong <Select size="small" value={days} onChange={setDays} style={{ width: 110 }} options={[7, 14, 30, 60, 90].map(v => ({ value: v, label: `${v} ngày tới` }))} /></div>
			{query.isLoading && <Skeleton active />}
			{query.error && <Alert type="warning" showIcon title={getApiErrorMessage(query.error, 'Chưa tra được kế nhiệm. Dịch vụ đồ thị có thể đang tạm ngưng.')} />}
			{!query.isLoading && !query.error && rows.length === 0 && <Empty description="Mọi đơn vị đều có trưởng đang làm việc và không vắng trong khoảng này" />}
			{rows.map(r => <div key={r.orgUnitId} style={{ borderTop: '1px solid #f3f4f6', padding: '10px 0' }}>
				<b>{r.orgUnitName ?? r.orgUnitCode}</b> <Tag color={REASON[r.reason].color}>{REASON[r.reason].label}</Tag>
				{r.headName && <span style={{ color: '#4b5563' }}> · {r.headName}{r.leaveFrom ? ` (nghỉ ${dayjs(r.leaveFrom).format('DD/MM')} – ${dayjs(r.leaveTo).format('DD/MM')})` : ''}</span>}
				<div style={{ fontSize: 13, color: '#4b5563', marginTop: 4 }}>{r.candidates.length === 0 ? 'Chưa có ứng viên phù hợp trong đơn vị' : <>Ứng viên: {r.candidates.map(c => <Tag key={c.employeeId} title={SOURCE[c.source]}>{c.fullName}{c.source === 'CHILD_UNIT_HEAD' ? ' · trưởng đơn vị con' : ''}</Tag>)}</>}</div>
			</div>)}
		</>,
	}]} />;
}
