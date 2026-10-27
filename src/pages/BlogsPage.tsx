import { AppstoreOutlined, CheckOutlined, ClockCircleOutlined, CommentOutlined, DownOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Card, Checkbox, Col, Empty, Flex, Form, Input, InputNumber, Modal, Popover, Row, Segmented, Space, Spin, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState, type ReactNode } from 'react';

import { getApiErrorMessage } from '../api/errors';
import { blogApi, type BlogStatus, type BlogSummaryView, type BlogView, type CategoryView } from '../api/postApi';
import { useAuth } from '../auth/AuthContext';
import { BlogCover } from '../components/content/ContentMedia';
import { AuthorAvatar, BlogVisibilityTag } from '../components/content/ContentWidgets';
import { OperationCard, OperationHeader, TenantPicker } from '../components/OperationScope';
import { QueryError } from '../components/QueryError';
import { blogStatusLabel, reactionEmoji, toOptions } from '../constants/labels';
import { PERMISSIONS } from '../constants/permissions';
import { useCompanyState } from '../hooks/useCompany';
import { useOperationOptions } from '../hooks/useOperationOptions';
import { COLORS } from '../theme/colors';
import { BLOG_STATUS_COLOR, BlogDetailDrawer } from './BlogDetail';
import { BlogEditorDrawer } from './BlogEditor';

const PAGE_SIZE = 12;
/** Số chuyên mục hiện thẳng trên trang Blog; phần còn lại mở trong ô "Chuyên mục khác". */
const TOP_CATEGORIES = 10;
/** Số chuyên mục mỗi lần gọi API trong popup "Chuyên mục khác"; cuộn gần cuối thì gọi trang tiếp. */
const MORE_PAGE = 20;
const CHIP_STYLE = { padding: '4px 12px', fontSize: 13, borderRadius: 999, border: `1px solid ${COLORS.border.default}` };
/** Mọi trạng thái của BlogStatus (ADR-004), theo thứ tự vòng đời. */
const BLOG_STATUSES: BlogStatus[] = ['DRAFT', 'PENDING_REVIEW', 'REJECTED', 'PUBLISHED', 'ARCHIVED'];
const fmt = (d?: string | null) => (d ? dayjs(d).format('DD/MM/YYYY HH:mm') : '—');

/** Khung chung của các trang blog: chọn công ty, ngăn đọc bài và trình soạn dùng chung. */
function BlogShell({ title, description, write, children }: {
	title: string; description: string; write?: boolean; children: (tenantId: string, onOpen: (id: string) => void) => ReactNode;
}) {
	const { hasPermission } = useAuth();
	const options = useOperationOptions();
	const [tenantId, setTenantId] = useCompanyState();
	const [openId, setOpenId] = useState<string>();
	const [editor, setEditor] = useState<{ blog?: BlogView }>();
	const canCreate = write && hasPermission(PERMISSIONS.BLOG_CREATE);
	return <>
		<OperationHeader eyebrow="BLOG" title={title} description={description}
			actions={canCreate && tenantId ? <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditor({})}>Viết blog</Button> : undefined} />
		<TenantPicker value={tenantId} onChange={id => { setTenantId(id); setOpenId(undefined); }} options={options.tenantOptions} error={options.error} />
		{!tenantId ? <Alert type="info" showIcon title="Chọn công ty để xem blog." /> : <div key={tenantId}>{children(tenantId, setOpenId)}</div>}
		{tenantId && <BlogDetailDrawer tenantId={tenantId} blogId={openId} onClose={() => setOpenId(undefined)} onEdit={blog => setEditor({ blog })} />}
		{tenantId && editor && <BlogEditorDrawer key={editor.blog?.id ?? 'new'} tenantId={tenantId} open blog={editor.blog} onClose={() => setEditor(undefined)}
			onSaved={blog => { setEditor(undefined); setOpenId(blog.id); }} />}
	</>;
}

export function BlogsPage() {
	return <BlogShell write title="Blog nội bộ" description="Bài viết đã xuất bản trong công ty, lọc theo chuyên mục, tag hoặc từ khóa.">
		{(tenantId, onOpen) => <PublishedList tenantId={tenantId} onOpen={onOpen} />}
	</BlogShell>;
}

export function MyBlogsPage() {
	return <BlogShell write title="Blog của tôi" description="Bản nháp, bài chờ duyệt, bị từ chối và đã xuất bản của bạn.">
		{(tenantId, onOpen) => <MineList tenantId={tenantId} onOpen={onOpen} />}
	</BlogShell>;
}

