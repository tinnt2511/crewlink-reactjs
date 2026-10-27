import { AppstoreOutlined, ArrowLeftOutlined, ClockCircleOutlined, CommentOutlined, EyeOutlined, LoginOutlined, ReadOutlined } from '@ant-design/icons';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Alert, Button, Col, Divider, Empty, Flex, Input, Result, Row, Spin, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { getApiErrorMessage } from '../api/errors';
import { blogApi, blogSharePath, publicBlogApi, REACTION_TYPES, type BlogView } from '../api/postApi';
import { useAuth } from '../auth/AuthContext';
import { BlogCover, BlogHtml } from '../components/content/ContentMedia';
import { AuthorAvatar, BlogVisibilityTag, CommentSection, ReactionBar } from '../components/content/ContentWidgets';
import { BLOG_TENANT_ID } from '../config/features';
import { reactionEmoji } from '../constants/labels';
import { PERMISSIONS } from '../constants/permissions';
import { COLORS } from '../theme/colors';
import { BlogCard, parseBlogSearch } from './BlogsPage';

const PAGE_SIZE = 12;
const fmt = (d?: string | null) => (d ? dayjs(d).format('DD/MM/YYYY') : '');
const statusOf = (e: unknown) => (isAxiosError(e) ? e.response?.status : undefined);

/** Khung trang `/blog`: không dùng layout nội bộ, người chưa đăng nhập vẫn mở được. */
function BlogSiteShell({ children }: { children: ReactNode }) {
	const { isAuthenticated } = useAuth();
	const location = useLocation();
	return <div style={{ minHeight: '100vh', background: COLORS.bg.app }}>
		<header style={{ background: COLORS.bg.card, borderBottom: `1px solid ${COLORS.border.default}` }}>
			<Flex justify="space-between" align="center" gap={12} style={{ maxWidth: 1080, margin: '0 auto', padding: '12px 16px' }}>
				<Link to="/blog" style={{ color: COLORS.text.main }}>
					<Flex align="center" gap={8}><ReadOutlined style={{ color: COLORS.primary.main, fontSize: 20 }} /><Typography.Text strong style={{ fontSize: 16 }}>Blog</Typography.Text></Flex>
				</Link>
				{isAuthenticated
					? <Link to="/blogs"><Button icon={<AppstoreOutlined />}>Vào ứng dụng</Button></Link>
					: <Link to="/login" state={{ from: location }}><Button icon={<LoginOutlined />}>Đăng nhập</Button></Link>}
			</Flex>
		</header>
		<main style={{ maxWidth: 1080, margin: '0 auto', padding: '24px 16px 48px' }}>
			{BLOG_TENANT_ID ? children : <Result status="warning" title="Trang blog chưa được cấu hình" subTitle="Đặt biến môi trường VITE_BLOG_TENANT_ID (id công ty) khi build để bật trang này." />}
		</main>
	</div>;
}

/** Danh sách blog công khai (`/blog`): chỉ bài PUBLIC đã xuất bản, mới nhất trước, không cần đăng nhập. */
export function PublicBlogsPage() {
	return <BlogSiteShell><PublicBlogList tenantId={BLOG_TENANT_ID!} /></BlogSiteShell>;
}

