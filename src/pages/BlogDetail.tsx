import { CheckOutlined, ClockCircleOutlined, CopyOutlined, CloseOutlined, DeleteOutlined, EditOutlined, EyeOutlined, InboxOutlined, RocketOutlined, RollbackOutlined, SendOutlined } from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Divider, Drawer, Empty, Flex, Form, Input, Modal, Spin, Tabs, Tag, Timeline, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';

import { getApiErrorMessage } from '../api/errors';
import { blogApi, blogSharePath, type BlogStatus, type BlogView } from '../api/postApi';
import { useAuth } from '../auth/AuthContext';
import { BlogCover, BlogHtml } from '../components/content/ContentMedia';
import { AuthorAvatar, BlogVisibilityTag, CommentSection, ReactionBar } from '../components/content/ContentWidgets';
import { blogStatusLabel } from '../constants/labels';
import { PERMISSIONS } from '../constants/permissions';
import { BLOG_TENANT_ID } from '../config/features';
import { useResponsiveDrawerSize } from '../hooks/useResponsiveDrawerSize';
import { COLORS } from '../theme/colors';

export const BLOG_STATUS_COLOR: Record<BlogStatus, string> = {
	DRAFT: 'default', PENDING_REVIEW: 'gold', PUBLISHED: 'green', REJECTED: 'red', ARCHIVED: 'blue',
};
const fmt = (d?: string | null) => (d ? dayjs(d).format('DD/MM/YYYY HH:mm') : '');

/** Làm mới mọi danh sách blog sau khi một bài đổi trạng thái. */
export function useRefreshBlogs() {
	const client = useQueryClient();
	return () => Promise.all(['blogs-list', 'blogs-mine', 'blogs-queue', 'blog', 'blog-history'].map(key => client.invalidateQueries({ queryKey: [key] })));
}

/**
 * Xem một blog và các thao tác theo trạng thái (ADR-004): tác giả gửi/rút duyệt, tự xuất bản (BLOG_PUBLISH),
 * người duyệt duyệt/từ chối (không tự duyệt bài mình), lưu trữ, xoá. Bình luận/cảm xúc chỉ khi đã xuất bản.
 */