export function BlogReviewPage() {
	return <BlogShell title="Hàng chờ duyệt" description="Bài gửi duyệt, gửi trước xếp trước. Đọc rồi duyệt để xuất bản hoặc từ chối kèm lý do.">
		{(tenantId, onOpen) => <ReviewQueueList tenantId={tenantId} onOpen={onOpen} />}
	</BlogShell>;
}

export function BlogCategoriesPage() {
	return <BlogShell title="Chuyên mục blog" description="Thêm, đổi thứ tự hoặc tắt chuyên mục dùng khi viết blog.">
		{tenantId => <CategoriesList tenantId={tenantId} />}
	</BlogShell>;
}

/** Thẻ bài dùng cho trang Blog nội bộ và trang công khai (`publicView`: lấy ảnh bìa qua API công khai). */
export function BlogCard({ tenantId, blog, onOpen, publicView }: { tenantId: string; blog: BlogSummaryView; onOpen: (id: string) => void; publicView?: boolean }) {
	return <Card hoverable onClick={() => onOpen(blog.id)} style={{ height: '100%' }} styles={{ body: { padding: 16 } }}
		cover={blog.coverMediaId ? <div style={{ padding: 8, paddingBottom: 0 }}><BlogCover tenantId={tenantId} blogId={blog.id} mediaId={blog.coverMediaId} publicView={publicView} /></div> : undefined}>
		<Flex gap={4} wrap style={{ marginBottom: 6 }}>
			{blog.category && <Tag color="green">{blog.category.name}</Tag>}
			{!publicView && <BlogVisibilityTag visibility={blog.visibility} />}
		</Flex>
		<Typography.Title level={5} style={{ marginTop: 0 }} ellipsis={{ rows: 2 }}>{blog.title}</Typography.Title>
		{blog.summary && <Typography.Paragraph type="secondary" ellipsis={{ rows: 3 }} style={{ fontSize: 13 }}>{blog.summary}</Typography.Paragraph>}
		<Flex align="center" gap={8} style={{ marginTop: 8 }}>
			<AuthorAvatar author={blog.author} size={28} />
			<div style={{ minWidth: 0 }}>
				<Typography.Text strong ellipsis style={{ fontSize: 13, display: 'block' }}>{blog.author.fullName}</Typography.Text>
				<Typography.Text type="secondary" style={{ fontSize: 12 }}>{fmt(blog.publishedAt)}</Typography.Text>
			</div>
		</Flex>
		<Flex gap={12} wrap style={{ marginTop: 10, fontSize: 12, color: COLORS.text.muted }}>
			<span><ClockCircleOutlined /> {blog.readingTimeMin} phút</span>
			<span><EyeOutlined /> {blog.viewCount}</span>
			<span><CommentOutlined /> {blog.commentCount}</span>
			{blog.reactions.total > 0 && <span>{reactionEmoji[Object.entries(blog.reactions.byType).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]?.[0] ?? 'LIKE']} {blog.reactions.total}</span>}
		</Flex>
	</Card>;
}

/**
 * Chuyên mục đang dùng xếp theo thứ tự hiển thị: 10 mục đầu hiện thẳng, phần còn lại chọn trong popup "Chuyên mục khác".
 * Chọn lại mục đang chọn (hoặc "Tất cả") để bỏ lọc.
 */
function CategoryBar({ tenantId, categories, value, onChange }: { tenantId: string; categories: CategoryView[]; value?: string; onChange: (id?: string) => void }) {
	const [moreOpen, setMoreOpen] = useState(false);
	const active = categories.filter(c => c.active).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'vi'));
	if (!active.length) return null;
	const top = active.slice(0, TOP_CATEGORIES);
	const rest = active.slice(TOP_CATEGORIES);
	const picked = rest.find(c => c.id === value);
	const pick = (id?: string) => { onChange(id === value ? undefined : id); setMoreOpen(false); };
	const chip = (c: CategoryView) => <Tag.CheckableTag key={c.id} checked={c.id === value} onChange={() => pick(c.id)} style={CHIP_STYLE}>{c.name}</Tag.CheckableTag>;
	return <Flex gap={8} wrap align="center" style={{ marginBottom: 16 }}>
		<Tag.CheckableTag checked={!value} onChange={() => pick(undefined)} style={CHIP_STYLE}>Tất cả</Tag.CheckableTag>
		{top.map(chip)}
		{rest.length > 0 && <Popover open={moreOpen} onOpenChange={setMoreOpen} trigger="click" placement="bottomLeft" destroyOnHidden
			title={`Chuyên mục khác (${rest.length})`}
			content={<MoreCategories tenantId={tenantId} value={value} onPick={pick} />}>
			<Button size="small" type={picked ? 'primary' : 'default'} icon={<AppstoreOutlined />}>
				{picked ? picked.name : `Chuyên mục khác (${rest.length})`} <DownOutlined />
			</Button>
		</Popover>}
	</Flex>;
}

