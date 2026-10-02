import { Card, Select, Typography } from 'antd';
import { useState } from 'react';
import { TenantSettings } from '../components/TenantSettings';
import { OperationHeader } from '../components/OperationScope';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { COLORS } from '../theme/colors';

export function SettingsPage() {
	const options = useOperationOptions(); const [tenantId, setTenantId] = useState<string>();
	return <><OperationHeader eyebrow="HỆ THỐNG" title="Cài đặt" description="Quản lý chính sách vận hành theo từng công ty." /><Card style={{ background: COLORS.bg.card, borderColor: COLORS.border.default, borderRadius: 12 }}><Typography.Text strong>Công ty áp dụng</Typography.Text><br /><Select showSearch allowClear value={tenantId} onChange={setTenantId} options={options.tenantOptions} placeholder="Chọn công ty" style={{ margin: '8px 0 20px', minWidth: 320 }} />{tenantId && <TenantSettings tenantId={tenantId} />}</Card></>;
}
