import { Tabs } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageHeader } from '../layout/PageHeader';
import { AuditPage } from './AuditPage';
import { AuditSearchPage } from './AuditSearchPage';

/** Gộp "Nhật ký thay đổi" (theo hồ sơ) và "Tra cứu nhật ký" (theo thời gian) thành một trang hai tab. */
export function AuditHubPage() {
	const location = useLocation();
	const navigate = useNavigate();
	const active = location.pathname.endsWith('/search') ? 'search' : 'record';
	return <>
		<PageHeader title="Nhật ký thay đổi" description="Tra cứu lịch sử thay đổi theo hồ sơ hoặc theo khoảng thời gian." />
		<Tabs activeKey={active} onChange={key => navigate(key === 'search' ? '/audit/search' : '/audit')} items={[
			{ key: 'record', label: 'Theo hồ sơ', children: <AuditPage embedded /> },
			{ key: 'search', label: 'Theo thời gian', children: <AuditSearchPage embedded /> },
		]} />
	</>;
}