/**
 * Danh sách trong popup: mở popup gọi API lấy MORE_PAGE chuyên mục kế sau 10 mục đầu, cuộn gần cuối thì gọi tiếp trang sau.
 * Popup gỡ khi đóng nên mỗi lần mở lại bắt đầu từ trang đầu.
 */
function MoreCategories({ tenantId, value, onPick }: { tenantId: string; value?: string; onPick: (id: string) => void }) {
	const pages = useInfiniteQuery({
		queryKey: ['blog-categories', tenantId, 'more'],
		queryFn: ({ pageParam }) => blogApi.activeCategoryPage(tenantId, pageParam, MORE_PAGE),
		initialPageParam: TOP_CATEGORIES,
		getNextPageParam: page => page.nextOffset, retry: false, gcTime: 0,
	});
	const items = pages.data?.pages.flatMap(p => p.items) ?? [];
	const loadMore = () => { if (pages.hasNextPage && !pages.isFetchingNextPage) void pages.fetchNextPage(); };
	return <div style={{ width: 280, maxHeight: 320, overflowY: 'auto' }}
		onScroll={e => { const el = e.currentTarget; if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) loadMore(); }}>
		<QueryError error={pages.error} retry={() => pages.refetch()} />
		{items.map(c => <Flex key={c.id} justify="space-between" align="center" onClick={() => onPick(c.id)}
			style={{ padding: '8px 12px', borderRadius: 8, cursor: 'pointer', fontWeight: c.id === value ? 600 : undefined,
				color: c.id === value ? COLORS.primary.main : COLORS.text.main, background: c.id === value ? COLORS.primary.light : undefined }}>
			<span>{c.name}</span>{c.id === value && <CheckOutlined />}
		</Flex>)}
		<Flex justify="center" style={{ padding: 8, fontSize: 12, color: COLORS.text.muted }}>
			{pages.isLoading || pages.isFetchingNextPage ? <Spin size="small" />
				: pages.hasNextPage ? <Button type="link" size="small" onClick={loadMore}>Xem thêm</Button>
					: !pages.error && `Đã hiện hết ${items.length} chuyên mục`}
		</Flex>
	</div>;
}

/** Ô tìm duy nhất: chữ thường tìm theo tiêu đề/tóm tắt, từ bắt đầu bằng `#` lọc theo tag (API nhận một tag). */
export function parseBlogSearch(text: string): { q?: string; tag?: string } {
	const words = text.trim().split(/\s+/).filter(Boolean);
	const tag = words.find(w => w.startsWith('#') && w.length > 1)?.slice(1);
	const q = words.filter(w => !w.startsWith('#')).join(' ');
	return { q: q || undefined, tag };
}

function PublishedList({ tenantId, onOpen }: { tenantId: string; onOpen: (id: string) => void }) {
	const [{ q, tag }, setSearch] = useState<{ q?: string; tag?: string }>({});
	const [categoryId, setCategoryId] = useState<string>();
	const categories = useQuery({ queryKey: ['blog-categories', tenantId], queryFn: () => blogApi.categories(tenantId), staleTime: 60_000 });
	const list = useInfiniteQuery({
		queryKey: ['blogs-list', tenantId, q, categoryId, tag],
		queryFn: ({ pageParam }) => blogApi.list(tenantId, { before: pageParam, limit: PAGE_SIZE, q, categoryId, tag }),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: page => page.nextBefore ?? undefined, retry: false,
	});
	const items = list.data?.pages.flatMap(p => p.items) ?? [];
	return <>
		<Flex gap={8} wrap style={{ marginBottom: 12 }}>
			<Input.Search allowClear enterButton placeholder="Tìm theo tiêu đề, tóm tắt; gõ #tag để lọc theo tag" onSearch={v => setSearch(parseBlogSearch(v))}
				style={{ maxWidth: 520 }} />
		</Flex>
		<CategoryBar tenantId={tenantId} categories={categories.data ?? []} value={categoryId} onChange={setCategoryId} />
		<QueryError error={list.error} retry={() => list.refetch()} />
		{list.isLoading ? <Flex justify="center" style={{ padding: 32 }}><Spin /></Flex>
			: items.length === 0 ? <OperationCard><Empty description={q || categoryId || tag ? 'Không có bài phù hợp' : 'Chưa có blog nào được xuất bản'} /></OperationCard>
				: <Row gutter={[16, 16]}>{items.map(b => <Col key={b.id} xs={24} sm={12} xl={8}><BlogCard tenantId={tenantId} blog={b} onOpen={onOpen} /></Col>)}</Row>}
		{list.hasNextPage && <Button block style={{ marginTop: 16 }} loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>Xem bài cũ hơn</Button>}
	</>;
}

