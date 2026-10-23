import { useQuery } from '@tanstack/react-query';
import { Card, Empty, Skeleton, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { attendanceApi, workflowApi } from '../api/operationsApi';
import { useAuth } from '../auth/AuthContext';
import { PERMISSIONS } from '../constants/permissions';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { COLORS } from '../theme/colors';

interface Task { key: string; count: number | undefined; text: string; to: string; tag?: string; tone?: 'warn' | 'info'; loading: boolean; error: boolean }

/** Việc cần xử lý hôm nay, mỗi dòng chỉ hiện khi tài khoản có quyền dữ liệu tương ứng. */
export function TodayTasks() {
	const { hasPermission } = useAuth();
	const options = useOperationOptions();
	const [tenantId] = useCompanyState();
	const tenantRef = options.tenantOptions.find(o => o.value === tenantId)?.code ?? tenantId;
	const period = dayjs().subtract(1, 'month');
	const from = dayjs().startOf('month').format('YYYY-MM-DD'), to = dayjs().format('YYYY-MM-DD');

	const canAnomalies = hasPermission(PERMISSIONS.ATTENDANCE_CONFIGURE) || hasPermission(PERMISSIONS.ATTENDANCE_CLOSE);
	const anomalies = useQuery({ queryKey: ['today-anomalies', tenantId, from, to], queryFn: () => attendanceApi.anomalies(tenantId!, from, to), enabled: !!tenantId && canAnomalies });
	const canReview = hasPermission(PERMISSIONS.ATTENDANCE_READ);
	const reviews = useQuery({ queryKey: ['today-reviews', tenantId, period.year(), period.month() + 1], queryFn: () => attendanceApi.reviews(tenantId!, period.year(), period.month() + 1), enabled: !!tenantId && canReview });
	const canRequests = hasPermission(PERMISSIONS.WORKFLOW_APPROVE);
	const requests = useQuery({ queryKey: ['workflow-requests', tenantRef], queryFn: () => workflowApi.requests(tenantRef!), enabled: !!tenantRef && canRequests });

	const tasks: Task[] = [];
	if (canAnomalies) tasks.push({ key: 'anomalies', count: anomalies.data?.length, text: 'Bất thường chấm công trong tháng này chưa xử lý', to: '/attendance', tag: 'Tab Công ngày', tone: 'warn', loading: anomalies.isLoading, error: !!anomalies.error });
	if (canReview) {
		const waiting = reviews.data?.filter(r => r.canTeamConfirm || r.canManagerConfirm).length;
		tasks.push({ key: 'reviews', count: waiting, text: `Đơn vị chờ bạn xác nhận bảng công ${period.format('MM/YYYY')}`, to: '/attendance', tag: 'Duyệt công', tone: 'info', loading: reviews.isLoading, error: !!reviews.error });
	}
	if (canRequests) tasks.push({ key: 'requests', count: requests.data?.filter(r => (r.canDecide ?? r.status === 'PENDING') && r.status === 'PENDING').length, text: 'Yêu cầu đang chờ bạn duyệt', to: '/workflow', tag: 'Phê duyệt', tone: 'warn', loading: requests.isLoading, error: !!requests.error });

	return <Card title={<span style={{ fontWeight: 700, fontSize: 16 }}>Cần xử lý hôm nay</span>} extra={<Typography.Text type="secondary" style={{ fontSize: 12 }}>theo quyền của bạn</Typography.Text>} style={{ borderRadius: COLORS.radius.lg }}>
		{tasks.length === 0 ? <Empty description="Không có việc nào gắn với quyền của bạn" /> : tasks.map(t => <Link key={t.key} to={t.to} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: `1px solid ${COLORS.border.subtle}`, color: COLORS.text.main }}>
			{t.loading ? <Skeleton.Button active size="small" style={{ width: 32 }} /> : <b style={{ fontSize: 22, minWidth: 32, fontVariantNumeric: 'tabular-nums', color: t.error ? COLORS.text.muted : t.count ? COLORS.text.main : COLORS.text.muted }}>{t.error ? '—' : t.count ?? 0}</b>}
			<span style={{ flex: 1, color: COLORS.text.secondary }}>{t.error ? 'Chưa tải được dữ liệu' : t.text}</span>
			{t.tag && <Tag color={t.tone === 'warn' ? 'gold' : 'blue'}>{t.tag}</Tag>}
		</Link>)}
	</Card>;
}
