import { Alert, App, Button, Card, Form, Input, Space, Steps, Typography } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { authApi } from '../api/authApi';
import { QRCodeSVG } from 'qrcode.react';
import { getApiErrorMessage } from '../api/errors';
import type { MfaSetupResponse } from '../types/api';
import { PageHeader } from '../layout/PageHeader';

const SETUP_WINDOW_MS = 10 * 60 * 1000;

/** Đếm ngược thời hạn 10 phút của khóa thiết lập; hết hạn thì quay lại bước nhập mật khẩu. */
function SetupCountdown({ startedAt, onExpired }: { startedAt: number; onExpired: () => void }) {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
	const left = Math.max(0, startedAt + SETUP_WINDOW_MS - now);
	useEffect(() => { if (startedAt && left === 0) onExpired(); }, [left, startedAt, onExpired]);
	const mm = Math.floor(left / 60000), ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
	return <Alert type={left < 60000 ? 'warning' : 'info'} showIcon style={{ marginBottom: 12 }} title={`Khóa thiết lập còn hiệu lực ${mm}:${ss}`} description="Thêm tài khoản vào ứng dụng xác thực bằng mã QR hoặc khóa bên dưới, rồi nhập mã 6 chữ số đầu tiên." />;
}

export function AccountSecurityPage() {
	const { message } = App.useApp();
	const client = useQueryClient();
	const status = useQuery({ queryKey: ['mfa-status'], queryFn: authApi.getMfaStatus });
	const [setup, setSetup] = useState<MfaSetupResponse>();
	const [setupAt, setSetupAt] = useState(0);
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
				setSetup(await authApi.setupMfa(values.password)); setSetupAt(Date.now());
			}, 'Đã tạo mã thiết lập')}>
				<Form.Item name="password" label="Xác nhận mật khẩu" rules={[{ required: true }]}><Input.Password autoComplete="current-password" /></Form.Item>
				<Button type="primary" htmlType="submit" loading={busy}>Bắt đầu thiết lập</Button>
			</Form> : <>
				<Steps size="small" current={1} style={{ marginBottom: 16 }} items={[{ title: 'Xác nhận mật khẩu' }, { title: 'Quét mã hoặc nhập khóa' }, { title: 'Nhập mã 6 chữ số' }]} />
				<SetupCountdown startedAt={setupAt} onExpired={() => setSetup(undefined)} />
				<Space align="start" size={16} wrap><QRCodeSVG value={setup.otpauthUri} size={168} marginSize={2} aria-label="Mã QR thiết lập xác thực hai lớp" /><Space orientation="vertical"><Typography.Text type="secondary">Không quét được? Nhập khóa này vào ứng dụng:</Typography.Text><Typography.Text code copyable>{setup.secret}</Typography.Text></Space></Space>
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
