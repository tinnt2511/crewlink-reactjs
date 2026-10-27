import { CommentOutlined, EditOutlined, EyeInvisibleOutlined, EyeOutlined, MoreOutlined, PaperClipOutlined, PushpinFilled, PushpinOutlined, DeleteOutlined } from '@ant-design/icons';
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Dropdown, Empty, Flex, Form, Input, Mentions, Modal, Segmented, Select, Space, Spin, Tag, Tooltip, Typography, Upload } from 'antd';
import type { MenuProps, UploadFile } from 'antd';
import { useState } from 'react';

import { chatApi } from '../api/chatApi';
import { getApiErrorMessage } from '../api/errors';
import { POST_MAX_CONTENT, POST_MAX_MEDIA, postApi, type PostRequest, type PostView } from '../api/postApi';
import { useAuth } from '../auth/AuthContext';
import { PostMediaList } from '../components/content/ContentMedia';
import { AuthorAvatar, CommentSection, ReactionBar, TagFilterSelect, TagSelect, VisibilityFields, VisibilityTag, useOrgUnitOptions } from '../components/content/ContentWidgets';
import { formatContentTime, mediaProblem, mentionsToNames, namesToMentions, splitMentions } from '../components/content/contentFormat';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { PERMISSIONS } from '../constants/permissions';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { COLORS } from '../theme/colors';

const PAGE_SIZE = 20;

interface ComposerValues { content: string; visibility: PostRequest['visibility']; groupId?: string; tags?: string[] }

/**
 * Gợi ý nhắc tên từ danh bạ đồng nghiệp (`GET /chat/contacts`): mọi nhân viên gọi được (không cần quyền xem hồ sơ
 * nhân viên), trả sẵn userId mà mention `@[userId]` cần, tìm không phân biệt dấu. Ô soạn hiện `@Họ Tên`; người đã
 * chọn từ gợi ý được ghi lại để khi gửi đổi tên sang `@[userId]`.
 */
function useMentionDirectory() {
	const [q, setQ] = useState('');
	const [picked, setPicked] = useState<Record<string, string>>({});
	const contacts = useQuery({ queryKey: ['mention-contacts', q], queryFn: () => chatApi.listContacts(q.trim(), 0, 10), staleTime: 30_000, placeholderData: keepPreviousData });
	const items = contacts.data?.items ?? [];
	const options = [...new Map(items.map(c => [c.fullName, c])).values()].map(c => ({
		value: c.fullName,
		label: <Flex align="center" gap={8}><AuthorAvatar author={c} size={24} /><span>{c.fullName}</span>
			{c.orgUnitName && <Typography.Text type="secondary" style={{ fontSize: 12 }}>· {c.orgUnitName}</Typography.Text>}</Flex>,
	}));
	return {
		options, loading: contacts.isFetching,
		notFound: contacts.error ? `Không tải được danh bạ: ${getApiErrorMessage(contacts.error)}` : 'Không tìm thấy đồng nghiệp',
		onSearch: (text: string) => setQ(text),
		onSelect: (name: string) => { const c = items.find(x => x.fullName === name); if (c) setPicked(p => ({ ...p, [c.fullName]: c.id })); },
		toApi: (text: string) => namesToMentions(text, picked),
		/** Nội dung để sửa: `@[userId]` → `@Họ Tên`, đồng thời ghi nhớ người đã nhắc để lưu lại đúng. */
		fromApi: (post: PostView) => {
			setPicked(p => ({ ...p, ...Object.fromEntries(post.mentions.map(m => [m.fullName, m.id])) }));
			return mentionsToNames(post.content, post.mentions);
		},
	};
}

type MentionDirectory = ReturnType<typeof useMentionDirectory>;

function PostComposerFields({ tenantId, directory }: { tenantId?: string; directory: MentionDirectory }) {
	return <>
		<Form.Item name="content" rules={[{ required: true, whitespace: true, message: 'Nhập nội dung bài viết' }]} style={{ marginBottom: 12 }}
			extra="Gõ @ rồi tên đồng nghiệp để nhắc đến (tối đa 20 người).">
			<Mentions maxLength={POST_MAX_CONTENT} autoSize={{ minRows: 3, maxRows: 12 }} placeholder="Bạn muốn chia sẻ điều gì với đồng nghiệp? Gõ @ để nhắc tên"
				options={directory.options} loading={directory.loading} filterOption={false}
				onSearch={text => directory.onSearch(text)} onSelect={option => directory.onSelect(String(option.value))}
				notFoundContent={directory.loading ? 'Đang tìm…' : directory.notFound} />
		</Form.Item>
		<Form.Item name="tags" label="Tag" style={{ marginBottom: 12 }}><TagSelect tenantId={tenantId} /></Form.Item>
		<VisibilityFields tenantId={tenantId} />
	</>;
}

