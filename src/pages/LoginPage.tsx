import {
	CheckCircleOutlined,
	LockOutlined,
	PhoneOutlined,
} from '@ant-design/icons';

import { Alert, App, Button, Card, Flex, Form, Input, Space, Tag, Typography } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { getApiErrorMessage } from '../api/errors';
import { authApi } from '../api/authApi';
import { backendUrl } from '../config/backend';
import { useAuth } from '../auth/AuthContext';
import { COLORS } from '../theme/colors';

interface LoginFormValues {
	phone: string;
	password: string;
}

export function LoginPage() {
	const { login, verifyMfa, exchangeSso } = useAuth();
	const { message } = App.useApp();
	const navigate = useNavigate();
	const location = useLocation();
	const [submitting, setSubmitting] = useState(false);
	const [challenge, setChallenge] = useState<string>();
	const [loginError, setLoginError] = useState<string>();
	const ssoConfig = useQuery({ queryKey: ['sso-config'], queryFn: authApi.getSsoConfig, retry: false });

	const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/';

	async function handleSubmit(values: LoginFormValues) {
		setSubmitting(true);
		setLoginError(undefined);
		try {
			const result = await login(values.phone, values.password);
			if ('mfaRequired' in result) {
				setChallenge(result.challengeToken);
				message.info('Nhập mã xác thực từ ứng dụng của bạn');
				return;
			}
			message.success('Đăng nhập thành công!');
			navigate(from, { replace: true });
		} catch (error) {
			setLoginError(getApiErrorMessage(error, 'Số điện thoại hoặc mật khẩu chưa đúng. Kiểm tra lại, hoặc liên hệ HR để được cấp lại mật khẩu.'));
		} finally {
			setSubmitting(false);
		}
	}

	async function handleMfa(values: { code: string }) {
		if (!challenge) return;
		setSubmitting(true);
		try {
			await verifyMfa(challenge, values.code);
			message.success('Đăng nhập thành công!');
			navigate(from, { replace: true });
		} catch (error) {
			setLoginError(getApiErrorMessage(error, 'Mã chưa đúng hoặc đã hết hạn. Mở ứng dụng xác thực và nhập mã mới.'));
		} finally { setSubmitting(false); }
	}

	useEffect(() => {
		if (location.pathname !== '/login/sso') return;
		const code = new URLSearchParams(window.location.hash.slice(1)).get('code');
		window.history.replaceState(null, '', '/login/sso');
		if (!code) return;
		exchangeSso(code).then(result => {
			if ('mfaRequired' in result) setChallenge(result.challengeToken);
			else navigate('/', { replace: true });
		}).catch(error => message.error(getApiErrorMessage(error, 'Đăng nhập SSO không thành công')));
	}, [exchangeSso, location.pathname, message, navigate]);

	return (
		<Flex
			style={{
				minHeight: '100vh',
				background: COLORS.bg.darkSidebar,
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
						`radial-gradient(ellipse at 20% 30%, rgba(5, 150, 105, 0.18) 0%, rgba(24, 24, 27, 0.95) 70%), ${COLORS.bg.darkSidebar}`,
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
								borderRadius: COLORS.radius.md,
								background: COLORS.primary.gradient,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								color: '#fff',
								fontWeight: 800,
								fontSize: 22,
								boxShadow: COLORS.primary.shadow,
							}}
						>
							⚡
						</div>
						<div>
							<Typography.Title level={3} style={{ color: COLORS.onDark.main, margin: 0, fontWeight: 800, letterSpacing: '-0.02em' }}>
								CrewLink
							</Typography.Title>
							<Typography.Text style={{ color: COLORS.onDark.secondary, fontSize: 13, fontWeight: 500 }}>
								Quản trị nhân sự & chấm công
							</Typography.Text>
						</div>
					</Space>

					{/* Value Props */}
					<div style={{ maxWidth: 540 }}>
						<Tag color="success" style={{ marginBottom: 16, borderRadius: 6, padding: '4px 10px', fontWeight: 600, color: COLORS.emerald.dark, background: COLORS.emerald.soft, borderColor: COLORS.emerald.border }}>
							Nền tảng nhân sự
						</Tag>
						<Typography.Title
							level={1}
							style={{
								color: COLORS.text.inverse,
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
								color: COLORS.onDark.secondary,
								fontSize: 16,
								lineHeight: 1.6,
								marginBottom: 40,
							}}
						>
							Giải pháp tối ưu hóa cơ cấu tổ chức theo ngày hiệu lực, tích hợp Geofence địa điểm công trình và điều động nhân sự linh hoạt.
						</Typography.Paragraph>

						{/* Feature Pills */}
						<Space direction="vertical" size={16} style={{ width: '100%' }}>
							<Flex align="center" gap={12}>
								<CheckCircleOutlined style={{ color: COLORS.emerald.main, fontSize: 18 }} />
								<span style={{ color: COLORS.onDark.subtle, fontSize: 15, fontWeight: 500 }}>
									Cơ cấu tổ chức đa cấp lưu vết phiên bản lịch sử
								</span>
							</Flex>
							<Flex align="center" gap={12}>
								<CheckCircleOutlined style={{ color: COLORS.emerald.main, fontSize: 18 }} />
								<span style={{ color: COLORS.onDark.subtle, fontSize: 15, fontWeight: 500 }}>
									Tọa độ GPS & bán kính Geofence công trình chuẩn xác
								</span>
							</Flex>
							<Flex align="center" gap={12}>
								<CheckCircleOutlined style={{ color: COLORS.emerald.main, fontSize: 18 }} />
								<span style={{ color: COLORS.onDark.subtle, fontSize: 15, fontWeight: 500 }}>
									Phân quyền bảo mật RBAC & Audit log toàn diện
								</span>
							</Flex>
						</Space>
					</div>
				</div>

				{/* Bottom note */}
				<div style={{ color: COLORS.onDark.muted, fontSize: 13 }}>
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
					background: COLORS.bg.app,
				}}
			>
				<Card
					style={{
						width: '100%',
						maxWidth: 420,
						padding: '12px 8px',
						borderRadius: COLORS.radius.lg,
						boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.04), 0 8px 10px -6px rgba(0, 0, 0, 0.02)',
						border: `1px solid ${COLORS.border.default}`,
					}}
				>
					<div style={{ textAlign: 'center', marginBottom: 32 }}>
						<Typography.Title level={3} style={{ margin: '0 0 6px', fontWeight: 700 }}>
							Đăng nhập
						</Typography.Title>
						<Typography.Text type="secondary" style={{ fontSize: 14 }}>
							Nhập số điện thoại và mật khẩu được cấp để tiếp tục
						</Typography.Text>
					</div>

					{loginError && <Alert type="error" showIcon role="alert" title={loginError} style={{ marginBottom: 16 }} />}
					{challenge ? <Form<{ code: string }> layout="vertical" onFinish={handleMfa} disabled={submitting}>
						<Form.Item name="code" label="Mã xác thực 2 lớp" rules={[{ required: true }, { pattern: /^\d{6}$/, message: 'Nhập 6 chữ số' }]}>
							<Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} />
						</Form.Item>
						<Button type="primary" htmlType="submit" block loading={submitting}>Xác nhận và đăng nhập</Button>
						<Button type="link" onClick={() => setChallenge(undefined)}>Dùng tài khoản khác</Button>
					</Form> : <Form<LoginFormValues>
						layout="vertical"
						onFinish={handleSubmit}
						onValuesChange={() => setLoginError(undefined)}
						disabled={submitting}
						requiredMark={false}
					>
						<Form.Item
							label={<span style={{ fontWeight: 600, fontSize: 13 }}>Số điện thoại</span>}
							name="phone"
							rules={[
								{ required: true, message: 'Vui lòng nhập số điện thoại' },
								{ pattern: /^0\d{9,10}$/, message: 'Số điện thoại gồm 10–11 chữ số và bắt đầu bằng 0' },
							]}
						>
							<Input
								size="large"
								autoFocus
								autoComplete="username"
								prefix={<PhoneOutlined style={{ color: COLORS.text.muted, marginRight: 4 }} />}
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
								prefix={<LockOutlined style={{ color: COLORS.text.muted, marginRight: 4 }} />}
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
								Đăng nhập
							</Button>
						</Form.Item>
					</Form>}
					{ssoConfig.error && <Alert type="warning" showIcon title="Không thể tải cấu hình đăng nhập SSO" style={{ marginTop: 12 }} />}
					{ssoConfig.data?.enabled && <Button block style={{ marginTop: 12 }}
						onClick={() => window.location.assign(backendUrl(ssoConfig.data.authorizationUrl))}>Đăng nhập bằng SSO</Button>}

					{/* Tài khoản mẫu chỉ có ở bản dev; bản build production không được lộ mật khẩu seed. */}
					{import.meta.env.DEV && (
						<div
							style={{
								marginTop: 16,
								padding: '10px 14px',
								borderRadius: COLORS.radius.sm,
								background: COLORS.emerald.soft,
								border: `1px solid ${COLORS.emerald.border}`,
								fontSize: 12,
								color: COLORS.emerald.dark,
							}}
						>
							<strong>Tài khoản mẫu:</strong> <code>0900000001</code> / <code>Admin@123456</code>
						</div>
					)}
				</Card>
			</Flex>
		</Flex>
	);
}
