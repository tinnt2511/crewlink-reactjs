import { BellOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Empty, Flex, List, Popover, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../api/operationsApi';
import { useAuth } from '../auth/AuthContext';
import { COLORS } from '../theme/colors';
import type { AppNotification } from '../types/api';

/** Chuông thông báo trên thanh header: đếm chưa đọc (làm mới 60s), mở danh sách gần nhất, bấm để đọc và đi tới màn hình liên quan. */
export function NotificationBell() {
	const { hasPermission } = useAuth(); const navigate = useNavigate(); const client = useQueryClient();
	const [open, setOpen] = useState(false);
	const allowed = hasPermission('NOTIFICATION_READ');
	const count = useQuery({ queryKey: ['notifications-count'], queryFn: notificationApi.unreadCount, enabled: allowed, refetchInterval: 60_000 });
	const list = useQuery({ queryKey: ['notifications', 'recent'], queryFn: () => notificationApi.list(false, 8), enabled: allowed && open });
	const refresh = () => { client.invalidateQueries({ queryKey: ['notifications-count'] }); client.invalidateQueries({ queryKey: ['notifications'] }); };
	const read = useMutation({ mutationFn: (n: AppNotification) => notificationApi.read(n.id), onSuccess: refresh });
	const readAll = useMutation({ mutationFn: notificationApi.readAll, onSuccess: refresh });
	if (!allowed) return null;
	function select(n: AppNotification) {
		if (!n.read) read.mutate(n);
		setOpen(false);
		if (n.link) navigate(n.link);
	}
	const content = <div style={{ width: 340 }}>
		<Flex justify="space-between" align="center" style={{ marginBottom: 8 }}>
			<Typography.Text strong>Thông báo</Typography.Text>
			<Button type="link" size="small" disabled={!count.data} onClick={() => readAll.mutate()}>Đánh dấu đã đọc</Button>
		</Flex>
		{list.data?.length ? <List size="small" dataSource={list.data} renderItem={n => <List.Item onClick={() => select(n)} style={{ cursor: 'pointer', background: n.read ? undefined : COLORS.primary.light, borderRadius: 8, paddingInline: 8 }}>
			<List.Item.Meta title={<span style={{ fontWeight: n.read ? 500 : 700 }}>{n.title}</span>} description={<><div>{n.body}</div><Typography.Text type="secondary" style={{ fontSize: 11 }}>{new Date(n.createdAt).toLocaleString('vi-VN')}</Typography.Text></>} />
		</List.Item>} /> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có thông báo" />}
		<Button type="link" block onClick={() => { setOpen(false); navigate('/notifications'); }}>Xem tất cả và cấu hình kênh nhận</Button>
	</div>;
	return <Popover content={content} trigger="click" placement="bottomRight" open={open} onOpenChange={setOpen}>
		<Badge count={count.data ?? 0} size="small" overflowCount={99}><Button type="text" shape="circle" aria-label="Thông báo" icon={<BellOutlined style={{ fontSize: 18 }} />} /></Badge>
	</Popover>;
}