const toRequest = (v: ComposerValues, content: string): PostRequest => ({
	content, visibility: v.visibility, groupId: v.visibility === 'GROUP' ? v.groupId : undefined, tags: v.tags?.length ? v.tags : undefined,
});

export function PostsPage() {
	const { hasPermission, user } = useAuth();
	const { message } = App.useApp();
	const client = useQueryClient();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [tag, setTag] = useState<string>();
	const [scope, setScope] = useState<'all' | 'mine'>('all');
	const [groupId, setGroupId] = useState<string>();
	const [files, setFiles] = useState<UploadFile[]>([]);
	const [busy, setBusy] = useState(false);
	// Giá trị form sửa đi kèm bài: Modal `destroyOnHidden` gắn Form mới mỗi lần mở nên phải truyền qua initialValues.
	const [editing, setEditing] = useState<{ post: PostView; values: ComposerValues }>();
	const [hiding, setHiding] = useState<PostView>();
	const [form] = Form.useForm<ComposerValues>(); const [editForm] = Form.useForm<ComposerValues>(); const [hideForm] = Form.useForm<{ reason: string }>();
	const directory = useMentionDirectory();
	const units = useOrgUnitOptions(tenantId);
	const canCreate = hasPermission(PERMISSIONS.POST_CREATE);
	const authorId = scope === 'mine' ? user?.id : undefined;

	const pinned = useQuery({ queryKey: ['posts-pinned', tenantId], queryFn: () => postApi.pinned(tenantId!), enabled: !!tenantId, retry: false });
	const feed = useInfiniteQuery({
		queryKey: ['posts-feed', tenantId, tag, authorId, groupId],
		queryFn: ({ pageParam }) => postApi.feed(tenantId!, { before: pageParam, limit: PAGE_SIZE, tag, authorId, groupId }),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: page => page.nextBefore ?? undefined,
		enabled: !!tenantId, retry: false,
	});
	const pinnedIds = new Set((pinned.data ?? []).map(p => p.id));
	// Bài ghim hiện ở khối riêng phía trên khi xem bảng tin chung, không lặp lại trong danh sách.
	const showPinned = !tag && !authorId && !groupId && (pinned.data?.length ?? 0) > 0;
	const items = (feed.data?.pages.flatMap(p => p.items) ?? []).filter(p => !showPinned || !pinnedIds.has(p.id));

	async function refresh() {
		await Promise.all([client.invalidateQueries({ queryKey: ['posts-feed'] }), client.invalidateQueries({ queryKey: ['posts-pinned'] })]);
	}
	async function run(task: () => Promise<unknown>, ok: string, done?: () => void) {
		setBusy(true);
		try { await task(); message.success(ok); done?.(); await refresh(); }
		catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}

	async function create(values: ComposerValues) {
		setBusy(true);
		try {
			const post = await postApi.create(tenantId!, toRequest(values, directory.toApi(values.content.trim())));
			// Tệp chỉ gắn được sau khi có bài; tệp lỗi không làm mất bài đã đăng.
			const failed: string[] = [];
			for (const f of files) {
				try { await postApi.addMedia(tenantId!, post.id, f.originFileObj as File); }
				catch (e) { failed.push(`${f.name}: ${getApiErrorMessage(e)}`); }
			}
			if (failed.length) message.warning(`Đã đăng bài nhưng chưa gắn được ${failed.length} tệp — ${failed.join('; ')}`);
			else message.success('Đã đăng bài');
			form.resetFields(); setFiles([]);
			await refresh();
		} catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}

	function openEdit(post: PostView) {
		setEditing({ post, values: { content: directory.fromApi(post), visibility: post.visibility, groupId: post.groupId ?? undefined, tags: post.tags.map(t => t.name) } });
	}

	function beforeUpload(file: File) {
		const problem = mediaProblem(file, false);
		if (problem) message.error(problem);
		else if (files.length >= POST_MAX_MEDIA) message.error(`Tối đa ${POST_MAX_MEDIA} tệp mỗi bài`);
		else setFiles(list => [...list, { uid: `${Date.now()}-${file.name}`, name: file.name, originFileObj: file as UploadFile['originFileObj'] }]);
		return false;
	}

	const cardProps = {
		tenantId: tenantId!, busy, groupName: units.name, onTag: (name: string) => { setTag(name); setScope('all'); },
		onEdit: openEdit, onHide: (p: PostView) => { hideForm.resetFields(); setHiding(p); },
		onAction: run,
	};

	return <>
		<OperationHeader eyebrow="BẢNG TIN" title="Bảng tin" description="Chia sẻ thông báo, hình ảnh, tệp với đồng nghiệp; bình luận và bày tỏ cảm xúc. Bài đăng ngay, không cần duyệt." />
		<TenantPicker value={tenantId} onChange={id => { setTenantId(id); setGroupId(undefined); setTag(undefined); }} options={options.tenantOptions} error={options.error} />
		{!tenantId ? <Alert type="info" showIcon title="Chọn công ty để xem bảng tin." /> : <div style={{ maxWidth: 760, margin: '0 auto' }}>
			{canCreate && <OperationCard>
				<Form form={form} layout="vertical" onFinish={create} initialValues={{ visibility: 'COMPANY' }}>
					<PostComposerFields tenantId={tenantId} directory={directory} />
					{files.length > 0 && <Flex gap={6} wrap style={{ marginBottom: 12 }}>
						{files.map(f => <Tag key={f.uid} closable onClose={() => setFiles(list => list.filter(x => x.uid !== f.uid))} icon={<PaperClipOutlined />}>{f.name}</Tag>)}
					</Flex>}
					<Flex justify="space-between" align="center" gap={8} wrap>
						<Upload multiple showUploadList={false} beforeUpload={beforeUpload}>
							<Button icon={<PaperClipOutlined />}>Ảnh / tệp ({files.length}/{POST_MAX_MEDIA})</Button>
						</Upload>
						<Button type="primary" htmlType="submit" loading={busy}>Đăng bài</Button>
					</Flex>
				</Form>
			</OperationCard>}

			<Flex gap={8} wrap align="center" style={{ margin: '16px 0' }}>
				<Segmented value={scope} onChange={v => setScope(v as 'all' | 'mine')} options={[{ value: 'all', label: 'Tất cả bài' }, { value: 'mine', label: 'Bài của tôi' }]} />
				<Select allowClear showSearch optionFilterProp="label" placeholder="Lọc theo phòng ban" value={groupId} onChange={setGroupId} options={units.options} style={{ minWidth: 220 }} />
				<TagFilterSelect tenantId={tenantId} value={tag} onChange={name => { setTag(name); if (name) setScope('all'); }} />
			</Flex>

			<QueryError error={pinned.error} retry={() => pinned.refetch()} />
			{showPinned && <Space orientation="vertical" size={12} style={{ width: '100%', marginBottom: 12 }}>
				{pinned.data!.map(p => <PostCard key={p.id} post={p} {...cardProps} />)}
			</Space>}

			<QueryError error={feed.error} retry={() => feed.refetch()} />
			{feed.isLoading ? <Flex justify="center" style={{ padding: 32 }}><Spin /></Flex>
				: items.length === 0 && !showPinned ? <OperationCard><Empty description={tag || authorId || groupId ? 'Không có bài phù hợp bộ lọc' : 'Chưa có bài viết nào'} /></OperationCard>
					: <Space orientation="vertical" size={12} style={{ width: '100%' }}>{items.map(p => <PostCard key={p.id} post={p} {...cardProps} />)}</Space>}
			{feed.hasNextPage && <Button block style={{ marginTop: 12 }} loading={feed.isFetchingNextPage} onClick={() => feed.fetchNextPage()}>Xem bài cũ hơn</Button>}
		</div>}

		<Modal title="Sửa bài viết" open={!!editing} onCancel={() => setEditing(undefined)} onOk={() => editForm.submit()} confirmLoading={busy} okText="Lưu" cancelText="Hủy" destroyOnHidden width={680}>
			{editing && <Form form={editForm} layout="vertical" initialValues={editing.values}
				onFinish={v => run(() => postApi.update(tenantId!, editing.post.id, toRequest(v, directory.toApi(v.content.trim()))), 'Đã cập nhật bài viết', () => setEditing(undefined))}>
				<PostComposerFields tenantId={tenantId} directory={directory} />
			</Form>}
			{editing && <EditMedia tenantId={tenantId!} postId={editing.post.id} onChanged={refresh} />}
		</Modal>

		<Modal title="Ẩn bài viết" open={!!hiding} onCancel={() => setHiding(undefined)} onOk={() => hideForm.submit()} confirmLoading={busy} okText="Ẩn bài" okButtonProps={{ danger: true }} cancelText="Hủy" destroyOnHidden>
			<Typography.Paragraph type="secondary">Bài bị ẩn rời bảng tin, bỏ ghim và không nhận bình luận/cảm xúc mới. Tác giả vẫn xem được bài kèm lý do.</Typography.Paragraph>
			<Form form={hideForm} layout="vertical" onFinish={v => run(() => postApi.hide(tenantId!, hiding!.id, v.reason.trim()), 'Đã ẩn bài viết', () => setHiding(undefined))}>
				<Form.Item name="reason" label="Lý do" rules={[{ required: true, whitespace: true, message: 'Nhập lý do để tác giả biết vì sao bài bị ẩn' }]}><Input.TextArea rows={3} maxLength={500} showCount /></Form.Item>
			</Form>
		</Modal>
	</>;
}