function MineList({ tenantId, onOpen }: { tenantId: string; onOpen: (id: string) => void }) {
	const [status, setStatus] = useState<BlogStatus>();
	const list = useInfiniteQuery({
		queryKey: ['blogs-mine', tenantId, status],
		queryFn: ({ pageParam }) => blogApi.mine(tenantId, { status, before: pageParam, limit: 50 }),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: page => page.nextBefore ?? undefined, retry: false,
	});
	const items = list.data?.pages.flatMap(p => p.items) ?? [];
	return <OperationCard>
		<div style={{ overflowX: 'auto', marginBottom: 12 }}>
			<Segmented value={status ?? 'ALL'} onChange={v => setStatus(v === 'ALL' ? undefined : v as BlogStatus)}
				options={[{ value: 'ALL', label: 'Tất cả' }, ...toOptions(BLOG_STATUSES, blogStatusLabel)]} />
		</div>
		<QueryError error={list.error} retry={() => list.refetch()} />
		<Table rowKey="id" size="small" loading={list.isLoading} dataSource={items} pagination={false} scroll={{ x: 720 }}
			locale={{ emptyText: <Empty description={status ? `Không có bài ở trạng thái "${blogStatusLabel(status)}"` : 'Bạn chưa viết blog nào'} /> }}
			onRow={b => ({ onClick: () => onOpen(b.id), style: { cursor: 'pointer' } })}
			columns={[
				{ title: 'Tiêu đề', render: (_, b) => <div><b>{b.title}</b>{b.category && <div style={{ fontSize: 12, color: COLORS.text.muted }}>{b.category.name}</div>}</div> },
				{ title: 'Trạng thái', dataIndex: 'status', width: 140, render: (v: BlogStatus) => <Tag color={BLOG_STATUS_COLOR[v]}>{blogStatusLabel(v)}</Tag> },
				{ title: 'Gửi duyệt', dataIndex: 'submittedAt', width: 150, render: fmt },
				{ title: 'Xuất bản', dataIndex: 'publishedAt', width: 150, render: fmt },
				{ title: 'Tương tác', width: 140, render: (_, b) => <Space size={10} style={{ fontSize: 12, color: COLORS.text.secondary }}><span><EyeOutlined /> {b.viewCount}</span><span><CommentOutlined /> {b.commentCount}</span><span>👍 {b.reactions.total}</span></Space> },
			]} />
		{list.hasNextPage && <Button block style={{ marginTop: 12 }} loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>Xem thêm</Button>}
	</OperationCard>;
}

function ReviewQueueList({ tenantId, onOpen }: { tenantId: string; onOpen: (id: string) => void }) {
	const { user } = useAuth();
	const list = useInfiniteQuery({
		queryKey: ['blogs-queue', tenantId],
		queryFn: ({ pageParam }) => blogApi.reviewQueue(tenantId, { after: pageParam, limit: 50 }),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: page => page.nextAfter ?? undefined, retry: false,
	});
	const items = list.data?.pages.flatMap(p => p.items) ?? [];
	return <OperationCard title="Bài chờ duyệt (gửi trước xếp trước)">
		<QueryError error={list.error} retry={() => list.refetch()} />
		<Table rowKey="id" size="small" loading={list.isLoading} dataSource={items} pagination={false} scroll={{ x: 720 }}
			locale={{ emptyText: <Empty description="Không có bài nào chờ duyệt" /> }}
			columns={[
				{ title: 'Tiêu đề', render: (_, b) => <div><b>{b.title}</b>{b.summary && <Typography.Paragraph type="secondary" ellipsis={{ rows: 1 }} style={{ margin: 0, fontSize: 12 }}>{b.summary}</Typography.Paragraph>}</div> },
				{ title: 'Tác giả', width: 200, render: (_, b) => <Space><AuthorAvatar author={b.author} size={24} />{b.author.fullName}</Space> },
				{ title: 'Phạm vi', width: 160, render: (_, b) => <BlogVisibilityTag visibility={b.visibility} /> },
				{ title: 'Gửi lúc', dataIndex: 'submittedAt', width: 150, render: fmt },
				{ title: '', width: 120, render: (_, b) => <Button size="small" type={b.author.id === user?.id ? 'default' : 'primary'} onClick={() => onOpen(b.id)}>{b.author.id === user?.id ? 'Bài của bạn' : 'Đọc & duyệt'}</Button> },
			]} />
		{list.hasNextPage && <Button block style={{ marginTop: 12 }} loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>Xem thêm</Button>}
	</OperationCard>;
}

