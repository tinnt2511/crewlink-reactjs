import {
	ApartmentOutlined,
	CheckCircleOutlined,
	IdcardOutlined,
	ShopOutlined,
	SwapOutlined,
	TeamOutlined,
	UserOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Avatar, Badge, Button, Card, Col, Flex, Progress, Row, Space, Tag, Typography } from 'antd';

import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';

import { employeeApi } from '../api/employeeApi';
import { organizationApi } from '../api/organizationApi';
import { workSiteApi } from '../api/workSiteApi';
import { useAuth } from '../auth/AuthContext';
import { COLORS } from '../theme/colors';
import { PageHeader } from '../layout/PageHeader';
import { MetricCard } from '../components/MetricCard';
import { TodayTasks } from '../components/TodayTasks';
import { tourAnchor } from '../layout/tour/tourState';

export function DashboardPage() {
	const { user } = useAuth();
	const navigate = useNavigate();

	const { data: orgUnits = [], isLoading: loadingOrg, error: orgError, refetch: refetchOrg } = useQuery({
		queryKey: ['orgUnits'],
		queryFn: () => organizationApi.listOrgUnits(),
	});

	const { data: workSites = [], isLoading: loadingSites, error: sitesError, refetch: refetchSites } = useQuery({
		queryKey: ['workSites'],
		queryFn: () => workSiteApi.listWorkSites(),
	});

	const { data: employees = [], isLoading: loadingEmployees, error: employeesError, refetch: refetchEmployees } = useQuery({
		queryKey: ['employees'],
		queryFn: () => employeeApi.listEmployees(),
	});

	const { data: self } = useQuery({ queryKey: ['dashboard-self', user?.employeeId], queryFn: () => employeeApi.getEmployee(user!.employeeId!), enabled: !!user?.employeeId, retry: false });

	const activeEmployees = employees.filter((e) => e.status === 'ACTIVE').length;
	const activeSites = workSites.filter((w) => w.status === 'ACTIVE').length;
	const activeRatio = employees.length > 0 ? Math.round((activeEmployees / employees.length) * 100) : 100;

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
			<PageHeader title="Tổng quan" description="Giám sát cơ cấu tổ chức, công trình và nhân lực của doanh nghiệp." />
			{/* Light Swiss Minimalist Welcome Hero Card */}
			<div
				style={{
					background: `linear-gradient(135deg, ${COLORS.bg.card} 0%, ${COLORS.bg.tint} 60%, ${COLORS.primary.light} 100%)`,
					borderRadius: COLORS.radius.lg,
					padding: '28px 32px',
					border: `1px solid ${COLORS.border.default}`,
					boxShadow: 'var(--shadow-xs)',
					position: 'relative',
					overflow: 'hidden',
				}}
			>
				{/* Background subtle decorative mint pattern */}
				<div
					style={{
						position: 'absolute',
						right: -20,
						top: -20,
						width: 220,
						height: 220,
						borderRadius: '50%',
						background: 'radial-gradient(circle, rgba(16, 185, 129, 0.12) 0%, rgba(16, 185, 129, 0) 70%)',
						pointerEvents: 'none',
					}}
				/>
				<Row justify="space-between" align="middle" gutter={[24, 24]}>
					<Col xs={24} md={16}>
						<Space direction="vertical" size={8}>
							<Tag
								style={{
									background: COLORS.emerald.light,
									color: COLORS.emerald.dark,
									border: `1px solid ${COLORS.emerald.border}`,
									borderRadius: 6,
									fontWeight: 600,
									fontSize: 12,
									padding: '2px 10px',
								}}
							>
								{dayjs().format('dddd, DD/MM/YYYY')}
							</Tag>
							<Typography.Title level={2} style={{ color: COLORS.text.main, margin: '2px 0 0', fontWeight: 800, letterSpacing: '-0.02em' }}>
								Xin chào, {self?.fullName ?? (user?.phone || 'Quản trị viên')}!
							</Typography.Title>
							<Typography.Paragraph style={{ color: COLORS.text.secondary, fontSize: 14, margin: 0, maxWidth: 640, lineHeight: 1.6 }}>
								Chào mừng đến với trung tâm điều hành CrewLink. Giám sát cơ cấu tổ chức, hệ thống công trình và điều phối nhân lực tức thời.
							</Typography.Paragraph>
						</Space>
					</Col>
					<Col xs={24} md={8} style={{ textAlign: 'right' }} {...tourAnchor('dash-shortcuts')}>
						<Space size={12} wrap>
							<Button
								size="large"
								icon={<ApartmentOutlined />}
								onClick={() => navigate('/organizations/structure')}
								style={{
									borderRadius: COLORS.radius.sm,
									fontWeight: 600,
									background: COLORS.bg.card,
									borderColor: COLORS.border.default,
									color: COLORS.text.secondary,
									boxShadow: 'var(--shadow-xs)',
								}}
							>
								Sơ đồ Tổ chức
							</Button>
							<Button
								type="primary"
								size="large"
								icon={<SwapOutlined />}
								onClick={() => navigate('/employees/reassign')}
								style={{
									background: COLORS.primary.gradient,
									color: COLORS.text.inverse,
									border: 'none',
									borderRadius: COLORS.radius.sm,
									fontWeight: 700,
									boxShadow: COLORS.primary.shadow,
								}}
							>
								Điều động Nhân sự
							</Button>
						</Space>
					</Col>
				</Row>
			</div>

			{/* Executive Metric Cards */}
			<Row gutter={[20, 20]} {...tourAnchor('dash-metrics')}>
				<Col xs={24} sm={12} lg={6}>
					<MetricCard label="Đơn vị tổ chức" value={orgUnits.length} icon={<ApartmentOutlined />} loading={loadingOrg} error={orgError} onRetry={() => void refetchOrg()} onActivate={() => navigate('/organizations/structure')} description={<><CheckCircleOutlined /> Đang vận hành</>} />
				</Col>
				<Col xs={24} sm={12} lg={6}>
					<MetricCard label="Địa điểm & công trình" value={workSites.length} icon={<ShopOutlined />} loading={loadingSites} error={sitesError} onRetry={() => void refetchSites()} onActivate={() => navigate('/organizations/worksites')} description={<><Badge status="success" /> {activeSites} điểm đang mở</>} />
				</Col>
				<Col xs={24} sm={12} lg={6}>
					<MetricCard label="Tổng nhân sự" value={employees.length} icon={<IdcardOutlined />} loading={loadingEmployees} error={employeesError} onRetry={() => void refetchEmployees()} onActivate={() => navigate('/employees')} description={<><TeamOutlined /> {activeEmployees} đang hoạt động</>} />
				</Col>
				<Col xs={24} sm={12} lg={6}>
					<MetricCard label="Hồ sơ đang hoạt động" value={`${activeRatio}%`} icon={<SwapOutlined />} attention={activeRatio < 80} description={<Progress percent={activeRatio} showInfo={false} strokeColor={COLORS.primary.main} trailColor={COLORS.border.subtle} size={['100%', 6]} />} />
				</Col>
			</Row>

			{/* Main Grid: Fast Access & System Details */}
			<Row gutter={[20, 20]}>
				<Col xs={24} lg={16} {...tourAnchor('dash-tasks')}>
					<TodayTasks />
				</Col>

				<Col xs={24} lg={8} {...tourAnchor('dash-session')}>
					<Card
						title={<span style={{ fontWeight: 700, fontSize: 16 }}>Phiên Làm việc & Bảo mật</span>}
						style={{ borderRadius: COLORS.radius.lg }}
					>
						<Flex vertical gap={16}>
							<div
								style={{
									padding: '16px',
									borderRadius: COLORS.radius.md,
									background: COLORS.bg.app,
									border: `1px solid ${COLORS.border.default}`,
								}}
							>
								<Flex align="center" gap={12}>
									<Avatar size={44} style={{ backgroundColor: COLORS.primary.main, color: '#fff', fontWeight: 700 }}>
										{user?.phone ? user.phone.slice(-2) : <UserOutlined />}
									</Avatar>
									<div>
										<div style={{ fontWeight: 700, fontSize: 15, color: COLORS.text.main }}>
											{user?.phone}
										</div>
										<div style={{ fontSize: 12, color: COLORS.text.muted }}>
											Tài khoản quản trị đang hoạt động
										</div>
									</div>
								</Flex>
							</div>

							<div style={{ borderTop: `1px solid ${COLORS.border.subtle}`, paddingTop: 16 }}>
								<Flex justify="space-between" align="center">
									<Space>
										<Badge status="success" />
										<span style={{ fontSize: 13, color: COLORS.text.secondary, fontWeight: 500 }}>
											Hệ thống CrewLink v0.0.1
										</span>
									</Space>
									<Tag color="green">Đang hoạt động</Tag>
								</Flex>
							</div>
						</Flex>
					</Card>
				</Col>
			</Row>
		</div>
	);
}