function PublicBlogList({ tenantId }: { tenantId: string }) {
	const navigate = useNavigate();
	const [{ q, tag }, setSearch] = useState<{ q?: string; tag?: string }>({});
	const list = useInfiniteQuery({
		queryKey: ['public-blogs', tenantId, q, tag],
		queryFn: ({ pageParam }) => publicBlogApi.list(tenantId, { before: pageParam, limit: PAGE_SIZE, q, tag }),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: page => page.nextBefore ?? undefined, retry: false,
	});
	const items = list.data?.pages.flatMap(p => p.items) ?? [];
	return <>
		<Typography.Title level={2} style={{ marginTop: 0 }}>Blog</Typography.Title>
		<Input.Search allowClear enterButton placeholder="Tìm theo tiêu đề, tóm tắt; gõ #tag để lọc theo tag" onSearch={v => setSearch(parseBlogSearch(v))}
			style={{ maxWidth: 520, marginBottom: 20 }} />
		{/* 400 khi `before` không còn là bài công khai (bài vừa chuyển về nội bộ): tải lại từ trang đầu. */}
		{list.error && <Alert type="error" showIcon style={{ marginBottom: 16 }} title={getApiErrorMessage(list.error)}
			action={<Button size="small" onClick={() => list.refetch()}>Tải lại</Button>} />}
		{list.isLoading ? <Flex justify="center" style={{ padding: 48 }}><Spin /></Flex>
			: items.length === 0 ? <Empty description={q || tag ? 'Không có bài phù hợp' : 'Chưa có bài công khai nào'} />
				: <Row gutter={[16, 16]}>{items.map(b => <Col key={b.id} xs={24} sm={12} lg={8}>
					<BlogCard tenantId={tenantId} blog={b} publicView onOpen={() => navigate(blogSharePath(b.slug))} />
				</Col>)}</Row>}
		{list.hasNextPage && <Button block style={{ marginTop: 16 }} loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>Xem bài cũ hơn</Button>}
	</>;
}

/** Đọc một blog theo link chia sẻ (`/blog/:slug`). */
export function PublicBlogPage() {
	const { slug = '' } = useParams();
	return <BlogSiteShell><BlogBySlug tenantId={BLOG_TENANT_ID!} slug={slug} /></BlogSiteShell>;
}

/**
 * Đã đăng nhập thì gọi API nội bộ (đọc được cả bài nội bộ, có bình luận/cảm xúc); httpClient tự refresh khi 401.
 * Vẫn 401/403 (refresh hỏng, không thuộc công ty) hoặc chưa đăng nhập thì gọi API công khai không gắn token.
 * Mỗi lần gọi API chi tiết tăng một lượt xem nên query không tự tải lại, và kết quả đọc công khai được ghi sẵn vào
 * khóa "chưa đăng nhập" để khi phiên bị xóa sau refresh hỏng không gọi lại lần nữa.
 */
