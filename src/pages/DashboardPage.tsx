import {
	ApartmentOutlined,
	ArrowRightOutlined,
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
import { permissionLabel } from '../auth/permissionLabels';
import { COLORS } from '../theme/colors';

export function DashboardPage() {
	const { user } = useAuth();
	const navigate = useNavigate();

	const { data: orgUnits = [], isLoading: loadingOrg } = useQuery({
		queryKey: ['orgUnits'],
		queryFn: () => organizationApi.listOrgUnits(),
	});

	const { data: workSites = [], isLoading: loadingSites } = useQuery({
		queryKey: ['workSites'],
		queryFn: () => workSiteApi.listWorkSites(),
	});

	const { data: employees = [], isLoading: loadingEmployees } = useQuery({
		queryKey: ['employees'],
		queryFn: () => employeeApi.listEmployees(),
	});

	const activeEmployees = employees.filter((e) => e.status === 'ACTIVE').length;
	const activeSites = workSites.filter((w) => w.status === 'ACTIVE').length;
	const activeRatio = employees.length > 0 ? Math.round((activeEmployees / employees.length) * 100) : 100;

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
			{/* Light Swiss Minimalist Welcome Hero Card */}
			<div
				style={{
					background: `linear-gradient(135deg, #ffffff 0%, #fafcfb 60%, ${COLORS.primary.light} 100%)`,
					borderRadius: 14,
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
								Xin chào, {user?.phone || 'Quản trị viên'}!
							</Typography.Title>
							<Typography.Paragraph style={{ color: COLORS.text.secondary, fontSize: 14, margin: 0, maxWidth: 640, lineHeight: 1.6 }}>
								Chào mừng đến với trung tâm điều hành CrewLink. Giám sát cơ cấu tổ chức, hệ thống công trình và điều phối nhân lực tức thời.
							</Typography.Paragraph>
						</Space>
					</Col>
					<Col xs={24} md={8} style={{ textAlign: 'right' }}>
						<Space size={12} wrap>
							<Button
								size="large"
								icon={<ApartmentOutlined />}
								onClick={() => navigate('/organizations/structure')}
								style={{
									borderRadius: 8,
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
									borderRadius: 8,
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
			<Row gutter={[20, 20]}>
				{/* Org Units */}
				<Col xs={24} sm={12} lg={6}>
					<Card
						hoverable
						onClick={() => navigate('/organizations/structure')}
						style={{ borderRadius: 12, cursor: 'pointer' }}
					>
						<Flex justify="space-between" align="start">
							<div>
								<Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
									ĐƠN VỊ TỔ CHỨC
								</Typography.Text>
								<div style={{ fontSize: 32, fontWeight: 800, color: COLORS.text.main, margin: '4px 0' }}>
									{loadingOrg ? '...' : orgUnits.length}
								</div>
								<div style={{ fontSize: 12, color: COLORS.emerald.dark, display: 'flex', alignItems: 'center', gap: 4 }}>
									<CheckCircleOutlined /> Đang vận hành trực tuyến
								</div>
							</div>
							<div
								style={{
									width: 44,
									height: 44,
									borderRadius: 10,
									background: COLORS.emerald.light,
									color: COLORS.primary.main,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									fontSize: 20,
								}}
							>
								<ApartmentOutlined />
							</div>
						</Flex>
					</Card>
				</Col>

				{/* Work Sites */}
				<Col xs={24} sm={12} lg={6}>
					<Card
						hoverable
						onClick={() => navigate('/organizations/worksites')}
						style={{ borderRadius: 12, cursor: 'pointer' }}
					>
						<Flex justify="space-between" align="start">
							<div>
								<Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
									ĐỊA ĐIỂM & CÔNG TRÌNH
								</Typography.Text>
								<div style={{ fontSize: 32, fontWeight: 800, color: COLORS.text.main, margin: '4px 0' }}>
									{loadingSites ? '...' : workSites.length}
								</div>
								<div style={{ fontSize: 12, color: COLORS.emerald.dark, display: 'flex', alignItems: 'center', gap: 4 }}>
									<Badge status="success" /> {activeSites} điểm đang mở
								</div>
							</div>
							<div
								style={{
									width: 44,
									height: 44,
									borderRadius: 10,
									background: COLORS.emerald.light,
									color: COLORS.primary.main,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									fontSize: 20,
								}}
							>
								<ShopOutlined />
							</div>
						</Flex>
					</Card>
				</Col>

				{/* Total Employees */}
				<Col xs={24} sm={12} lg={6}>
					<Card
						hoverable
						onClick={() => navigate('/employees')}
						style={{ borderRadius: 12, cursor: 'pointer' }}
					>
						<Flex justify="space-between" align="start">
							<div>
								<Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
									TỔNG NHÂN SỰ
								</Typography.Text>
								<div style={{ fontSize: 32, fontWeight: 800, color: COLORS.text.main, margin: '4px 0' }}>
									{loadingEmployees ? '...' : employees.length}
								</div>
								<div style={{ fontSize: 12, color: COLORS.emerald.dark, display: 'flex', alignItems: 'center', gap: 4 }}>
									<TeamOutlined /> {activeEmployees} đang hoạt động
								</div>
							</div>
							<div
								style={{
									width: 44,
									height: 44,
									borderRadius: 10,
									background: COLORS.emerald.light,
									color: COLORS.primary.main,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									fontSize: 20,
								}}
							>
								<IdcardOutlined />
							</div>
						</Flex>
					</Card>
				</Col>

				{/* Active Ratio */}
				<Col xs={24} sm={12} lg={6}>
					<Card style={{ borderRadius: 12 }}>
						<Flex justify="space-between" align="start">
							<div>
								<Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
									TỶ LỆ KHẢ DỤNG
								</Typography.Text>
								<div style={{ fontSize: 32, fontWeight: 800, color: COLORS.text.main, margin: '4px 0' }}>
									{activeRatio}%
								</div>
								<Progress
									percent={activeRatio}
									showInfo={false}
									strokeColor={COLORS.primary.main}
									trailColor={COLORS.border.subtle}
									size={['100%', 6]}
								/>
							</div>
							<div
								style={{
									width: 44,
									height: 44,
									borderRadius: 10,
									background: COLORS.emerald.light,
									color: COLORS.primary.main,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									fontSize: 20,
								}}
							>
								<SwapOutlined />
							</div>
						</Flex>
					</Card>
				</Col>
			</Row>

			{/* Main Grid: Fast Access & System Details */}
			<Row gutter={[20, 20]}>
				{/* Quick Modules */}
				<Col xs={24} lg={16}>
					<Card
						title={<span style={{ fontWeight: 700, fontSize: 16 }}>Truy cập Nhanh Phân hệ Điều hành</span>}
						style={{ borderRadius: 14 }}
					>
						<Row gutter={[16, 16]}>
							<Col xs={24} sm={12}>
								<Card
									type="inner"
									hoverable
									onClick={() => navigate('/organizations/structure')}
									style={{
										borderRadius: 10,
										background: COLORS.bg.app,
										border: `1px solid ${COLORS.border.default}`,
										cursor: 'pointer',
									}}
								>
									<Flex align="center" gap={10} style={{ marginBottom: 10 }}>
										<div
											style={{
												width: 32,
												height: 32,
												borderRadius: 8,
												background: COLORS.emerald.light,
												color: COLORS.primary.main,
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												fontSize: 16,
											}}
										>
											<ApartmentOutlined />
										</div>
										<span style={{ fontWeight: 700, fontSize: 15, color: COLORS.text.main }}>
											Cơ cấu Tổ chức
										</span>
									</Flex>
									<Typography.Paragraph type="secondary" style={{ fontSize: 13, minHeight: 40, margin: '0 0 12px' }}>
										Quản lý sơ đồ cây phân cấp đơn vị, cây phòng ban theo mô hình Effective Dating và lịch sử biến động.
									</Typography.Paragraph>
									<div style={{ color: COLORS.primary.main, fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
										Mở sơ đồ tổ chức <ArrowRightOutlined style={{ fontSize: 12 }} />
									</div>
								</Card>
							</Col>

							<Col xs={24} sm={12}>
								<Card
									type="inner"
									hoverable
									onClick={() => navigate('/organizations/worksites')}
									style={{
										borderRadius: 10,
										background: COLORS.bg.app,
										border: `1px solid ${COLORS.border.default}`,
										cursor: 'pointer',
									}}
								>
									<Flex align="center" gap={10} style={{ marginBottom: 10 }}>
										<div
											style={{
												width: 32,
												height: 32,
												borderRadius: 8,
												background: COLORS.emerald.light,
												color: COLORS.primary.main,
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												fontSize: 16,
											}}
										>
											<ShopOutlined />
										</div>
										<span style={{ fontWeight: 700, fontSize: 15, color: COLORS.text.main }}>
											Địa điểm & Công trình
										</span>
									</Flex>
									<Typography.Paragraph type="secondary" style={{ fontSize: 13, minHeight: 40, margin: '0 0 12px' }}>
										Thiết lập tọa độ GPS, bán kính Geofence cho văn phòng, kho xưởng và công trình phục vụ điều hành.
									</Typography.Paragraph>
									<div style={{ color: COLORS.primary.main, fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
										Quản lý công trình <ArrowRightOutlined style={{ fontSize: 12 }} />
									</div>
								</Card>
							</Col>

							<Col xs={24} sm={12}>
								<Card
									type="inner"
									hoverable
									onClick={() => navigate('/employees')}
									style={{
										borderRadius: 10,
										background: COLORS.bg.app,
										border: `1px solid ${COLORS.border.default}`,
										cursor: 'pointer',
									}}
								>
									<Flex align="center" gap={10} style={{ marginBottom: 10 }}>
										<div
											style={{
												width: 32,
												height: 32,
												borderRadius: 8,
												background: COLORS.emerald.light,
												color: COLORS.primary.main,
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												fontSize: 16,
											}}
										>
											<IdcardOutlined />
										</div>
										<span style={{ fontWeight: 700, fontSize: 15, color: COLORS.text.main }}>
											Hồ sơ Nhân sự
										</span>
									</Flex>
									<Typography.Paragraph type="secondary" style={{ fontSize: 13, minHeight: 40, margin: '0 0 12px' }}>
										Tra cứu thông tin nhân viên, mã số, liên hệ, chức danh và hồ sơ cá nhân đồng bộ.
									</Typography.Paragraph>
									<div style={{ color: COLORS.primary.main, fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
										Xem danh sách nhân sự <ArrowRightOutlined style={{ fontSize: 12 }} />
									</div>
								</Card>
							</Col>

							<Col xs={24} sm={12}>
								<Card
									type="inner"
									hoverable
									onClick={() => navigate('/employees/reassign')}
									style={{
										borderRadius: 10,
										background: COLORS.bg.app,
										border: `1px solid ${COLORS.border.default}`,
										cursor: 'pointer',
									}}
								>
									<Flex align="center" gap={10} style={{ marginBottom: 10 }}>
										<div
											style={{
												width: 32,
												height: 32,
												borderRadius: 8,
												background: COLORS.emerald.light,
												color: COLORS.primary.main,
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												fontSize: 16,
											}}
										>
											<SwapOutlined />
										</div>
										<span style={{ fontWeight: 700, fontSize: 15, color: COLORS.text.main }}>
											Điều động Công tác
										</span>
									</Flex>
									<Typography.Paragraph type="secondary" style={{ fontSize: 13, minHeight: 40, margin: '0 0 12px' }}>
										Quy trình luân chuyển nhân sự giữa các phòng ban, công trình có kiểm soát thời gian hiệu lực.
									</Typography.Paragraph>
									<div style={{ color: COLORS.primary.main, fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
										Tạo lệnh điều động <ArrowRightOutlined style={{ fontSize: 12 }} />
									</div>
								</Card>
							</Col>
						</Row>
					</Card>
				</Col>

				{/* Session & Security Info */}
				<Col xs={24} lg={8}>
					<Card
						title={<span style={{ fontWeight: 700, fontSize: 16 }}>Phiên Làm việc & Bảo mật</span>}
						style={{ borderRadius: 14 }}
					>
						<Flex vertical gap={16}>
							<div
								style={{
									padding: '16px',
									borderRadius: 10,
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
											ID: <code>{user?.id?.slice(0, 16)}...</code>
										</div>
									</div>
								</Flex>
							</div>

							<div>
								<Typography.Text strong style={{ fontSize: 13, color: COLORS.text.secondary, display: 'block', marginBottom: 8 }}>
									QUYỀN HẠN TRUY CẬP ({user?.permissions.length || 0})
								</Typography.Text>
								<Space size={[0, 6]} wrap>
									{user?.permissions.map((perm) => (
										<Tag color="success" key={perm} style={{ borderRadius: 4, padding: '2px 8px', fontSize: 12, color: COLORS.emerald.dark, background: COLORS.emerald.light, borderColor: COLORS.emerald.border }}>
											{permissionLabel(perm)}
										</Tag>
									))}
								</Space>
							</div>

							<div style={{ borderTop: `1px solid ${COLORS.border.subtle}`, paddingTop: 16 }}>
								<Flex justify="space-between" align="center">
									<Space>
										<Badge status="success" />
										<span style={{ fontSize: 13, color: COLORS.text.secondary, fontWeight: 500 }}>
											Hệ thống CrewLink v0.0.1
										</span>
									</Space>
									<Tag color="green">ONLINE</Tag>
								</Flex>
							</div>
						</Flex>
					</Card>
				</Col>
			</Row>
		</div>
	);
}
