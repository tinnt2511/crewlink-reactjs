import {
	ApartmentOutlined,
	DashboardOutlined,
	IdcardOutlined,
	LogoutOutlined,
	SafetyCertificateOutlined,
	ShopOutlined,
	SwapOutlined,
	UserOutlined,
} from '@ant-design/icons';
import {
	Avatar,
	Dropdown,
	Flex,
	Layout,
	Menu,
	Space,
	Tag,
	Tooltip,
	Typography,
} from 'antd';

import type { MenuProps } from 'antd';
import { useMemo, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext';
import { COLORS } from '../theme/colors';

const { Header, Sider, Content } = Layout;

export function AppLayout() {
	const { user, logout, hasPermission } = useAuth();
	const location = useLocation();
	const navigate = useNavigate();
	const [collapsed, setCollapsed] = useState(false);

	const menuItems = useMemo(
		() => [
			{
				key: '/',
				icon: <DashboardOutlined style={{ fontSize: 16 }} />,
				label: <Link to="/">Tổng quan</Link>,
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
					{
						key: '/employees',
						icon: <IdcardOutlined style={{ fontSize: 16 }} />,
						label: <Link to="/employees">Hồ sơ Nhân viên</Link>,
					},
					{
						key: '/employees/positions', icon: <IdcardOutlined />, label: <Link to="/employees/positions">Vị trí & Cấp bậc</Link>,
					},
					{
						key: '/employees/reassign',
						icon: <SwapOutlined style={{ fontSize: 16 }} />,
						label: <Link to="/employees/reassign">Điều động Công tác</Link>,
					},
				],
			},
		].map(item => item.children ? { ...item, children: item.children.filter(child => hasPermission(
			child.key.startsWith('/organizations/worksites') ? 'WORKSITE_READ' : child.key.startsWith('/organizations') ? 'ORG_UNIT_READ' : child.key.endsWith('/reassign') ? 'EMPLOYEE_ASSIGNMENT_WRITE' : 'EMPLOYEE_READ'
		)) } : item).filter(item => !item.children || item.children.length > 0),
		[hasPermission],
	);

	async function handleLogout() {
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
						ID: {user?.id?.slice(0, 8)}...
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
								<div key={p} style={{ fontSize: 11 }}>• {p}</div>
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
			key: 'logout',
			icon: <LogoutOutlined style={{ color: COLORS.status.error }} />,
			danger: true,
			label: 'Đăng xuất',
			onClick: handleLogout,
		},
	];

	return (
		<Layout style={{ minHeight: '100vh', background: 'var(--color-bg-app)' }}>
			{/* Swiss Minimalist Light Sider */}
			<Sider
				collapsible
				collapsed={collapsed}
				onCollapse={setCollapsed}
				breakpoint="lg"
				width={260}
				style={{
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
						padding: collapsed ? '0' : '0 20px',
						borderBottom: `1px solid ${COLORS.border.default}`,
						background: COLORS.bg.card,
						transition: 'all 0.2s ease',
					}}
				>
					<div
						style={{
							width: 34,
							height: 34,
							borderRadius: 8,
							background: COLORS.primary.gradient,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							color: COLORS.text.inverse,
							fontWeight: 800,
							fontSize: 18,
							boxShadow: '0 2px 8px rgba(217, 119, 6, 0.35)',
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
								Enterprise Core
							</div>
						</div>
					)}
				</Flex>

				{/* Sidebar Menu */}
				<div style={{ padding: '12px 8px' }}>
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
			<Layout style={{ background: 'transparent' }}>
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
					{/* Left Page Indicator / Breadcrumb */}
					<Flex align="center" gap={12}>
						<Tag color="success" style={{ borderRadius: 6, fontWeight: 600, padding: '2px 8px', color: COLORS.emerald.dark, background: COLORS.emerald.light, borderColor: COLORS.emerald.border }}>
							LIVE WORKSPACE
						</Tag>
						<Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
							Hệ thống Điều phối Doanh nghiệp
						</Typography.Text>
					</Flex>

					{/* Right User Actions */}
					<Space size={16} align="center">
						<Dropdown menu={{ items: userDropdownItems }} trigger={['click']} placement="bottomRight">
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: 10,
									padding: '4px 12px 4px 6px',
									borderRadius: 9999,
									border: '1px solid var(--color-border)',
									background: COLORS.bg.card,
									cursor: 'pointer',
									transition: 'all 0.2s ease',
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
							</div>
						</Dropdown>
					</Space>
				</Header>

				{/* Page Content Viewport */}
				<Content
					className="animate-fade-in"
					style={{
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
