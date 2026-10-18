import { App, Button, Card, Form, Input, Space, Typography } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { authApi } from '../api/authApi';
import { getApiErrorMessage } from '../api/errors';
import type { MfaSetupResponse } from '../types/api';
import { PageHeader } from '../layout/PageHeader';

export function AccountSecurityPage() {
	const { message } = App.useApp();
	const client = useQueryClient();
	const status = useQuery({ queryKey: ['mfa-status'], queryFn: authApi.getMfaStatus });
	const [setup, setSetup] = useState<MfaSetupResponse>();
	const [busy, setBusy] = useState(false);

	async function run(action: () => Promise<unknown>, success: string) {
		setBusy(true);
		try {
			await action();
			message.success(success);
			await client.invalidateQueries({ queryKey: ['mfa-status'] });
		} catch (error) {
			message.error(getApiErrorMessage(error, 'Không thể cập nhật xác thực hai lớp'));
		} finally { setBusy(false); }
	}

	return <><PageHeader title="Bảo mật tài khoản" description="Bật xác thực hai lớp để bảo vệ tài khoản đăng nhập." /><Card style={{ maxWidth: 680 }}>
		<Typography.Paragraph>Trạng thái xác thực hai lớp: <strong>{status.data?.enabled ? 'Đã bật' : 'Chưa bật'}</strong></Typography.Paragraph>
		{status.data?.enabled ? <Form layout="vertical" onFinish={(values: { password: string; code: string }) =>
			run(async () => { await authApi.disableMfa(values.password, values.code); setSetup(undefined); }, 'Đã tắt xác thực hai lớp')}>
			<Form.Item name="password" label="Mật khẩu" rules={[{ required: true }]}><Input.Password autoComplete="current-password" /></Form.Item>
			<Form.Item name="code" label="Mã 6 chữ số trong ứng dụng" rules={[{ required: true, pattern: /^\d{6}$/ }]}><Input inputMode="numeric" maxLength={6} /></Form.Item>
			<Button danger htmlType="submit" loading={busy}>Tắt xác thực hai lớp</Button>
		</Form> : <Space direction="vertical" style={{ width: '100%' }}>
			{!setup ? <Form layout="vertical" onFinish={(values: { password: string }) => run(async () => {
				setSetup(await authApi.setupMfa(values.password));
			}, 'Đã tạo mã thiết lập')}>
				<Form.Item name="password" label="Xác nhận mật khẩu" rules={[{ required: true }]}><Input.Password autoComplete="current-password" /></Form.Item>
				<Button type="primary" htmlType="submit" loading={busy}>Bắt đầu thiết lập</Button>
			</Form> : <>
				<Typography.Paragraph>Thêm tài khoản vào ứng dụng xác thực bằng khóa bên dưới. Khóa thiết lập chỉ có hiệu lực trong 10 phút.</Typography.Paragraph>
				<Typography.Text code copyable>{setup.secret}</Typography.Text>
				<Typography.Text type="secondary" copyable={{ text: setup.otpauthUri }}>Sao chép liên kết otpauth</Typography.Text>
				<Form layout="vertical" onFinish={(values: { code: string }) => run(async () => {
					await authApi.confirmMfa(values.code); setSetup(undefined);
				}, 'Đã bật xác thực hai lớp')}>
					<Form.Item name="code" label="Mã 6 chữ số đầu tiên" rules={[{ required: true, pattern: /^\d{6}$/ }]}><Input inputMode="numeric" maxLength={6} /></Form.Item>
					<Button type="primary" htmlType="submit" loading={busy}>Xác nhận</Button>
				</Form>
			</>}
		</Space>}
	</Card></>;
}