/** Tệp đang gắn của bài khi sửa: gỡ hoặc thêm tệp ngay (không chờ bấm Lưu). */
function EditMedia({ tenantId, postId, onChanged }: { tenantId: string; postId: string; onChanged: () => Promise<void> }) {
	const { message } = App.useApp();
	const post = useQuery({ queryKey: ['post', postId], queryFn: () => postApi.get(tenantId, postId) });
	const [uploading, setUploading] = useState(false);
	const media = post.data?.media ?? [];
	async function change(task: () => Promise<unknown>, ok: string) {
		try { await task(); message.success(ok); await post.refetch(); await onChanged(); }
		catch (e) { message.error(getApiErrorMessage(e)); }
	}
	return <div>
		<Typography.Text strong>Ảnh / tệp đính kèm ({media.length}/{POST_MAX_MEDIA})</Typography.Text>
		<PostMediaList tenantId={tenantId} postId={postId} media={media} onRemove={m => change(() => postApi.removeMedia(tenantId, postId, m.id), 'Đã gỡ tệp')} />
		<Upload showUploadList={false} disabled={media.length >= POST_MAX_MEDIA} beforeUpload={file => {
			const problem = mediaProblem(file, false);
			if (problem) { message.error(problem); return false; }
			setUploading(true);
			void change(() => postApi.addMedia(tenantId, postId, file), 'Đã thêm tệp').finally(() => setUploading(false));
			return false;
		}}><Button icon={<PaperClipOutlined />} loading={uploading} disabled={media.length >= POST_MAX_MEDIA} style={{ marginTop: 12 }}>Thêm ảnh / tệp</Button></Upload>
	</div>;
}

