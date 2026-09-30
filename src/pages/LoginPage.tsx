import {
	CheckCircleOutlined,
	LockOutlined,
	PhoneOutlined,
} from '@ant-design/icons';

import { App, Button, Card, Flex, Form, Input, Space, Tag, Typography } from 'antd';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { getApiErrorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';

interface LoginFormValues {
	phone: string;
	password: string;
}

export function LoginPage() {
	const { login } = useAuth();
	const { message } = App.useApp();
	const navigate = useNavigate();
	const location = useLocation();
	const [submitting, setSubmitting] = useState(false);

	const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/';

	async function handleSubmit(values: LoginFormValues) {
		setSubmitting(true);
		try {
			await login(values.phone, values.password);
			message.success('Đăng nhập thành công!');
			navigate(from, { replace: true });
		} catch (error) {
			message.error(getApiErrorMessage(error, 'Số điện thoại hoặc mật khẩu không chính xác'));
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<Flex
			style={{
				minHeight: '100vh',
				background: '#0f172a',
				overflow: 'hidden',
			}}
		>
			{/* Left Branding Hero (Hidden on small mobile) */}
			<div
				style={{
					flex: '1 1 55%',
					display: 'flex',
					flexDirection: 'column',
					justifyContent: 'space-between',
					padding: '60px 80px',
					background:
						'radial-gradient(ellipse at 20% 30%, rgba(37, 99, 235, 0.25) 0%, rgba(15, 23, 42, 0.95) 70%), #0f172a',
					borderRight: '1px solid rgba(255, 255, 255, 0.08)',
					position: 'relative',
				}}
			>
				<div>
					{/* Logo */}
					<Space size={12} align="center" style={{ marginBottom: 48 }}>
						<div
							style={{
								width: 44,
								height: 44,
								borderRadius: 10,
								background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								color: '#fff',
								fontWeight: 800,
								fontSize: 22,
								boxShadow: '0 4px 16px rgba(37, 99, 235, 0.4)',
							}}
						>
							⚡
						</div>
						<div>
							<Typography.Title level={3} style={{ color: '#f8fafc', margin: 0, fontWeight: 800, letterSpacing: '-0.02em' }}>
								CrewLink
							</Typography.Title>
							<Typography.Text style={{ color: '#94a3b8', fontSize: 13, fontWeight: 500 }}>
								Enterprise Workforce OS
							</Typography.Text>
						</div>
					</Space>

					{/* Value Props */}
					<div style={{ maxWidth: 540 }}>
						<Tag color="blue" style={{ marginBottom: 16, borderRadius: 6, padding: '4px 10px', fontWeight: 600 }}>
							SaaS HRM Core Platform
						</Tag>
						<Typography.Title
							level={1}
							style={{
								color: '#ffffff',
								fontSize: 38,
								fontWeight: 800,
								lineHeight: 1.2,
								letterSpacing: '-0.03em',
								marginBottom: 20,
							}}
						>
							Nền tảng Quản trị & Điều phối Nhân sự Hiện đại
						</Typography.Title>
						<Typography.Paragraph
							style={{
								color: '#94a3b8',
								fontSize: 16,
								lineHeight: 1.6,
								marginBottom: 40,
							}}
						>
							Giải pháp tối ưu hóa cơ cấu tổ chức theo mô hình Effective Dating, tích hợp Geofence địa điểm công trình và điều động nhân sự linh hoạt.
						</Typography.Paragraph>

						{/* Feature Pills */}
						<Space direction="vertical" size={16} style={{ width: '100%' }}>
							<Flex align="center" gap={12}>
								<CheckCircleOutlined style={{ color: '#38bdf8', fontSize: 18 }} />
								<span style={{ color: '#e2e8f0', fontSize: 15, fontWeight: 500 }}>
									Cơ cấu tổ chức đa cấp lưu vết phiên bản lịch sử
								</span>
							</Flex>
							<Flex align="center" gap={12}>
								<CheckCircleOutlined style={{ color: '#38bdf8', fontSize: 18 }} />
								<span style={{ color: '#e2e8f0', fontSize: 15, fontWeight: 500 }}>
									Tọa độ GPS & bán kính Geofence công trình chuẩn xác
								</span>
							</Flex>
							<Flex align="center" gap={12}>
								<CheckCircleOutlined style={{ color: '#38bdf8', fontSize: 18 }} />
								<span style={{ color: '#e2e8f0', fontSize: 15, fontWeight: 500 }}>
									Phân quyền bảo mật RBAC & Audit log toàn diện
								</span>
							</Flex>
						</Space>
					</div>
				</div>

				{/* Bottom note */}
				<div style={{ color: '#64748b', fontSize: 13 }}>
					© 2026 CrewLink Technologies. All rights reserved.
				</div>
			</div>

			{/* Right Login Box Container */}
			<Flex
				align="center"
				justify="center"
				style={{
					flex: '1 1 45%',
					padding: 40,
					background: '#f8fafc',
				}}
			>
				<Card
					style={{
						width: '100%',
						maxWidth: 420,
						padding: '12px 8px',
						borderRadius: 16,
						boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.02)',
						border: '1px solid #e2e8f0',
					}}
				>
					<div style={{ textAlign: 'center', marginBottom: 32 }}>
						<Typography.Title level={3} style={{ margin: '0 0 6px', fontWeight: 700 }}>
							Đăng nhập Quản trị
						</Typography.Title>
						<Typography.Text type="secondary" style={{ fontSize: 14 }}>
							Nhập số điện thoại và mật khẩu được cấp để tiếp tục
						</Typography.Text>
					</div>

					<Form<LoginFormValues>
						layout="vertical"
						onFinish={handleSubmit}
						disabled={submitting}
						requiredMark={false}
					>
						<Form.Item
							label={<span style={{ fontWeight: 600, fontSize: 13 }}>Số điện thoại</span>}
							name="phone"
							rules={[{ required: true, message: 'Vui lòng nhập số điện thoại' }]}
						>
							<Input
								size="large"
								autoFocus
								autoComplete="username"
								prefix={<PhoneOutlined style={{ color: '#94a3b8', marginRight: 4 }} />}
								placeholder="0912345678"
							/>
						</Form.Item>

						<Form.Item
							label={<span style={{ fontWeight: 600, fontSize: 13 }}>Mật khẩu</span>}
							name="password"
							rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
						>
							<Input.Password
								size="large"
								autoComplete="current-password"
								prefix={<LockOutlined style={{ color: '#94a3b8', marginRight: 4 }} />}
								placeholder="••••••••"
							/>
						</Form.Item>

						<Form.Item style={{ marginTop: 24, marginBottom: 12 }}>
							<Button
								type="primary"
								htmlType="submit"
								size="large"
								block
								loading={submitting}
								style={{ height: 44, fontSize: 15, fontWeight: 600 }}
							>
								Đăng nhập hệ thống
							</Button>
						</Form.Item>
					</Form>

					{/* Helper Dev credentials */}
					<div
						style={{
							marginTop: 16,
							padding: '10px 14px',
							borderRadius: 8,
							background: '#eff6ff',
							border: '1px solid #dbeafe',
							fontSize: 12,
							color: '#1e40af',
						}}
					>
						<strong>Tài khoản mẫu:</strong> <code>0900000001</code> / <code>Admin@123456</code>
					</div>
				</Card>
			</Flex>
		</Flex>
	);
}
