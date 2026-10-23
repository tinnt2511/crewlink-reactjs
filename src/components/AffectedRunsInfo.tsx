import { useQuery } from '@tanstack/react-query';
import { Alert, Skeleton } from 'antd';
import dayjs from 'dayjs';
import { getApiErrorMessage } from '../api/errors';
import { graphApi } from '../api/graphApi';

/** Cho biết một ngày công của một nhân viên đã nằm trong kỳ lương nào (đồ thị truy vết lương). */
export function AffectedRunsInfo({ tenantId, employeeId, date }: { tenantId: string; employeeId: string; date: string }) {
	const query = useQuery({ queryKey: ['affected-runs', tenantId, employeeId, date], queryFn: () => graphApi.affectedRuns(tenantId, employeeId, date), retry: false });
	if (query.isLoading) return <Skeleton active paragraph={{ rows: 1 }} title={false} />;
	if (query.error) return <Alert type="warning" showIcon title={getApiErrorMessage(query.error, 'Chưa tra được ảnh hưởng tới lương. Dịch vụ đồ thị có thể đang tạm ngưng.')} />;
	const runs = query.data?.runs ?? [];
	if (runs.length === 0) return <Alert type="success" showIcon title={`Ngày ${dayjs(date).format('DD/MM/YYYY')} chưa nằm trong kỳ lương đã khóa nào`} />;
	return <Alert type="warning" showIcon title={`Ngày ${dayjs(date).format('DD/MM/YYYY')} đã nằm trong ${runs.length} kỳ lương đã khóa`}
		description={<ul style={{ margin: 0, paddingLeft: 18 }}>{runs.map(r => <li key={r.runId}>Kỳ {String(r.month).padStart(2, '0')}/{r.year}: ảnh hưởng {r.lineIds.length} dòng lương. Kỳ đã khóa sẽ không tự tính lại; báo kế toán nếu cần điều chỉnh.</li>)}</ul>} />;
}