function CategoriesList({ tenantId }: { tenantId: string }) {
	const { message } = App.useApp();
	const client = useQueryClient();
	const [editing, setEditing] = useState<CategoryView | 'new'>();
	const [busy, setBusy] = useState(false);
	const [form] = Form.useForm<{ name: string; sortOrder?: number; active: boolean }>();
	const categories = useQuery({ queryKey: ['blog-categories', tenantId], queryFn: () => blogApi.categories(tenantId) });
	const open = (c: CategoryView | 'new') => setEditing(c);
	// Modal `destroyOnHidden` gắn Form mới mỗi lần mở nên giá trị ban đầu truyền qua initialValues.
	const initialValues = editing === 'new' ? { active: true, sortOrder: categories.data?.length ?? 0 }
		: editing ? { name: editing.name, sortOrder: editing.sortOrder, active: editing.active } : undefined;
	async function save(v: { name: string; sortOrder?: number; active: boolean }) {
		setBusy(true);
		try {
			const body = { name: v.name.trim(), sortOrder: v.sortOrder, active: v.active };
			if (editing === 'new') await blogApi.createCategory(tenantId, body); else await blogApi.updateCategory(tenantId, editing!.id, body);
			message.success('Đã lưu chuyên mục'); setEditing(undefined);
			await client.invalidateQueries({ queryKey: ['blog-categories'] });
		} catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}
	return <OperationCard>
		<Flex justify="space-between" align="center" gap={8} wrap style={{ marginBottom: 12 }}>
			<Typography.Text type="secondary">Tắt chuyên mục thay vì xóa: blog cũ giữ chuyên mục, blog mới không chọn được.</Typography.Text>
			<Button type="primary" icon={<PlusOutlined />} onClick={() => open('new')}>Thêm chuyên mục</Button>
		</Flex>
		<QueryError error={categories.error} retry={() => categories.refetch()} />
		<Table rowKey="id" size="small" loading={categories.isLoading} dataSource={categories.data ?? []} pagination={false}
			locale={{ emptyText: <Empty description="Chưa có chuyên mục" /> }}
			columns={[
				{ title: 'Thứ tự', dataIndex: 'sortOrder', width: 90 },
				{ title: 'Tên chuyên mục', dataIndex: 'name' },
				{ title: 'Trạng thái', dataIndex: 'active', width: 140, render: (v: boolean) => <Tag color={v ? 'green' : 'default'}>{v ? 'Đang dùng' : 'Đã tắt'}</Tag> },
				{ title: '', width: 90, render: (_, c) => <Button size="small" onClick={() => open(c)}>Sửa</Button> },
			]} />
		<Modal open={!!editing} title={editing === 'new' ? 'Thêm chuyên mục' : 'Sửa chuyên mục'} onCancel={() => setEditing(undefined)} onOk={() => form.submit()}
			okText="Lưu" cancelText="Hủy" confirmLoading={busy} destroyOnHidden>
			<Form form={form} layout="vertical" onFinish={save} initialValues={initialValues}>
				<Form.Item name="name" label="Tên chuyên mục" rules={[{ required: true, whitespace: true, message: 'Nhập tên chuyên mục' }]}><Input maxLength={100} /></Form.Item>
				<Form.Item name="sortOrder" label="Thứ tự hiển thị"><InputNumber min={0} style={{ width: 160 }} /></Form.Item>
				<Form.Item name="active" valuePropName="checked"><Checkbox>Đang dùng (cho phép chọn khi viết blog)</Checkbox></Form.Item>
			</Form>
		</Modal>
	</OperationCard>;
}
