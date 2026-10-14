import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Flex, List, Switch, Tag, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../api/operationsApi';
import { getApiErrorMessage } from '../api/errors';
import { OperationCard, OperationHeader } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { COLORS } from '../theme/colors';

const CHANNELS = [{ key: 'email', code: 'EMAIL', label: 'Email' }, { key: 'zns', code: 'ZNS', label: 'Zalo ZNS' }, { key: 'push', code: 'PUSH', label: 'Thông báo đẩy trên điện thoại' }] as const;

export function NotificationsPage() {
	const { message } = App.useApp(); const client = useQueryClient(); const navigate = useNavigate();
	const [unreadOnly, setUnreadOnly] = useState(false);
	const list = useQuery({ queryKey: ['notifications', 'page', unreadOnly], queryFn: () => notificationApi.list(unreadOnly, 100) });
	const prefs = useQuery({ queryKey: ['notification-preferences'], queryFn: notificationApi.preferences });
	const refresh = () => { client.invalidateQueries({ queryKey: ['notifications'] }); client.invalidateQueries({ queryKey: ['notifications-count'] }); };
	const read = useMutation({ mutationFn: notificationApi.read, onSuccess: refresh });
	const readAll = useMutation({ mutationFn: notificationApi.readAll, onSuccess: () => { refresh(); message.success('Đã đánh dấu tất cả là đã đọc'); } });
	const update = useMutation({ mutationFn: notificationApi.updatePreferences, onSuccess: () => client.invalidateQueries({ queryKey: ['notification-preferences'] }), onError: e => message.error(getApiErrorMessage(e)) });
	return <Flex vertical gap={16}>
		<OperationHeader eyebrow="CỦA TÔI" title="Thông báo" description="Việc cần xử lý và kết quả duyệt gửi cho bạn. Thông báo trong ứng dụng luôn được lưu; email, Zalo và thông báo đẩy chỉ gửi khi kênh đã được công ty cấu hình." />
		<OperationCard title="Kênh nhận ngoài ứng dụng">
			<QueryError error={prefs.error} retry={() => prefs.refetch()} />
			{prefs.data && <Flex vertical gap={10}>
				{CHANNELS.map(c => {
					const available = prefs.data!.channelAvailable[c.code];
					return <Flex key={c.key} align="center" gap={12}>
						<Switch checked={prefs.data![c.key]} disabled={update.isPending}
							onChange={checked => update.mutate({ email: prefs.data!.email, zns: prefs.data!.zns, push: prefs.data!.push, [c.key]: checked })} />
						<span>{c.label}</span>
						{!available && <Tag>Công ty chưa cấu hình</Tag>}
					</Flex>;
				})}
				<Alert type="info" showIcon title="Email lấy từ hồ sơ nhân viên, Zalo gửi theo số điện thoại tài khoản. Nội dung gửi ra ngoài không có số tiền lương." />
			</Flex>}
		</OperationCard>
		<OperationCard title="Hộp thư">
			<Flex gap={8} style={{ marginBottom: 12 }}>
				<Button type={unreadOnly ? 'primary' : 'default'} onClick={() => setUnreadOnly(!unreadOnly)}>Chỉ chưa đọc</Button>
				<Button onClick={() => readAll.mutate()} loading={readAll.isPending}>Đánh dấu tất cả đã đọc</Button>
			</Flex>
			<QueryError error={list.error} retry={() => list.refetch()} />
			<List loading={list.isLoading} dataSource={list.data ?? []} locale={{ emptyText: 'Chưa có thông báo' }} renderItem={n => <List.Item
				style={{ background: n.read ? undefined : COLORS.primary.light, paddingInline: 12, borderRadius: 8, cursor: n.link ? 'pointer' : 'default' }}
				onClick={() => { if (!n.read) read.mutate(n.id); if (n.link) navigate(n.link); }}>
				<List.Item.Meta title={<span style={{ fontWeight: n.read ? 500 : 700 }}>{n.title}</span>} description={<><div>{n.body}</div><Typography.Text type="secondary" style={{ fontSize: 12 }}>{new Date(n.createdAt).toLocaleString('vi-VN')}</Typography.Text></>} />
			</List.Item>} />
		</OperationCard>
	</Flex>;
}
