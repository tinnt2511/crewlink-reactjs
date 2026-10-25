import {
	ApartmentOutlined,
	BellOutlined,
	DashboardOutlined,
	IdcardOutlined,
	LogoutOutlined,
	MessageOutlined,
	BookOutlined,
	CalendarOutlined,
	SafetyCertificateOutlined,
	FolderOpenOutlined,
	ShopOutlined,
	SwapOutlined,
	TeamOutlined,
	UserOutlined,
} from '@ant-design/icons';
import {
	Avatar,
	Badge,
	Button,
	Dropdown,
	Flex,
	Layout,
	Menu,
	Select,
	Space,
	Tooltip,
	Typography,
} from 'antd';

import type { MenuProps } from 'antd';
import { useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext';
import { NotificationBell } from '../components/NotificationBell';
import { useChatConversations } from '../hooks/useChatConversations';
import { usePushNotifications } from '../hooks/usePushNotifications';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { COLORS } from '../theme/colors';
import { WIKI_PAGE_OF_ROUTE } from '../constants/wikiPages';
import { PERMISSIONS } from '../constants/permissions';
import { PageHeaderProvider, usePageHeaderState } from './PageHeader';

const { Header, Sider, Content } = Layout;


export function AppLayout() {
	return <PageHeaderProvider><AppLayoutInner /></PageHeaderProvider>;
}

function AppLayoutInner() {
	const { meta, setSlot } = usePageHeaderState();
	const { user, logout, hasPermission, permissionLabel } = useAuth();
	const location = useLocation();
	const helpPage = WIKI_PAGE_OF_ROUTE[location.pathname];
	const navigate = useNavigate();
	const [collapsed, setCollapsed] = useState(false);
	const chatConversations = useChatConversations();
	const push = usePushNotifications();
	const options = useOperationOptions();
	const [companyId, setCompanyId] = useCompanyState();
	const chatUnread = (chatConversations.data ?? []).reduce((sum, c) => sum + c.unreadCount, 0);

	const menuItems = useMemo(
		() => [
			{
				key: '/',
				icon: <DashboardOutlined style={{ fontSize: 16 }} />,
				label: <Link to="/">Tổng quan</Link>,
			},
			{
				key: '/chat',
				icon: <MessageOutlined style={{ fontSize: 16 }} />,
				label: (
					<Link to="/chat" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
						Tin nhắn
						{chatUnread > 0 && <Badge count={chatUnread} overflowCount={99} size="small" color={COLORS.primary.main} />}
					</Link>
				),
			},
			{
				type: 'group' as const,
				label: <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.text.secondary, letterSpacing: '0.05em' }}>TỔ CHỨC & VẬN HÀNH</span>,
				children: [
					{ key: '/organizations/tenants', icon: <ApartmentOutlined />, label: <Link to="/organizations/tenants">Công ty & Pháp nhân</Link> },
					{
						key: '/organizations/structure',
						icon: <ApartmentOutlined style={{ fontSize: 16 }} />,
						label: <Link to="/organizations/structure">Cơ cấu Tổ chức</Link>,
					},
					{
						key: '/organizations/worksites',
						icon: <ShopOutlined style={{ fontSize: 16 }} />,
						label: <Link to="/organizations/worksites">Địa điểm & Công trình</Link>,
					},
				],
			},
			{
				type: 'group' as const,
				label: <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.text.secondary, letterSpacing: '0.05em' }}>NHÂN SỰ & ĐIỀU ĐỘNG</span>,
				children: [
					{ key: '/employees', icon: <IdcardOutlined />, label: <Link to="/employees">Hồ sơ Nhân viên</Link> },
					{ key: '/employees/positions', icon: <IdcardOutlined />, label: <Link to="/employees/positions">Vị trí & Cấp bậc</Link> },
					{ key: '/employees/reassign', icon: <SwapOutlined />, label: <Link to="/employees/reassign">Điều động Công tác</Link> },
					{ key: '/team', icon: <IdcardOutlined />, label: <Link to="/team">Đội của tôi</Link> },
					{ key: '/groups', icon: <TeamOutlined />, label: <Link to="/groups">Nhóm</Link> },
					{ key: '/events', icon: <CalendarOutlined />, label: <Link to="/events">Lịch sự kiện</Link> },
					{ key: '/contracts', icon: <IdcardOutlined />, label: <Link to="/contracts">Hợp đồng</Link> },
					{ key: '/documents', icon: <FolderOpenOutlined />, label: <Link to="/documents">Hồ sơ công ty</Link> },
					{ key: '/policy', icon: <SafetyCertificateOutlined />, label: <Link to="/policy">Chính sách</Link> },
				],
			},
			{
				type: 'group' as const,
				label: <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.text.secondary, letterSpacing: '0.05em' }}>CHẤM CÔNG & NGHỈ PHÉP</span>,
				children: [
					{ key: '/attendance', icon: <DashboardOutlined />, label: <Link to="/attendance">Chấm công</Link> },
					{ key: '/punch', icon: <DashboardOutlined />, label: <Link to="/punch">Chấm công của tôi</Link> },
					{ key: '/roster', icon: <SwapOutlined />, label: <Link to="/roster">Lịch ca & đổi ca</Link> },
					{ key: '/leave', icon: <SwapOutlined />, label: <Link to="/leave">Phép & đơn từ</Link> },
					{ key: '/workflow', icon: <SafetyCertificateOutlined />, label: <Link to="/workflow">Phê duyệt</Link> },
				],
			},
			{
				type: 'group' as const,
				label: <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.text.secondary, letterSpacing: '0.05em' }}>LƯƠNG & BÁO CÁO</span>,
				children: [
					{ key: '/payroll', icon: <IdcardOutlined />, label: <Link to="/payroll">Bảng lương</Link> },
					{ key: '/payslips', icon: <IdcardOutlined />, label: <Link to="/payslips">Phiếu lương của tôi</Link> },
					{ key: '/salary', icon: <IdcardOutlined />, label: <Link to="/salary">Mức lương</Link> },
					{ key: '/reports', icon: <DashboardOutlined />, label: <Link to="/reports">Báo cáo</Link> },
				],
			},
			{
				type: 'group' as const,
				label: <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.text.secondary, letterSpacing: '0.05em' }}>HỆ THỐNG</span>,
				children: [
					{ key: '/integrations', icon: <SwapOutlined />, label: <Link to="/integrations">Tích hợp</Link> },
					{ key: '/files', icon: <IdcardOutlined />, label: <Link to="/files">Kho tệp</Link> },
					{ key: '/catalog', icon: <ApartmentOutlined />, label: <Link to="/catalog">Danh mục & pháp lý</Link> },
					{ key: '/iam/admin', icon: <SafetyCertificateOutlined />, label: <Link to="/iam/admin">Tài khoản & phân quyền</Link> },
					{ key: '/audit', icon: <SafetyCertificateOutlined />, label: <Link to="/audit">Nhật ký thay đổi</Link> },
					{ key: '/admin/graph', icon: <ApartmentOutlined />, label: <Link to="/admin/graph">Sức khỏe đồ thị</Link> },
				],
			},
			{
				type: 'group' as const,
				label: <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.text.secondary, letterSpacing: '0.05em' }}>TRỢ GIÚP</span>,
				children: [
					{ key: '/wiki', icon: <BookOutlined />, label: <Link to="/wiki">Wiki</Link> },
				],
			},
		].map(item => item.children ? { ...item, children: item.children.filter(child => {
			const permissions: Record<string, string[]> = {
				'/organizations/tenants': [PERMISSIONS.ORG_UNIT_READ], '/organizations/structure': [PERMISSIONS.ORG_UNIT_READ],
				'/organizations/worksites': [PERMISSIONS.WORKSITE_READ], '/employees': [PERMISSIONS.EMPLOYEE_READ],
				'/employees/positions': [PERMISSIONS.EMPLOYEE_READ], '/employees/reassign': [PERMISSIONS.EMPLOYEE_ASSIGNMENT_WRITE],
				'/contracts': [PERMISSIONS.CONTRACT_READ], '/attendance': [PERMISSIONS.ATTENDANCE_READ], '/leave': [PERMISSIONS.LEAVE_READ],
				'/workflow': [PERMISSIONS.WORKFLOW_READ], '/integrations': [PERMISSIONS.INTEGRATION_INGEST, PERMISSIONS.INTEGRATION_EXPORT, PERMISSIONS.INTEGRATION_MANAGE],
				'/files': [PERMISSIONS.STORAGE_READ, PERMISSIONS.STORAGE_WRITE], '/audit': [PERMISSIONS.AUDIT_READ],
				'/catalog': [PERMISSIONS.CATALOG_READ, PERMISSIONS.CATALOG_WRITE, PERMISSIONS.LEGAL_PARAMETER_READ, PERMISSIONS.LEGAL_PARAMETER_WRITE],
				'/salary': [PERMISSIONS.SALARY_READ], '/payroll': [PERMISSIONS.PAYROLL_READ], '/payslips': [PERMISSIONS.PAYSLIP_VIEW], '/reports': [PERMISSIONS.EMPLOYEE_REPORT, PERMISSIONS.PAYROLL_REPORT], '/iam/admin': [PERMISSIONS.IAM_ADMIN],
				'/settings': [PERMISSIONS.ORG_UNIT_READ, PERMISSIONS.ORG_UNIT_WRITE, PERMISSIONS.EMPLOYEE_ASSIGNMENT_WRITE],
				'/team': [PERMISSIONS.GRAPH_SCOPE_SELF, PERMISSIONS.GRAPH_SCOPE_QUERY], '/punch': [PERMISSIONS.ATTENDANCE_PUNCH], '/roster': [PERMISSIONS.ROSTER_READ], '/policy': [PERMISSIONS.POLICY_READ], '/documents': [PERMISSIONS.DOCUMENT_READ], '/groups': [PERMISSIONS.GROUP_READ], '/events': [PERMISSIONS.EVENT_READ], '/admin/graph': [PERMISSIONS.GRAPH_RECONCILE],
			};
			// Wiki dành cho mọi tài khoản đã đăng nhập, không gắn permission.
			if (child.key === '/wiki') return true;
			return permissions[child.key]?.some(hasPermission);
		}) } : item).filter(item => !item.children || item.children.length > 0),
		[hasPermission, chatUnread],
	);

	async function handleLogout() {
		// Gỡ token trước khi xoá phiên: tài khoản vừa thoát không còn nhận thông báo trên trình duyệt này.
		await push.unregister().catch(() => undefined);
		await logout();
		navigate('/login', { replace: true });
	}

	const userDropdownItems: MenuProps['items'] = [
		{
			key: 'user-info',
			label: (
				<div style={{ padding: '4px 0' }}>
					<Typography.Text strong style={{ display: 'block' }}>
						{user?.phone}
					</Typography.Text>
					<Typography.Text type="secondary" style={{ fontSize: 12 }}>
						Tài khoản đang đăng nhập
					</Typography.Text>
				</div>
			),
			disabled: true,
		},
		{
			type: 'divider',
		},
		{
			key: 'permissions',
			icon: <SafetyCertificateOutlined />,
			label: (
				<Tooltip
					title={
						<div>
							<div style={{ fontWeight: 600, marginBottom: 4 }}>Quyền hạn đã cấp:</div>
							{user?.permissions.map((p) => (
								<div key={p} style={{ fontSize: 11 }} title={p}>• {permissionLabel(p)}</div>
							))}
						</div>
					}
				>
					<span>Quyền hạn ({user?.permissions.length || 0})</span>
				</Tooltip>
			),
		},
		{
			type: 'divider',
		},
		{
			key: 'security',
			icon: <SafetyCertificateOutlined />,
			label: 'Bảo mật tài khoản',
			onClick: () => navigate('/account/security'),
		},
		{
			type: 'divider',
		},
		{
			key: 'logout',
			icon: <LogoutOutlined style={{ color: COLORS.status.error }} />,
			danger: true,
			label: 'Đăng xuất',
			onClick: handleLogout,
		},
	];

	return (
		<Layout className="app-shell" style={{ minHeight: '100vh', height: '100vh', overflow: 'hidden', background: 'var(--color-bg-app)' }}>
			{/* Swiss Minimalist Light Sider */}
			<Sider
				className="app-sidebar"
				collapsible
				collapsed={collapsed}
				onCollapse={setCollapsed}
				onBreakpoint={(broken) => setCollapsed(broken)}
				breakpoint="lg"
				width={260}
				style={{
					position: 'fixed',
					top: 0,
					bottom: 0,
					left: 0,
					height: '100vh',
					display: 'flex',
					flexDirection: 'column',
					overflow: 'hidden',
					background: COLORS.bg.sidebar,
					borderRight: `1px solid ${COLORS.border.default}`,
					boxShadow: '1px 0 3px 0 rgba(0,0,0,0.02)',
					zIndex: 20,
				}}
			>
				{/* Brand Logo Container */}
				<Flex
					align="center"
					justify={collapsed ? 'center' : 'flex-start'}
					style={{
						height: 64,
						flexShrink: 0,
						padding: collapsed ? '0' : '0 20px',
						borderBottom: `1px solid ${COLORS.border.default}`,
						background: COLORS.bg.card,
					}}
				>
					<div
						style={{
							width: 34,
							height: 34,
							borderRadius: COLORS.radius.sm,
							background: COLORS.primary.gradient,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							color: COLORS.text.inverse,
							fontWeight: 800,
							fontSize: 18,
							boxShadow: COLORS.primary.shadow,
							flexShrink: 0,
						}}
					>
						⚡
					</div>
					{!collapsed && (
						<div style={{ marginLeft: 12, overflow: 'hidden' }}>
							<div
								style={{
									color: COLORS.text.main,
									fontWeight: 800,
									fontSize: 16,
									letterSpacing: '-0.02em',
									lineHeight: 1.2,
								}}
							>
								CrewLink
							</div>
							<div
								style={{
									color: COLORS.text.muted,
									fontSize: 11,
									fontWeight: 600,
									letterSpacing: '0.04em',
									textTransform: 'uppercase',
								}}
							>
								Quản trị nhân sự
							</div>
						</div>
					)}
				</Flex>

				{/* Sidebar Menu */}
				<div className="app-sidebar-menu" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '12px 8px' }}>
					<Menu
						mode="inline"
						selectedKeys={[location.pathname]}
						items={menuItems}
						onClick={({ key }) => navigate(key)}
						style={{
							background: 'transparent',
							border: 'none',
							fontSize: 14,
							fontWeight: 500,
						}}
					/>
				</div>
			</Sider>

			{/* Main Layout */}
			<Layout
				className="app-main"
				style={{
					background: 'transparent',
					marginLeft: collapsed ? 80 : 260,
					minHeight: '100vh',
					height: '100vh',
					transition: 'none',
				}}
			>
				{/* Top Header Bar */}
				<Header
					className="glass-header"
					style={{
						position: 'sticky',
						top: 0,
						zIndex: 10,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						paddingInline: '28px',
						height: 64,
					}}
				>
					{/* Tiêu đề và mô tả của page đang mở */}
					<div style={{ minWidth: 0, lineHeight: 1.25 }}>
						{meta ? <>
							<Typography.Text strong ellipsis style={{ display: 'block', fontSize: 17, fontWeight: 800, color: COLORS.text.main }}>{meta.title}</Typography.Text>
							{meta.description && <Typography.Text type="secondary" ellipsis style={{ display: 'block', fontSize: 12.5 }}>{meta.description}</Typography.Text>}
						</> : <Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>CrewLink</Typography.Text>}
					</div>

					{/* Right User Actions */}
					<Space size={16} align="center">
						{push.available && push.permission === 'default' && (
							<Tooltip title="Nhận thông báo đẩy (tin nhắn, phê duyệt...) cả khi đang ở tab khác hoặc đã đóng tab">
								<Button icon={<BellOutlined />} onClick={() => void push.enable()}>
									Bật thông báo
								</Button>
							</Tooltip>
						)}
						{/* Nút hành động do page đặt vào qua PageHeader */}
						<div ref={setSlot} style={{ display: 'flex', alignItems: 'center', gap: 8 }} />
						{options.tenantOptions.length > 0 && (
							<div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
								<span style={{ fontSize: 12, fontWeight: 600, color: COLORS.text.secondary, whiteSpace: 'nowrap' }}>Công ty đang thao tác</span>
								<Select
									showSearch
									optionFilterProp="label"
									aria-label="Công ty đang thao tác"
									value={companyId}
									onChange={setCompanyId}
									options={options.tenantOptions}
									disabled={options.tenantOptions.length === 1}
									style={{ width: 'clamp(160px, 22vw, 280px)' }}
									placeholder="Chọn công ty"
								/>
							</div>
						)}
						{helpPage && <Tooltip title="Hướng dẫn trang này"><Link to={`/wiki?page=${helpPage}`} aria-label="Hướng dẫn trang này" style={{ display: 'inline-flex', alignItems: 'center', color: COLORS.text.secondary }}><BookOutlined /></Link></Tooltip>}
						<NotificationBell />
						<Dropdown menu={{ items: userDropdownItems }} trigger={['click']} placement="bottomRight">
							<button
								type="button"
								aria-label="Mở menu tài khoản"
								style={{
									appearance: 'none',
									font: 'inherit',
									textAlign: 'inherit',
									width: 'auto',
									display: 'flex',
									alignItems: 'center',
									gap: 10,
									padding: '4px 12px 4px 6px',
									borderRadius: 9999,
									border: '1px solid var(--color-border)',
									background: COLORS.bg.card,
									cursor: 'pointer',
									transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
									boxShadow: 'var(--shadow-xs)',
								}}
								onMouseEnter={(e) => {
									e.currentTarget.style.borderColor = COLORS.border.focus;
									e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
								}}
								onMouseLeave={(e) => {
									e.currentTarget.style.borderColor = 'var(--color-border)';
									e.currentTarget.style.boxShadow = 'var(--shadow-xs)';
								}}
							>
								<Avatar
									size={32}
									style={{
										backgroundColor: COLORS.primary.main,
										color: COLORS.text.inverse,
										fontWeight: 600,
										fontSize: 13,
									}}
								>
									{user?.phone ? user.phone.slice(-2) : <UserOutlined />}
								</Avatar>
								<div style={{ lineHeight: 1.2, textAlign: 'left' }}>
									<div style={{ fontWeight: 600, fontSize: 13, color: 'var(--color-text-main)' }}>
										{user?.phone || 'Quản trị viên'}
									</div>
									<div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
										{user?.permissions.length ?? 0} quyền được cấp
									</div>
								</div>
							</button>
						</Dropdown>
					</Space>
				</Header>

				{/* Page Content Viewport */}
				<Content
					className="animate-fade-in"
					style={{
						overflowY: 'auto',
						minHeight: 0,
						padding: '24px 32px 48px',
						maxWidth: 1600,
						width: '100%',
						margin: '0 auto',
					}}
				>
					<Outlet />
				</Content>
			</Layout>
		</Layout>
	);
}
