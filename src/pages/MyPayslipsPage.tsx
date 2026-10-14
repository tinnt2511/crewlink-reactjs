import { useQuery } from '@tanstack/react-query';
import { Collapse, DatePicker, Empty, Flex, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { payrollApi } from '../api/operationsApi';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { PayslipLines } from './PayrollPage';

export function MyPayslipsPage() {
	const options = useOperationOptions(); const [tenantId, setTenantId] = useState<string>(); const [year, setYear] = useState(dayjs().year());
	const slips = useQuery({ queryKey: ['my-payslips', tenantId, year], queryFn: () => payrollApi.mine(tenantId!, year), enabled: !!tenantId });
	return <><OperationHeader eyebrow="CỦA TÔI" title="Phiếu lương của tôi" description="Chỉ hiển thị phiếu lương của các kỳ đã được duyệt và khóa." />
		<Flex gap={16} wrap align="end" style={{ marginBottom: 20 }}>
			<TenantPicker value={tenantId} onChange={setTenantId} options={options.tenantOptions} error={options.error} />
			<div><Typography.Text strong>Năm</Typography.Text><br /><DatePicker picker="year" allowClear={false} value={dayjs().year(year)} onChange={d => d && setYear(d.year())} /></div>
		</Flex>
		<OperationCard>{slips.error ? <QueryError error={slips.error} /> : !slips.data?.length ? <Empty description="Chưa có phiếu lương đã khóa" /> :
			<Collapse items={slips.data.map(s => ({ key: s.runId, label: `Tháng ${s.month}/${s.year} — thực lĩnh ${Number(s.summary.net).toLocaleString('vi-VN')}`, children: <PayslipLines lines={s.lines} /> }))} />}
		</OperationCard></>;
}
