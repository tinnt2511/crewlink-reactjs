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
			{/* Executive Welcome Hero Banner */}
			<div
				style={{
					background: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 50%, #2563eb 100%)',
					borderRadius: 16,
					padding: '32px 36px',
					color: '#ffffff',
					boxShadow: '0 10px 25px -5px rgba(29, 78, 216, 0.25)',
					position: 'relative',
					overflow: 'hidden',
				}}
			>
				{/* Background subtle circle decorative glows */}
				<div
					style={{
						position: 'absolute',
						right: -40,
						top: -40,
						width: 240,
						height: 240,
						borderRadius: '50%',
						background: 'rgba(255, 255, 255, 0.08)',
						pointerEvents: 'none',
					}}
				/>
				<Row justify="space-between" align="middle" gutter={[24, 24]}>
					<Col xs={24} md={16}>
						<Space direction="vertical" size={6}>
							<Tag
								color="blue"
								style={{
									background: 'rgba(255,255,255,0.15)',
									color: '#fff',
									border: 'none',
									borderRadius: 6,
									fontWeight: 600,
									fontSize: 12,
								}}
							>
								{dayjs().format('dddd, DD/MM/YYYY')}
							</Tag>
							<Typography.Title level={2} style={{ color: '#ffffff', margin: '4px 0 0', fontWeight: 800, letterSpacing: '-0.02em' }}>
								Xin chào, {user?.phone || 'Quản trị viên'}!
							</Typography.Title>
							<Typography.Paragraph style={{ color: 'rgba(255,255,255,0.85)', fontSize: 15, margin: 0, maxWidth: 640 }}>
								Chào mừng đến với trung tâm điều hành CrewLink. Giám sát cơ cấu tổ chức, hệ thống công trình và điều phối nhân lực tức thời.
							</Typography.Paragraph>
						</Space>
					</Col>
					<Col xs={24} md={8} style={{ textAlign: 'right' }}>
						<Space size={12} wrap>
							<Button
								ghost
								size="large"
								icon={<ApartmentOutlined />}
								onClick={() => navigate('/organizations/structure')}
								style={{ borderRadius: 8, fontWeight: 600 }}
							>
								Sơ đồ Tổ chức
							</Button>
							<Button
								type="primary"
								size="large"
								icon={<SwapOutlined />}
								onClick={() => navigate('/employees/reassign')}
								style={{
									background: '#ffffff',
									color: '#1d4ed8',
									borderColor: '#ffffff',
									borderRadius: 8,
									fontWeight: 700,
									boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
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
						style={{ borderRadius: 12 }}
					>
						<Flex justify="space-between" align="flex-start">
							<div>
								<Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
									Đơn vị / Phòng ban
								</Typography.Text>
								<div style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', margin: '8px 0 4px', letterSpacing: '-0.02em' }}>
									{loadingOrg ? '...' : orgUnits.length}
								</div>
								<Tag color="blue" style={{ borderRadius: 4, fontWeight: 500 }}>
									Sơ đồ cây đa cấp
								</Tag>
							</div>
							<div
								style={{
									width: 46,
									height: 46,
									borderRadius: 10,
									background: '#eff6ff',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									color: '#2563eb',
									fontSize: 22,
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
						style={{ borderRadius: 12 }}
					>
						<Flex justify="space-between" align="flex-start">
							<div>
								<Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
									Địa điểm & Công trình
								</Typography.Text>
								<div style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', margin: '8px 0 4px', letterSpacing: '-0.02em' }}>
									{loadingSites ? '...' : workSites.length}
								</div>
								<Tag color="green" style={{ borderRadius: 4, fontWeight: 500 }}>
									{activeSites} đang hoạt động
								</Tag>
							</div>
							<div
								style={{
									width: 46,
									height: 46,
									borderRadius: 10,
									background: '#ecfdf5',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									color: '#059669',
									fontSize: 22,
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
						style={{ borderRadius: 12 }}
					>
						<Flex justify="space-between" align="flex-start">
							<div>
								<Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
									Tổng số Nhân sự
								</Typography.Text>
								<div style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', margin: '8px 0 4px', letterSpacing: '-0.02em' }}>
									{loadingEmployees ? '...' : employees.length}
								</div>
								<Tag color="orange" style={{ borderRadius: 4, fontWeight: 500 }}>
									{activeEmployees} chính thức
								</Tag>
							</div>
							<div
								style={{
									width: 46,
									height: 46,
									borderRadius: 10,
									background: '#fff7ed',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									color: '#ea580c',
									fontSize: 22,
								}}
							>
								<TeamOutlined />
							</div>
						</Flex>
					</Card>
				</Col>

				{/* Rate of Active */}
				<Col xs={24} sm={12} lg={6}>
					<Card style={{ borderRadius: 12 }}>
						<Flex justify="space-between" align="flex-start">
							<div style={{ width: '100%' }}>
								<Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
									Tỷ lệ Đang làm việc
								</Typography.Text>
								<div style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', margin: '8px 0 4px', letterSpacing: '-0.02em' }}>
									{activeRatio}%
								</div>
								<Progress
									percent={activeRatio}
									showInfo={false}
									strokeColor="#059669"
									trailColor="#f1f5f9"
									size={{ height: 6 }}
								/>
							</div>
							<div
								style={{
									width: 46,
									height: 46,
									borderRadius: 10,
									background: '#f0fdfa',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									color: '#0d9488',
									fontSize: 22,
									marginLeft: 12,
								}}
							>
								<CheckCircleOutlined />
							</div>
						</Flex>
					</Card>
				</Col>
			</Row>

			{/* Main Grid: Core Functions & Account Overview */}
			<Row gutter={[20, 20]}>
				{/* Modules Grid */}
				<Col xs={24} lg={16}>
					<Card
						title={<span style={{ fontWeight: 700, fontSize: 16 }}>Phân hệ Quản trị Doanh nghiệp</span>}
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
										background: '#fafafa',
										border: '1px solid #f0f0f0',
										cursor: 'pointer',
									}}
								>
									<Flex align="center" gap={10} style={{ marginBottom: 10 }}>
										<div
											style={{
												width: 32,
												height: 32,
												borderRadius: 8,
												background: '#dbeafe',
												color: '#1e40af',
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												fontSize: 16,
											}}
										>
											<ApartmentOutlined />
										</div>
										<span style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
											Cơ cấu Tổ chức
										</span>
									</Flex>
									<Typography.Paragraph type="secondary" style={{ fontSize: 13, minHeight: 40, margin: '0 0 12px' }}>
										Quản lý sơ đồ cây phân cấp đơn vị, cây phòng ban theo mô hình Effective Dating và lịch sử biến động.
									</Typography.Paragraph>
									<div style={{ color: '#1d4ed8', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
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
										background: '#fafafa',
										border: '1px solid #f0f0f0',
										cursor: 'pointer',
									}}
								>
									<Flex align="center" gap={10} style={{ marginBottom: 10 }}>
										<div
											style={{
												width: 32,
												height: 32,
												borderRadius: 8,
												background: '#dcfce7',
												color: '#15803d',
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												fontSize: 16,
											}}
										>
											<ShopOutlined />
										</div>
										<span style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
											Địa điểm & Công trình
										</span>
									</Flex>
									<Typography.Paragraph type="secondary" style={{ fontSize: 13, minHeight: 40, margin: '0 0 12px' }}>
										Thiết lập tọa độ GPS, bán kính Geofence cho văn phòng, kho xưởng và công trình phục vụ điều hành.
									</Typography.Paragraph>
									<div style={{ color: '#1d4ed8', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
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
										background: '#fafafa',
										border: '1px solid #f0f0f0',
										cursor: 'pointer',
									}}
								>
									<Flex align="center" gap={10} style={{ marginBottom: 10 }}>
										<div
											style={{
												width: 32,
												height: 32,
												borderRadius: 8,
												background: '#ffedd5',
												color: '#c2410c',
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												fontSize: 16,
											}}
										>
											<IdcardOutlined />
										</div>
										<span style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
											Hồ sơ Nhân sự
										</span>
									</Flex>
									<Typography.Paragraph type="secondary" style={{ fontSize: 13, minHeight: 40, margin: '0 0 12px' }}>
										Tra cứu thông tin nhân viên, mã số, liên hệ, chức danh và hồ sơ cá nhân đồng bộ.
									</Typography.Paragraph>
									<div style={{ color: '#1d4ed8', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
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
										background: '#fafafa',
										border: '1px solid #f0f0f0',
										cursor: 'pointer',
									}}
								>
									<Flex align="center" gap={10} style={{ marginBottom: 10 }}>
										<div
											style={{
												width: 32,
												height: 32,
												borderRadius: 8,
												background: '#f3e8ff',
												color: '#7e22ce',
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												fontSize: 16,
											}}
										>
											<SwapOutlined />
										</div>
										<span style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
											Điều động Công tác
										</span>
									</Flex>
									<Typography.Paragraph type="secondary" style={{ fontSize: 13, minHeight: 40, margin: '0 0 12px' }}>
										Quy trình luân chuyển nhân sự giữa các phòng ban, công trình có kiểm soát thời gian hiệu lực.
									</Typography.Paragraph>
									<div style={{ color: '#1d4ed8', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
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
									background: '#f8fafc',
									border: '1px solid #e2e8f0',
								}}
							>
								<Flex align="center" gap={12}>
									<Avatar size={44} style={{ backgroundColor: '#1d4ed8', color: '#fff', fontWeight: 700 }}>
										{user?.phone ? user.phone.slice(-2) : <UserOutlined />}
									</Avatar>
									<div>
										<div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
											{user?.phone}
										</div>
										<div style={{ fontSize: 12, color: '#64748b' }}>
											ID: <code>{user?.id?.slice(0, 16)}...</code>
										</div>
									</div>
								</Flex>
							</div>

							<div>
								<Typography.Text strong style={{ fontSize: 13, color: '#475569', display: 'block', marginBottom: 8 }}>
									QUYỀN HẠN TRUY CẬP ({user?.permissions.length || 0})
								</Typography.Text>
								<Space size={[0, 6]} wrap>
									{user?.permissions.map((perm) => (
										<Tag color="blue" key={perm} style={{ borderRadius: 4, padding: '2px 8px', fontSize: 12 }}>
											{perm}
										</Tag>
									))}
								</Space>
							</div>

							<div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 16 }}>
								<Flex justify="space-between" align="center">
									<Space>
										<Badge status="success" />
										<span style={{ fontSize: 13, color: '#475569', fontWeight: 500 }}>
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
