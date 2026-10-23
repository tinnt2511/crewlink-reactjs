import { useQuery } from '@tanstack/react-query';
import { Alert, Select, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { attendanceApi, type PunchAnomaly } from '../api/operationsApi';
import { OperationCard } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';

const KIND = { SAME_COORDINATES: { label: 'Tọa độ trùng khít', color: 'orange' }, SITE_JUMP: { label: 'Nhảy công trình', color: 'gold' } } as const;

/** Tín hiệu chấm công đáng hỏi lại (ADMIN/HR). Chỉ gợi ý, không phải kết luận gian lận; không hiện tọa độ. */
export function PunchAnomalyTab({ tenantId, from, to, siteName }: { tenantId: string; from: string; to: string; siteName: (id: string) => string }) {
	const [jump, setJump] = useState(10);
	const tooLong = dayjs(to).diff(dayjs(from), 'day') > 31;
	const query = useQuery({ queryKey: ['punch-anomalies', tenantId, from, to, jump], queryFn: () => attendanceApi.punchAnomalies(tenantId, from, to, jump), enabled: !!tenantId && !tooLong, retry: false });
	const who = (r: PunchAnomaly) => r.people.map(p => <Tag key={p.employeeId}>{p.fullName ?? 'Nhân viên'}{p.code ? ` · ${p.code}` : ''}</Tag>);
	return <OperationCard title="Tín hiệu chấm công bất thường">
		<Typography.Paragraph type="secondary">Chỉ là tín hiệu để hỏi lại, không phải kết luận gian lận: điện thoại dùng chung hay hai công trình sát nhau cũng gây ra. Hệ thống không lưu thiết bị hay tọa độ trong kết quả này, nên chưa phát hiện được chấm hộ bằng máy khác nhau.</Typography.Paragraph>
		<div style={{ marginBottom: 12 }}>Báo khi một người chấm ở hai công trình cách nhau chưa tới <Select size="small" value={jump} onChange={setJump} style={{ width: 100 }} options={[5, 10, 20, 30, 60].map(v => ({ value: v, label: `${v} phút` }))} /></div>
		{tooLong && <Alert type="info" showIcon title="Chỉ xem được tối đa 32 ngày. Hãy chọn khoảng ngắn hơn." />}
		<QueryError error={query.error} retry={() => query.refetch()} />
		<Table size="small" rowKey={r => `${r.kind}-${r.at}-${r.people.map(p => p.employeeId).join()}`} loading={query.isLoading} dataSource={query.data ?? []} locale={{ emptyText: 'Không có tín hiệu bất thường trong khoảng này' }} scroll={{ x: 700 }}
			columns={[
				{ title: 'Thời điểm', dataIndex: 'at', render: v => dayjs(v).format('DD/MM/YYYY HH:mm:ss') },
				{ title: 'Loại', dataIndex: 'kind', render: (v: PunchAnomaly['kind']) => <Tag color={KIND[v].color}>{KIND[v].label}</Tag> },
				{ title: 'Nhân viên', render: (_, r) => who(r) },
				{ title: 'Chi tiết', render: (_, r) => r.kind === 'SITE_JUMP'
					? `${r.workSiteId ? siteName(r.workSiteId) : '—'} → ${r.otherWorkSiteId ? siteName(r.otherWorkSiteId) : '—'}, cách ${r.gapSeconds} giây`
					: `${r.people.length} người chấm trong 2 phút${r.workSiteId ? ` tại ${siteName(r.workSiteId)}` : ''}` },
			]} />
	</OperationCard>;
}