export function BlogDetailDrawer({ tenantId, blogId, onClose, onEdit }: { tenantId: string; blogId?: string; onClose: () => void; onEdit: (blog: BlogView) => void }) {
	const { hasPermission, user } = useAuth();
	const { message, modal } = App.useApp();
	const size = useResponsiveDrawerSize('standard');
	const refresh = useRefreshBlogs();
	const [busy, setBusy] = useState(false);
	const [deciding, setDeciding] = useState<'approve' | 'reject'>();
	const [decisionForm] = Form.useForm<{ text?: string }>();
	// Mỗi lần mở bài của người khác tăng lượt xem, nên không tự tải lại khi cửa sổ lấy lại focus.
	const blog = useQuery({ queryKey: ['blog', blogId], queryFn: () => blogApi.get(tenantId, blogId!), enabled: !!blogId, refetchOnWindowFocus: false, staleTime: 60_000, retry: false });
	const b = blog.data;
	const own = !!b && b.author.id === user?.id;
	const reviewer = hasPermission(PERMISSIONS.BLOG_REVIEW);
	const manager = hasPermission(PERMISSIONS.BLOG_MANAGE);
	const canSeeHistory = own || reviewer || manager;
	const history = useQuery({
		queryKey: ['blog-history', blogId],
		queryFn: async () => ({ revisions: await blogApi.revisions(tenantId, blogId!), reviews: await blogApi.reviews(tenantId, blogId!) }),
		enabled: !!blogId && !!b && canSeeHistory, retry: false,
	});

	async function run(task: () => Promise<unknown>, ok: string, done?: () => void) {
		setBusy(true);
		try { await task(); message.success(ok); done?.(); await refresh(); }
		catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}

	/** Hộp xác nhận rồi gọi API; dùng modal thay cho Popconfirm để không bị che/cắt trong ngăn kéo. */
	const confirm = (title: string, content: string | undefined, okText: string, task: () => Promise<unknown>, ok: string, opts?: { danger?: boolean; done?: () => void }) =>
		modal.confirm({ title, content, okText, cancelText: 'Hủy', okButtonProps: { danger: opts?.danger }, onOk: () => run(task, ok, opts?.done) });

	const editable = own && hasPermission(PERMISSIONS.BLOG_UPDATE_OWN) && (b?.status === 'DRAFT' || b?.status === 'REJECTED');
	// Link chia sẻ là trang `/blog/{slug}` của FE, chỉ có cho bài Công khai đã xuất bản. Trang đó đọc blog của công ty
	// cấu hình trong VITE_BLOG_TENANT_ID, nên bài của công ty khác không chia sẻ được bằng link này.
	const shareUrl = b?.status === 'PUBLISHED' && b.visibility === 'PUBLIC' ? `${window.location.origin}${blogSharePath(b.slug)}` : undefined;
	const shareBlocked = !BLOG_TENANT_ID ? 'Chưa cấu hình VITE_BLOG_TENANT_ID cho trang /blog' : BLOG_TENANT_ID !== tenantId ? 'Trang /blog chỉ hiển thị blog của công ty đã cấu hình' : undefined;
	async function copyShareUrl() {
		try { await navigator.clipboard.writeText(shareUrl!); message.success('Đã sao chép link'); }
		catch { message.info(shareUrl); }
	}
	const actions = !b ? [] : [
		shareUrl && <Flex key="share" align="center" gap={6}>
			<Tooltip title={shareBlocked}><Button icon={<CopyOutlined />} disabled={!!shareBlocked} onClick={copyShareUrl}>Sao chép link</Button></Tooltip>
			<Typography.Text type="secondary" style={{ fontSize: 12 }}>Ai có link cũng xem được</Typography.Text>
		</Flex>,
		editable && <Button key="edit" icon={<EditOutlined />} onClick={() => onEdit(b)}>Sửa bài</Button>,
		own && hasPermission(PERMISSIONS.BLOG_PUBLISH) && b.status === 'PUBLISHED' && <Button key="edit-published" icon={<EditOutlined />} onClick={() => onEdit(b)}>Sửa bài đã xuất bản</Button>,
		editable && <Button key="submit" type="primary" icon={<SendOutlined />} loading={busy}
			onClick={() => confirm(b.status === 'REJECTED' ? 'Gửi duyệt lại bài này?' : 'Gửi bài cho người duyệt?', 'Trong lúc chờ duyệt bạn không sửa được bài, có thể rút lại.', 'Gửi duyệt',
				() => blogApi.submit(tenantId, b.id), 'Đã gửi duyệt')}>{b.status === 'REJECTED' ? 'Gửi duyệt lại' : 'Gửi duyệt'}</Button>,
		own && hasPermission(PERMISSIONS.BLOG_UPDATE_OWN) && b.status === 'PENDING_REVIEW' && <Button key="withdraw" icon={<RollbackOutlined />} loading={busy}
			onClick={() => confirm('Rút bài khỏi hàng chờ duyệt?', 'Bài trở về bản nháp để sửa tiếp.', 'Rút lại', () => blogApi.withdraw(tenantId, b.id), 'Đã rút bài về bản nháp')}>Rút lại</Button>,
		own && hasPermission(PERMISSIONS.BLOG_PUBLISH) && ['DRAFT', 'REJECTED', 'PENDING_REVIEW'].includes(b.status) && <Button key="publish" type="primary" icon={<RocketOutlined />} loading={busy}
			onClick={() => confirm('Xuất bản ngay, bỏ qua bước duyệt?', b.visibility === 'PUBLIC' ? 'Bài hiển thị ngay trong công ty và với người ngoài qua liên kết công khai.' : 'Bài hiển thị ngay với mọi nhân viên trong công ty.', 'Xuất bản', () => blogApi.publish(tenantId, b.id), 'Đã xuất bản')}>Xuất bản ngay</Button>,
		reviewer && !own && b.status === 'PENDING_REVIEW' && <Button key="approve" type="primary" icon={<CheckOutlined />} onClick={() => { decisionForm.resetFields(); setDeciding('approve'); }}>Duyệt & xuất bản</Button>,
		reviewer && !own && b.status === 'PENDING_REVIEW' && <Button key="reject" danger icon={<CloseOutlined />} onClick={() => { decisionForm.resetFields(); setDeciding('reject'); }}>Từ chối</Button>,
		((own && hasPermission(PERMISSIONS.BLOG_UPDATE_OWN)) || manager) && b.status === 'PUBLISHED' && <Button key="archive" icon={<InboxOutlined />} loading={busy}
			onClick={() => confirm('Lưu trữ bài này?', 'Bài rời danh sách, vẫn mở được nhưng không nhận tương tác mới và không mở lại được.', 'Lưu trữ', () => blogApi.archive(tenantId, b.id), 'Đã lưu trữ')}>Lưu trữ</Button>,
		((own && hasPermission(PERMISSIONS.BLOG_DELETE_OWN)) || manager) && <Button key="delete" danger icon={<DeleteOutlined />} loading={busy}
			onClick={() => confirm('Xóa blog này?', 'Bài bị xóa khỏi mọi danh sách.', 'Xóa', () => blogApi.remove(tenantId, b.id), 'Đã xóa blog', { danger: true, done: onClose })}>Xóa</Button>,
	].filter(Boolean);

	const canInteract = hasPermission(PERMISSIONS.CONTENT_INTERACT);
	const lockedReason = b?.status === 'PUBLISHED' ? undefined : b?.status === 'ARCHIVED' ? 'Bài đã lưu trữ nên không nhận bình luận và cảm xúc mới.' : 'Bình luận và cảm xúc mở khi bài được xuất bản.';

	const content = b && <>
		{b.coverMediaId && <div style={{ marginBottom: 16 }}><BlogCover tenantId={tenantId} blogId={b.id} mediaId={b.coverMediaId} height={240} /></div>}
		<Flex gap={6} wrap style={{ marginBottom: 8 }}>
			<Tag color={BLOG_STATUS_COLOR[b.status]}>{blogStatusLabel(b.status)}</Tag>
			{b.category && <Tag>{b.category.name}</Tag>}
			<BlogVisibilityTag visibility={b.visibility} />
		</Flex>
		<Typography.Title level={2} style={{ marginTop: 0 }}>{b.title}</Typography.Title>
		<Flex gap={12} align="center" wrap style={{ marginBottom: 16 }}>
			<AuthorAvatar author={b.author} size={36} />
			<div>
				<Typography.Text strong>{b.author.fullName}</Typography.Text>
				<Flex gap={12} wrap style={{ fontSize: 12, color: COLORS.text.muted }}>
					<span>{b.publishedAt ? `Xuất bản ${fmt(b.publishedAt)}` : `Tạo ${fmt(b.createdAt)}`}</span>
					<span><ClockCircleOutlined /> {b.readingTimeMin} phút đọc</span>
					{b.status !== 'DRAFT' && <span><EyeOutlined /> {b.viewCount} lượt xem</span>}
				</Flex>
			</div>
		</Flex>
		{b.status === 'REJECTED' && b.lastReview?.decision === 'REJECTED' && <Alert type="error" showIcon style={{ marginBottom: 16 }} title={`Bị từ chối bởi ${b.lastReview.reviewer.fullName}`} description={`Lý do: ${b.lastReview.comment ?? ''}. Sửa bài rồi gửi duyệt lại.`} />}
		{b.status === 'PENDING_REVIEW' && <Alert type="info" showIcon style={{ marginBottom: 16 }} title={`Đang chờ duyệt từ ${fmt(b.submittedAt)}`} description={own ? 'Bài đang khóa sửa; rút lại nếu cần chỉnh.' : undefined} />}
		{b.summary && <Typography.Paragraph style={{ fontSize: 16, color: COLORS.text.secondary, fontStyle: 'italic' }}>{b.summary}</Typography.Paragraph>}
		<BlogHtml tenantId={tenantId} blogId={b.id} html={b.bodyHtml} />
		{b.tags.length > 0 && <Flex gap={4} wrap style={{ marginTop: 16 }}>{b.tags.map(t => <Tag key={t.id} color="green">#{t.name}</Tag>)}</Flex>}
		<Divider />
		<ReactionBar target="BLOG" tenantId={tenantId} id={b.id} reactions={b.reactions} canInteract={canInteract} disabledReason={lockedReason} />
		<Typography.Title level={5} style={{ marginTop: 16 }}>Bình luận ({b.commentCount})</Typography.Title>
		{b.status === 'PUBLISHED' || b.commentCount > 0
			? <CommentSection target="BLOG" tenantId={tenantId} id={b.id} canInteract={canInteract} canModerate={manager} disabledReason={lockedReason} />
			: <Typography.Text type="secondary">{lockedReason}</Typography.Text>}
	</>;

	const historyTab = <Spin spinning={history.isLoading}>
		<Typography.Title level={5}>Lịch sử duyệt</Typography.Title>
		{history.data?.reviews.length ? <Timeline items={history.data.reviews.map(r => ({
			color: r.decision === 'APPROVED' ? 'green' : 'red',
			content: <div><b>{r.decision === 'APPROVED' ? 'Duyệt' : 'Từ chối'}</b> · {r.reviewer.fullName} · {fmt(r.createdAt)}
				{r.revisionId && <Typography.Text type="secondary"> · phiên bản {history.data!.revisions.find(v => v.id === r.revisionId)?.versionNo ?? '?'}</Typography.Text>}
				{r.comment && <div style={{ color: COLORS.text.secondary }}>{r.comment}</div>}</div>,
		}))} /> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có lượt duyệt" />}
		<Typography.Title level={5}>Phiên bản đã lưu</Typography.Title>
		{history.data?.revisions.length ? <Timeline items={history.data.revisions.map(v => ({
			content: <div><b>Phiên bản {v.versionNo}</b> · {v.createdBy.fullName} · {fmt(v.createdAt)}<div style={{ color: COLORS.text.secondary }}>{v.title}</div></div>,
		}))} /> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có phiên bản (lưu khi gửi duyệt hoặc xuất bản)" />}
	</Spin>;

	// Thanh thao tác nằm trong nội dung (xuống dòng được) thay vì ô `extra` của tiêu đề: tiêu đề dài sẽ đẩy các nút cuối ra ngoài khung.
	const actionBar = actions.length > 0 && <Flex gap={8} wrap style={{ padding: 12, marginBottom: 16, background: COLORS.bg.tint, border: `1px solid ${COLORS.border.default}`, borderRadius: COLORS.radius.md }}>{actions}</Flex>;

	return <Drawer open={!!blogId} onClose={onClose} size={size} title="Chi tiết blog" destroyOnHidden>
		{blog.isLoading ? <Flex justify="center" style={{ padding: 48 }}><Spin /></Flex>
			: blog.error ? <Alert type="error" showIcon title={getApiErrorMessage(blog.error)} />
				: <>{actionBar}{canSeeHistory ? <Tabs items={[{ key: 'content', label: 'Nội dung', children: content }, { key: 'history', label: 'Lịch sử', children: historyTab }]} /> : content}</>}
		<Modal open={!!deciding} title={deciding === 'approve' ? 'Duyệt và xuất bản bài' : 'Từ chối bài'} onCancel={() => setDeciding(undefined)} onOk={() => decisionForm.submit()}
			okText={deciding === 'approve' ? 'Duyệt' : 'Từ chối'} okButtonProps={{ danger: deciding === 'reject' }} cancelText="Hủy" confirmLoading={busy} destroyOnHidden>
			<Form form={decisionForm} layout="vertical" onFinish={v => b && run(
				() => deciding === 'approve' ? blogApi.approve(tenantId, b.id, v.text?.trim() || undefined) : blogApi.reject(tenantId, b.id, v.text!.trim()),
				deciding === 'approve' ? 'Đã duyệt, bài được xuất bản' : 'Đã từ chối, tác giả sẽ thấy lý do', () => setDeciding(undefined))}>
				<Form.Item name="text" label={deciding === 'approve' ? 'Nhận xét (tùy chọn)' : 'Lý do từ chối'}
					rules={deciding === 'reject' ? [{ required: true, whitespace: true, message: 'Nhập lý do để tác giả sửa bài' }] : []}>
					<Input.TextArea rows={3} maxLength={2000} showCount />
				</Form.Item>
			</Form>
		</Modal>
	</Drawer>;
}
