import { useQuery } from '@tanstack/react-query';
import { Collapse, DatePicker, Empty, Flex, Switch, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { payrollApi } from '../api/operationsApi';
import { useAuth } from '../auth/AuthContext';
import { EmployeeSelect, OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { PERMISSIONS } from '../constants/permissions';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { PayslipLineageDrawer } from '../components/PayslipLineageDrawer';
import type { PayslipLine } from '../types/api';
import { PayslipLines } from './PayrollPage';

const numberFormatter = new Intl.NumberFormat(undefined);

/**
 * Mặc định tự tải phiếu lương của người đăng nhập, theo công ty của nhân viên đó.
 * Người có PAYROLL_READ được thêm bộ lọc Công ty và Nhân viên để xem phiếu của người khác.
 */
export function MyPayslipsPage() {
	const { hasPermission } = useAuth(); const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [year, setYear] = useState(dayjs().year());
	const [employeeId, setEmployeeId] = useState<string>();
	const [whyLine, setWhyLine] = useState<PayslipLine>();
	const [detailed, setDetailed] = useState(false);
	const variables = useQuery({ queryKey: ['payroll-variables', tenantId], queryFn: () => payrollApi.variables(tenantId!), enabled: !!tenantId, staleTime: 5 * 60_000 });
	const labelOf = (name: string) => variables.data?.find(v => v.name === name)?.description ?? name;
	const canViewOthers = hasPermission(PERMISSIONS.PAYROLL_READ);
	const viewingOther = canViewOthers && !!employeeId && employeeId !== options.selfEmployeeId;
	// Xem phiếu của chính mình dùng đường dẫn riêng; phiếu người khác cần quyền truy vết của HR/kiểm toán.
	const canWhy = viewingOther ? hasPermission(PERMISSIONS.GRAPH_LINEAGE_QUERY) : hasPermission(PERMISSIONS.GRAPH_LINEAGE_SELF);
	const slips = useQuery({
		queryKey: ['my-payslips', tenantId, viewingOther ? employeeId : 'self', year],
		queryFn: () => viewingOther ? payrollApi.ofEmployee(tenantId!, employeeId!, year) : payrollApi.mine(tenantId!, year),
		enabled: !!tenantId,
	});
	return <><OperationHeader eyebrow="CỦA TÔI" title={viewingOther ? 'Phiếu lương nhân viên' : 'Phiếu lương của tôi'} description="Chỉ hiển thị phiếu lương của các kỳ đã được duyệt và khóa." />
		<Flex gap={16} wrap align="end" style={{ marginBottom: 20 }}>
			{canViewOthers && <TenantPicker value={tenantId} onChange={id => { setTenantId(id); setEmployeeId(undefined); }} options={options.tenantOptions} error={options.error} />}
			{canViewOthers && <div><Typography.Text strong>Nhân viên</Typography.Text><br /><EmployeeSelect tenantId={tenantId} value={employeeId} onChange={setEmployeeId} placeholder="Chính tôi (mặc định)" /></div>}
			<div><Typography.Text strong>Năm</Typography.Text><br /><DatePicker picker="year" allowClear={false} value={dayjs().year(year)} onChange={d => d && setYear(d.year())} /></div>
			<Flex align="center" gap={8} style={{ paddingBottom: 6 }}><Switch checked={detailed} onChange={setDetailed} aria-label="Hiện công thức và giá trị đầu vào" /><span>Hiện công thức và giá trị đầu vào</span></Flex>
		</Flex>
		<OperationCard>{slips.error ? <QueryError error={slips.error} /> : !slips.data?.length ? <Empty description="Chưa có phiếu lương đã khóa" /> :
			<Collapse items={slips.data.map(s => ({ key: s.runId, label: <Flex gap={12} wrap align="center"><strong>Tháng {s.month}/{s.year}</strong><span>Thực lĩnh <strong>{numberFormatter.format(Number(s.summary.net))}</strong></span><Typography.Text type="secondary">Thu nhập {numberFormatter.format(Number(s.summary.gross))} · Khấu trừ {numberFormatter.format(Number(s.summary.deductions))}</Typography.Text>{(() => { const prev = slips.data?.find(x => x.year === s.year && x.month === s.month - 1); if (!prev || !Number(prev.summary.net)) return null; const pct = ((Number(s.summary.net) - Number(prev.summary.net)) / Number(prev.summary.net)) * 100; return <Tag color={pct >= 0 ? 'green' : 'orange'}>{pct >= 0 ? '+' : ''}{pct.toFixed(1).replace('.', ',')}% so với tháng trước</Tag>; })()}</Flex>, children: <PayslipLines lines={s.lines} onWhy={canWhy ? setWhyLine : undefined} detailed={detailed} labelOf={labelOf} /> }))} />}
		</OperationCard>
		{whyLine && tenantId && <PayslipLineageDrawer tenantId={tenantId} line={whyLine} mine={!viewingOther} onClose={() => setWhyLine(undefined)} />}</>;
}
