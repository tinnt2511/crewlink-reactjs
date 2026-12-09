import {
	ApartmentOutlined,
	ApiOutlined,
	AuditOutlined,
	BankOutlined,
	BarChartOutlined,
	BellOutlined,
	BookOutlined,
	CalendarOutlined,
	CarryOutOutlined,
	ClockCircleOutlined,
	ClusterOutlined,
	CompassOutlined,
	DashboardOutlined,
	DatabaseOutlined,
	DollarOutlined,
	EnvironmentOutlined,
	FileTextOutlined,
	FolderOpenOutlined,
	FormOutlined,
	GlobalOutlined,
	HistoryOutlined,
	IdcardOutlined,
	LogoutOutlined,
	MessageOutlined,
	NotificationOutlined,
	QuestionCircleOutlined,
	ReadOutlined,
	SafetyCertificateOutlined,
	ScheduleOutlined,
	SettingOutlined,
	ShopOutlined,
	SwapOutlined,
	TagsOutlined,
	TeamOutlined,
	UserOutlined,
	WalletOutlined,
} from '@ant-design/icons';
import {
	Avatar,
	Badge,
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
import { useEffect, useMemo, useState, type ReactNode } from 'react';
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
import { GuidedTour } from './tour/GuidedTour';
import { MAIN_TOUR, PAGE_TOURS } from './tour/tourSteps';
import { isTourAdmin, tourAnchor, useGuidedTour } from './tour/tourState';

const { Header, Sider, Content } = Layout;

const PORTFOLIO_URL = 'https://portfolio-tinnt.vercel.app/';


export function AppLayout() {
	return <PageHeaderProvider><AppLayoutInner /></PageHeaderProvider>;
}

function AppLayoutInner() {
	const { meta, setSlot } = usePageHeaderState();
	const { user, logout, hasPermission } = useAuth();
	const location = useLocation();
	const helpPage = WIKI_PAGE_OF_ROUTE[location.pathname];
	const navigate = useNavigate();
	const [collapsed, setCollapsed] = useState(false);
	const chatConversations = useChatConversations();
	const push = usePushNotifications();
	const options = useOperationOptions();
	const [companyId, setCompanyId] = useCompanyState();
	const tourAdmin = isTourAdmin(hasPermission);
	const tour = useGuidedTour('main', user?.id, tourAdmin);
	const pageTourSteps = PAGE_TOURS[location.pathname];
	// Tour của page chỉ tự mở sau khi đã xem tour giới thiệu chung, để hai tour không chồng lên nhau.
	const pageTour = useGuidedTour(pageTourSteps ? `page:${location.pathname}` : null, user?.id, tourAdmin && tour.seen && !tour.open);
	const chatUnread = (chatConversations.data ?? []).reduce((sum, c) => sum + c.unreadCount, 0);

	const menuItems = useMemo<MenuProps['items']>(() => {
		const leaf = (to: string, icon: ReactNode, label: ReactNode, perms?: string[]) => ({ key: to, icon, label: <Link to={to}>{label}</Link>, perms });
		const allowed = <T extends { perms?: string[] },>(items: T[]) => items.filter(({ perms }) => perms?.some(hasPermission)).map(({ perms: _perms, ...item }) => item);
		const contentLeaves = allowed([
			leaf('/posts', <NotificationOutlined />, <span {...tourAnchor('m-posts')}>Bảng tin</span>, [PERMISSIONS.POST_READ]),
			leaf('/blogs', <ReadOutlined />, <span {...tourAnchor('m-blogs')}>Blog</span>, [PERMISSIONS.BLOG_READ, PERMISSIONS.BLOG_CREATE]),
		]);
		const groups = [
			{
				key: 'g-blog-admin', icon: <FormOutlined />, label: <span {...tourAnchor('g-blog-admin')}>Quản trị blog</span>,
				children: [
					leaf('/blogs/review', <AuditOutlined />, 'Hàng chờ duyệt', [PERMISSIONS.BLOG_REVIEW]),
					leaf('/blogs/mine', <FileTextOutlined />, 'Blog của tôi', [PERMISSIONS.BLOG_CREATE]),
					leaf('/blogs/categories', <TagsOutlined />, 'Chuyên mục', [PERMISSIONS.BLOG_MANAGE]),
				],
			},
			{
				key: 'g-org', label: <span {...tourAnchor('g-org')}>Tổ chức</span>, icon: <ApartmentOutlined />,
				children: [
					leaf('/organizations/tenants', <BankOutlined />, 'Công ty & pháp nhân', [PERMISSIONS.ORG_UNIT_READ]),
					leaf('/organizations/structure', <ClusterOutlined />, 'Cơ cấu tổ chức', [PERMISSIONS.ORG_UNIT_READ]),
					leaf('/organizations/worksites', <ShopOutlined />, 'Địa điểm & công trình', [PERMISSIONS.WORKSITE_READ]),
				],
			},
			{
				key: 'g-hr', label: <span {...tourAnchor('g-hr')}>Nhân sự</span>, icon: <IdcardOutlined />,
				children: [
					leaf('/employees', <UserOutlined />, 'Hồ sơ nhân viên', [PERMISSIONS.EMPLOYEE_READ]),
					leaf('/employees/positions', <IdcardOutlined />, 'Vị trí & cấp bậc', [PERMISSIONS.EMPLOYEE_READ]),
					leaf('/employees/reassign', <SwapOutlined />, 'Điều động', [PERMISSIONS.EMPLOYEE_ASSIGNMENT_WRITE]),
					leaf('/contracts', <FileTextOutlined />, 'Hợp đồng', [PERMISSIONS.CONTRACT_READ]),
					leaf('/documents', <FolderOpenOutlined />, 'Hồ sơ công ty', [PERMISSIONS.DOCUMENT_READ]),
					leaf('/policy', <SafetyCertificateOutlined />, 'Chính sách', [PERMISSIONS.POLICY_READ]),
				],
			},
			{
				key: 'g-team', icon: <TeamOutlined />, label: <span {...tourAnchor('g-team')}>Đội nhóm</span>,
				children: [
					leaf('/team', <UserOutlined />, 'Đội của tôi', [PERMISSIONS.GRAPH_SCOPE_SELF, PERMISSIONS.GRAPH_SCOPE_QUERY]),
					leaf('/groups', <TeamOutlined />, 'Nhóm', [PERMISSIONS.GROUP_READ]),
					leaf('/events', <CalendarOutlined />, 'Lịch sự kiện', [PERMISSIONS.EVENT_READ]),
				],
			},
			{
				key: 'g-time', label: <span {...tourAnchor('g-time')}>Chấm công & phép</span>, icon: <ClockCircleOutlined />,
				children: [
					leaf('/attendance', <ClockCircleOutlined />, 'Chấm công', [PERMISSIONS.ATTENDANCE_READ]),
					leaf('/punch', <EnvironmentOutlined />, 'Chấm công của tôi', [PERMISSIONS.ATTENDANCE_PUNCH]),
					leaf('/roster', <ScheduleOutlined />, 'Lịch ca & đổi ca', [PERMISSIONS.ROSTER_READ]),
					leaf('/leave', <CarryOutOutlined />, 'Phép & đơn từ', [PERMISSIONS.LEAVE_READ]),
					leaf('/workflow', <AuditOutlined />, 'Phê duyệt', [PERMISSIONS.WORKFLOW_READ]),
				],
			},
			{
				key: 'g-pay', label: <span {...tourAnchor('g-pay')}>Lương & báo cáo</span>, icon: <WalletOutlined />,
				children: [
					leaf('/payroll', <WalletOutlined />, 'Bảng lương', [PERMISSIONS.PAYROLL_READ]),
					leaf('/payslips', <FileTextOutlined />, 'Phiếu lương của tôi', [PERMISSIONS.PAYSLIP_VIEW]),
					leaf('/salary', <DollarOutlined />, 'Mức lương', [PERMISSIONS.SALARY_READ]),
					leaf('/reports', <BarChartOutlined />, 'Báo cáo', [PERMISSIONS.EMPLOYEE_REPORT, PERMISSIONS.PAYROLL_REPORT]),
				],
			},
			{
				key: 'g-sys', label: <span {...tourAnchor('g-sys')}>Hệ thống</span>, icon: <SettingOutlined />,
				children: [
					leaf('/iam/admin', <SafetyCertificateOutlined />, 'Tài khoản & phân quyền', [PERMISSIONS.IAM_ADMIN]),
					leaf('/catalog', <DatabaseOutlined />, 'Danh mục & pháp lý', [PERMISSIONS.CATALOG_READ, PERMISSIONS.CATALOG_WRITE, PERMISSIONS.LEGAL_PARAMETER_READ, PERMISSIONS.LEGAL_PARAMETER_WRITE]),
					leaf('/integrations', <ApiOutlined />, 'Tích hợp', [PERMISSIONS.INTEGRATION_INGEST, PERMISSIONS.INTEGRATION_EXPORT, PERMISSIONS.INTEGRATION_MANAGE]),
					leaf('/files', <FolderOpenOutlined />, 'Kho tệp', [PERMISSIONS.STORAGE_READ, PERMISSIONS.STORAGE_WRITE]),
					leaf('/audit', <HistoryOutlined />, 'Nhật ký thay đổi', [PERMISSIONS.AUDIT_READ]),
					leaf('/admin/graph', <ClusterOutlined />, 'Sức khỏe đồ thị', [PERMISSIONS.GRAPH_RECONCILE]),
					leaf('/admin/jobs', <ScheduleOutlined />, 'Job định kỳ', [PERMISSIONS.JOB_READ]),
				],
			},
		];
		const visibleGroups = groups
			.map(({ children, ...group }) => ({
				...group,
				children: allowed(children),
			}))
			.filter((group) => group.children.length > 0);
		return [
			{ key: '/', icon: <DashboardOutlined />, label: <Link to="/" {...tourAnchor('m-dashboard')}>Tổng quan</Link> },
			...contentLeaves,
			...visibleGroups,
			// Hướng dẫn (wiki) dành cho mọi tài khoản đã đăng nhập, không gắn permission.
			{ key: '/wiki', icon: <BookOutlined />, label: <Link to="/wiki" {...tourAnchor('wiki')}>Hướng dẫn</Link> },
		];
	}, [hasPermission]);

	// Chỉ mở nhóm chứa trang hiện tại; người dùng có thể mở/đóng nhóm khác.
	const activeGroup = useMemo(() => {
		const group = (menuItems ?? []).find((item) => item && 'children' in item && item.children?.some((c) => c && c.key === location.pathname));
		return group?.key ? String(group.key) : undefined;
	}, [menuItems, location.pathname]);
	const [openKeys, setOpenKeys] = useState<string[]>([]);
	useEffect(() => { if (activeGroup) setOpenKeys([activeGroup]); }, [activeGroup]);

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
			label: `Quyền hạn (${user?.permissions.length ?? 0})`,
			onClick: () => navigate('/account/permissions'),
		},
		{
			type: 'divider',
		},
		...(push.available && push.permission === 'default' ? [{
			key: 'enable-push',
			icon: <BellOutlined />,
			label: 'Bật thông báo đẩy',
			onClick: () => void push.enable(),
		}] : []),
		{
			key: 'onboarding-tour',
			icon: <CompassOutlined />,
			label: 'Hướng dẫn nhanh',
			onClick: tour.start,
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

				{/* Công ty đang thao tác: ngữ cảnh toàn cục, chỉ hiện khi có nhiều hơn một công ty */}
				{!collapsed && options.tenantOptions.length > 1 && (
					<div {...tourAnchor('company-select')} style={{ flexShrink: 0, padding: '12px 16px', borderBottom: `1px solid ${COLORS.border.default}` }}>
						<div style={{ fontSize: 11, fontWeight: 700, color: COLORS.text.secondary, letterSpacing: '0.05em', marginBottom: 6 }}>CÔNG TY ĐANG THAO TÁC</div>
						<Select
							showSearch
							optionFilterProp="label"
							aria-label="Công ty đang thao tác"
							value={companyId}
							onChange={setCompanyId}
							options={options.tenantOptions}
							style={{ width: '100%' }}
							placeholder="Chọn công ty"
						/>
					</div>
				)}

				{/* Sidebar Menu */}
				<div className="app-sidebar-menu" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '12px 8px' }}>
					<Menu
						mode="inline"
						selectedKeys={[location.pathname]}
						openKeys={collapsed ? undefined : openKeys}
						onOpenChange={(keys) => setOpenKeys(keys.slice(-1))}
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
					{/* Tiêu đề và mô tả của page đang mở, kèm link hướng dẫn của page */}
					<Flex align="center" gap={10} style={{ minWidth: 0, flex: 1 }}>
						<div style={{ minWidth: 0, lineHeight: 1.25 }}>
							{meta ? <>
								<Typography.Text strong ellipsis style={{ display: 'block', fontSize: 17, fontWeight: 800, color: COLORS.text.main }}>{meta.title}</Typography.Text>
								{meta.description && <Typography.Text type="secondary" ellipsis style={{ display: 'block', fontSize: 12.5 }}>{meta.description}</Typography.Text>}
							</> : <Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>CrewLink</Typography.Text>}
						</div>
						{helpPage && <Tooltip title="Hướng dẫn trang này"><Link to={`/wiki?page=${helpPage}`} aria-label="Hướng dẫn trang này" {...tourAnchor('page-help')} style={{ display: 'inline-flex', alignItems: 'center', color: COLORS.text.secondary, flexShrink: 0 }}><QuestionCircleOutlined /></Link></Tooltip>}
						{pageTour.available && <Tooltip title="Tour giới thiệu trang này"><button type="button" aria-label="Tour giới thiệu trang này" onClick={pageTour.start} style={{ display: 'inline-flex', alignItems: 'center', padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', color: COLORS.text.secondary, flexShrink: 0 }}><CompassOutlined /></button></Tooltip>}
					</Flex>

					{/* Right User Actions */}
					<Space size={16} align="center" style={{ flexShrink: 0 }}>
						{/* Nút hành động do page đặt vào qua PageHeader */}
						<div ref={setSlot} {...tourAnchor('page-actions')} style={{ display: 'flex', alignItems: 'center', gap: 8 }} />
						<Tooltip title="Xem portfolio của tác giả">
							<a
								href={PORTFOLIO_URL}
								target="_blank"
								rel="noopener noreferrer"
								aria-label="Mở portfolio của tác giả (tab mới)"
								style={{
									display: 'inline-flex',
									alignItems: 'center',
									gap: 6,
									height: 40,
									padding: '0 14px',
									borderRadius: 9999,
									border: '1px solid var(--color-border)',
									background: COLORS.bg.card,
									color: COLORS.text.secondary,
									fontSize: 13,
									fontWeight: 600,
									boxShadow: 'var(--shadow-xs)',
									transition: 'all 0.2s ease',
								}}
								onMouseEnter={(e) => {
									e.currentTarget.style.borderColor = COLORS.border.focus;
									e.currentTarget.style.color = COLORS.primary.main;
									e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
								}}
								onMouseLeave={(e) => {
									e.currentTarget.style.borderColor = 'var(--color-border)';
									e.currentTarget.style.color = COLORS.text.secondary;
									e.currentTarget.style.boxShadow = 'var(--shadow-xs)';
								}}
							>
								<GlobalOutlined style={{ fontSize: 16 }} />
								Về tác giả
							</a>
						</Tooltip>
						<Tooltip title="Tin nhắn">
							<button
								type="button"
								aria-label="Tin nhắn"
								{...tourAnchor('chat')}
								onClick={() => navigate('/chat')}
								style={{
									display: 'inline-flex',
									alignItems: 'center',
									justifyContent: 'center',
									width: 40,
									height: 40,
									borderRadius: 9999,
									border: '1px solid var(--color-border)',
									background: COLORS.bg.card,
									cursor: 'pointer',
									boxShadow: 'var(--shadow-xs)',
									transition: 'all 0.2s ease',
									padding: 0,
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
								<Badge count={chatUnread} size="small" overflowCount={99}>
									<MessageOutlined style={{ fontSize: 18, color: COLORS.text.secondary }} />
								</Badge>
							</button>
						</Tooltip>
						<span {...tourAnchor('notifications')} style={{ display: 'inline-flex' }}><NotificationBell /></span>
						<Dropdown menu={{ items: userDropdownItems }} trigger={['click']} placement="bottomRight">
							<button
								type="button"
								aria-label="Mở menu tài khoản"
								{...tourAnchor('account-menu')}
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
					{...tourAnchor('page-content')}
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
				{tour.open && <GuidedTour steps={MAIN_TOUR} onClose={tour.close} />}
				{pageTour.open && pageTourSteps && <GuidedTour key={location.pathname} steps={pageTourSteps} onClose={pageTour.close} />}
			</Layout>
		</Layout>
	);
}