function PostCard({ post, tenantId, busy, groupName, onTag, onEdit, onHide, onAction }: {
	post: PostView; tenantId: string; busy: boolean; groupName: (id?: string | null) => string | undefined;
	onTag: (name: string) => void; onEdit: (post: PostView) => void; onHide: (post: PostView) => void;
	onAction: (task: () => Promise<unknown>, ok: string) => Promise<void>;
}) {
	const { hasPermission, user } = useAuth();
	const { modal } = App.useApp();
	const [showComments, setShowComments] = useState(false);
	// Số bình luận tự đếm từ lúc tải bài; bảng tin tải lại (số của server đổi) thì bỏ phần tự đếm.
	const [counted, setCounted] = useState({ base: post.commentCount, delta: 0 });
	const commentDelta = counted.base === post.commentCount ? counted.delta : 0;
	const setCommentDelta = (change: (delta: number) => number) => setCounted({ base: post.commentCount, delta: change(commentDelta) });
	const own = post.author.id === user?.id;
	const moderator = hasPermission(PERMISSIONS.POST_MODERATE);
	const hidden = post.status === 'HIDDEN';
	const canInteract = hasPermission(PERMISSIONS.CONTENT_INTERACT);
	const lockedReason = hidden ? 'Bài đang bị ẩn nên không nhận bình luận và cảm xúc mới.' : undefined;
	const canEdit = own && hasPermission(PERMISSIONS.POST_UPDATE_OWN);
	const canDelete = (own && hasPermission(PERMISSIONS.POST_DELETE_OWN)) || moderator;
	const confirmDelete = () => modal.confirm({
		title: own ? 'Xóa bài viết của bạn?' : `Gỡ bài viết của ${post.author.fullName}?`, content: 'Bài sẽ biến mất khỏi bảng tin cùng bình luận và cảm xúc.',
		okText: own ? 'Xóa bài' : 'Gỡ bài', okButtonProps: { danger: true }, cancelText: 'Hủy',
		onOk: () => onAction(() => postApi.remove(tenantId, post.id), own ? 'Đã xóa bài viết' : 'Đã gỡ bài viết'),
	});
	// Thao tác kiểm duyệt (POST_MODERATE) gom vào menu; sửa/xóa của tác giả hiện thẳng trên bài.
	const menu: MenuProps['items'] = [
		...(moderator && !hidden ? [post.pinned
			? { key: 'unpin', icon: <PushpinOutlined />, label: 'Bỏ ghim', onClick: () => onAction(() => postApi.unpin(tenantId, post.id), 'Đã bỏ ghim') }
			: { key: 'pin', icon: <PushpinFilled />, label: 'Ghim lên đầu bảng tin', onClick: () => onAction(() => postApi.pin(tenantId, post.id), 'Đã ghim bài') }] : []),
		...(moderator ? [hidden
			? { key: 'unhide', icon: <EyeOutlined />, label: 'Bỏ ẩn', onClick: () => onAction(() => postApi.unhide(tenantId, post.id), 'Đã bỏ ẩn bài viết') }
			: { key: 'hide', icon: <EyeInvisibleOutlined />, label: 'Ẩn bài (vi phạm)', onClick: () => onHide(post) }] : []),
		...(moderator && !own ? [{ key: 'delete', icon: <DeleteOutlined />, danger: true, label: 'Gỡ bài', onClick: confirmDelete }] : []),
	];
	return <OperationCard>
		<Flex gap={12} align="flex-start">
			<AuthorAvatar author={post.author} />
			<div style={{ flex: 1, minWidth: 0 }}>
				<Flex justify="space-between" align="flex-start" gap={8}>
					<div>
						<Typography.Text strong>{post.author.fullName}</Typography.Text>
						<Flex gap={6} align="center" wrap style={{ fontSize: 12, color: COLORS.text.muted }}>
							<span title={post.createdAt}>{formatContentTime(post.createdAt)}</span>
							{post.edited && <span title={post.editedAt ?? undefined}>· đã sửa</span>}
							<VisibilityTag visibility={post.visibility} groupName={groupName(post.groupId)} />
							{post.pinned && <Tag color="green" icon={<PushpinFilled />} style={{ marginInlineEnd: 0 }}>Đã ghim</Tag>}
							{hidden && <Tag color="red" icon={<EyeInvisibleOutlined />} style={{ marginInlineEnd: 0 }}>Đang ẩn</Tag>}
						</Flex>
					</div>
					<Space size={4}>
					{canEdit && <Button size="small" icon={<EditOutlined />} disabled={busy} onClick={() => onEdit(post)}>Sửa</Button>}
					{own && canDelete && <Button size="small" danger icon={<DeleteOutlined />} disabled={busy} onClick={confirmDelete}>Xóa</Button>}
					{menu.length > 0 && <Dropdown menu={{ items: menu }} trigger={['click']} disabled={busy}>
						<Tooltip title="Kiểm duyệt: ghim, ẩn, gỡ bài"><Button size="small" type="text" icon={<MoreOutlined />} aria-label="Kiểm duyệt bài" /></Tooltip>
					</Dropdown>}
				</Space>
				</Flex>
				{hidden && post.hiddenReason && <Alert type="warning" showIcon style={{ marginTop: 8 }} title="Bài bị ẩn khỏi bảng tin" description={`Lý do: ${post.hiddenReason}`} />}
				<div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', marginTop: 10, fontSize: 15, color: COLORS.text.main }}>
					{splitMentions(post.content, post.mentions).map((part, i) => 'mention' in part
						? <Typography.Text key={i} strong style={{ color: COLORS.primary.main }}>@{part.mention.fullName}</Typography.Text>
						: <span key={i}>{part.text}</span>)}
				</div>
				{post.tags.length > 0 && <Flex gap={4} wrap style={{ marginTop: 8 }}>
					{post.tags.map(t => <Tag key={t.id} color="green" style={{ cursor: 'pointer' }} onClick={() => onTag(t.name)}>#{t.name}</Tag>)}
				</Flex>}
				<PostMediaList tenantId={tenantId} postId={post.id} media={post.media} />
				<Flex justify="space-between" align="center" wrap gap={8} style={{ marginTop: 12, paddingTop: 8, borderTop: `1px solid ${COLORS.border.subtle}` }}>
					<ReactionBar target="POST" tenantId={tenantId} id={post.id} reactions={post.reactions} canInteract={canInteract} disabledReason={lockedReason} />
					<Button type="text" size="small" icon={<CommentOutlined />} onClick={() => setShowComments(v => !v)}>Bình luận ({post.commentCount + commentDelta})</Button>
				</Flex>
				{showComments && <div style={{ marginTop: 8 }}>
					<CommentSection target="POST" tenantId={tenantId} id={post.id} canInteract={canInteract} canModerate={moderator} disabledReason={lockedReason} onCountChange={d => setCommentDelta(x => x + d)} />
				</div>}
			</div>
		</Flex>
	</OperationCard>;
}