function BlogBySlug({ tenantId, slug }: { tenantId: string; slug: string }) {
	const { isAuthenticated, hasPermission } = useAuth();
	const location = useLocation();
	const client = useQueryClient();
	const key = (member: boolean) => ['blog-page', tenantId, slug, member];
	const blog = useQuery({
		queryKey: key(isAuthenticated),
		queryFn: async (): Promise<{ blog: BlogView; member: boolean }> => {
			if (isAuthenticated) {
				try { return { blog: await blogApi.bySlug(tenantId, slug), member: true }; }
				catch (e) { if (statusOf(e) !== 401 && statusOf(e) !== 403) throw e; }
			}
			const result = { blog: await publicBlogApi.bySlug(tenantId, slug), member: false };
			client.setQueryData(key(false), result);
			return result;
		},
		refetchOnWindowFocus: false, staleTime: 60_000, retry: false,
	});
	const loginLink = <Link to="/login" state={{ from: location }}><Button type="primary" icon={<LoginOutlined />}>Đăng nhập</Button></Link>;
	const back = <Link to="/blog"><Button type="link" icon={<ArrowLeftOutlined />} style={{ paddingInline: 0, marginBottom: 12 }}>Tất cả bài viết</Button></Link>;

	if (blog.isLoading) return <Flex justify="center" style={{ padding: 48 }}><Spin /></Flex>;
	if (blog.error) {
		// Backend trả 404 cho cả bài không tồn tại lẫn bài nội bộ, cố ý không phân biệt với người ngoài.
		if (statusOf(blog.error) === 404) return <Result status="404"
			title={isAuthenticated ? 'Không tìm thấy bài viết' : 'Bài viết không tồn tại hoặc cần đăng nhập để xem'}
			subTitle={isAuthenticated ? 'Bài có thể đã bị xóa hoặc chưa xuất bản.' : 'Nếu đây là bài nội bộ của công ty, hãy đăng nhập để đọc.'}
			extra={<Flex gap={8} justify="center">{!isAuthenticated && loginLink}<Link to="/blog"><Button>Tất cả bài viết</Button></Link></Flex>} />;
		return <Alert type="error" showIcon title={getApiErrorMessage(blog.error)} />;
	}
	const { blog: b, member } = blog.data!;
	const top = REACTION_TYPES.filter(t => (b.reactions.byType[t] ?? 0) > 0);
	const canInteract = member && hasPermission(PERMISSIONS.CONTENT_INTERACT);
	const lockedReason = b.status === 'PUBLISHED' ? undefined : 'Bài đã lưu trữ nên không nhận bình luận và cảm xúc mới.';

	return <div style={{ maxWidth: 760, margin: '0 auto' }}>
		{back}
		<article style={{ background: COLORS.bg.card, border: `1px solid ${COLORS.border.default}`, borderRadius: COLORS.radius.md, padding: 24 }}>
			{b.coverMediaId && <div style={{ marginBottom: 16 }}><BlogCover tenantId={tenantId} blogId={b.id} mediaId={b.coverMediaId} height={280} publicView={!member} /></div>}
			<Flex gap={6} wrap style={{ marginBottom: 8 }}>
				{b.category && <Tag color="green">{b.category.name}</Tag>}
				{member && <BlogVisibilityTag visibility={b.visibility} />}
				{b.status === 'ARCHIVED' && <Tag>Đã lưu trữ</Tag>}
			</Flex>
			<Typography.Title level={1} style={{ marginTop: 0 }}>{b.title}</Typography.Title>
			<Flex gap={12} align="center" wrap style={{ marginBottom: 16 }}>
				<AuthorAvatar author={b.author} size={36} />
				<div>
					<Typography.Text strong>{b.author.fullName}</Typography.Text>
					<Flex gap={12} wrap style={{ fontSize: 12, color: COLORS.text.muted }}>
						<span>{fmt(b.publishedAt)}</span>
						<span><ClockCircleOutlined /> {b.readingTimeMin} phút đọc</span>
						<span><EyeOutlined /> {b.viewCount} lượt xem</span>
					</Flex>
				</div>
			</Flex>
			{b.summary && <Typography.Paragraph style={{ fontSize: 16, color: COLORS.text.secondary, fontStyle: 'italic' }}>{b.summary}</Typography.Paragraph>}
			<BlogHtml tenantId={tenantId} blogId={b.id} html={b.bodyHtml} publicView={!member} />
			{b.tags.length > 0 && <Flex gap={4} wrap style={{ marginTop: 16 }}>{b.tags.map(t => <Tag key={t.id} color="green">#{t.name}</Tag>)}</Flex>}
			<Divider />
			{member ? <>
				<ReactionBar target="BLOG" tenantId={tenantId} id={b.id} reactions={b.reactions} canInteract={canInteract} disabledReason={lockedReason} />
				<Typography.Title level={5} style={{ marginTop: 16 }}>Bình luận ({b.commentCount})</Typography.Title>
				<CommentSection target="BLOG" tenantId={tenantId} id={b.id} canInteract={canInteract} canModerate={hasPermission(PERMISSIONS.BLOG_MANAGE)} disabledReason={lockedReason} />
			</> : <Flex justify="space-between" align="center" wrap gap={12}>
				{/* Người ngoài chỉ đọc: chưa có API công khai cho danh sách bình luận/người thả cảm xúc, chỉ hiện số liệu. */}
				<Flex gap={16} wrap style={{ color: COLORS.text.secondary, fontSize: 13 }}>
					<span>{top.length ? top.map(t => <span key={t} title={String(b.reactions.byType[t])}>{reactionEmoji[t]}</span>) : reactionEmoji.LIKE} {b.reactions.total}</span>
					<span><CommentOutlined /> {b.commentCount} bình luận</span>
				</Flex>
				<Link to="/login" state={{ from: location }}><Button icon={<LoginOutlined />}>Đăng nhập để bình luận</Button></Link>
			</Flex>}
		</article>
	</div>;
}
