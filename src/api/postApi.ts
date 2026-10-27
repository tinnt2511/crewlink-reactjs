import axios from 'axios';

import { httpClient } from './httpClient';

/** Module `post` ở backend: Posts (bảng tin) và Blogs dùng chung tag, bình luận một cấp và cảm xúc. */
export type Visibility = 'COMPANY' | 'GROUP' | 'PRIVATE';
/** Blog chỉ có hai phạm vi: COMPANY (mọi thành viên công ty), PUBLIC (thêm người ngoài đọc không cần đăng nhập). */
export type BlogVisibility = 'COMPANY' | 'PUBLIC';
export type PostStatus = 'PUBLISHED' | 'HIDDEN';
export type BlogStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'REJECTED' | 'ARCHIVED';
export type ReactionType = 'LIKE' | 'LOVE' | 'HAHA' | 'WOW' | 'SAD' | 'ANGRY';
export type ContentTarget = 'POST' | 'BLOG';

export const REACTION_TYPES: ReactionType[] = ['LIKE', 'LOVE', 'HAHA', 'WOW', 'SAD', 'ANGRY'];
export const POST_MAX_CONTENT = 5000;
export const POST_MAX_MEDIA = 10;
export const BLOG_MAX_MEDIA = 30;
export const MAX_TAGS = 10;
export const COMMENT_MAX_CONTENT = 2000;
export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;
export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
export const FILE_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'zip'];

export interface AuthorView { id: string; fullName: string; avatarUrl: string | null }
export interface TagView { id: string; name: string; slug: string }
export interface FileLink { url: string; expiresAt: string; fileName: string; contentType: string; sizeBytes: number }
export interface ReactionSummary { total: number; byType: Partial<Record<ReactionType, number>>; myReaction: ReactionType | null }
export interface CommentView { id: string; targetType: ContentTarget; targetId: string; author: AuthorView; content: string; editedAt: string | null; createdAt: string }
export interface CommentPage { items: CommentView[]; nextAfter: string | null }
export interface ReactorView { id: string; user: AuthorView; type: ReactionType; reactedAt: string }
export interface ReactorPage { items: ReactorView[]; nextBefore: string | null }

export interface PostMediaView { id: string; kind: 'IMAGE' | 'FILE'; fileName: string; contentType: string; sizeBytes: number; sortOrder: number }
export interface PostView {
	id: string; tenantId: string; author: AuthorView; content: string; visibility: Visibility; groupId: string | null; status: PostStatus;
	tags: TagView[]; mentions: AuthorView[]; media: PostMediaView[]; commentCount: number; reactions: ReactionSummary;
	pinned: boolean; pinnedAt: string | null; edited: boolean; editedAt: string | null; hiddenReason: string | null; createdAt: string;
}
export interface PostPage { items: PostView[]; nextBefore: string | null }
export interface PostRequest { content: string; visibility?: Visibility; groupId?: string; tags?: string[] }

export interface CategoryView { id: string; name: string; slug: string; sortOrder: number; active: boolean }
export interface CategoryRequest { name: string; sortOrder?: number; active?: boolean }
export interface BlogMediaView { id: string; fileName: string; contentType: string; sizeBytes: number }
export interface ReviewView { id: string; revisionId: string | null; reviewer: AuthorView; decision: 'APPROVED' | 'REJECTED'; comment: string | null; createdAt: string }
/** Tài liệu ProseMirror/TipTap; server tự sinh HTML từ JSON này theo danh sách trắng node/mark. */
export interface DocNode { type: string; attrs?: Record<string, unknown>; content?: DocNode[]; text?: string; marks?: { type: string; attrs?: Record<string, unknown> }[] }
export interface RevisionView { id: string; versionNo: number; title: string; summary: string | null; body: DocNode; createdBy: AuthorView; createdAt: string }
export interface BlogSummaryView {
	id: string; tenantId: string; author: AuthorView; title: string; slug: string; summary: string | null; coverMediaId: string | null;
	category: CategoryView | null; tags: TagView[]; visibility: BlogVisibility; status: BlogStatus;
	readingTimeMin: number; viewCount: number; commentCount: number; reactions: ReactionSummary;
	submittedAt: string | null; publishedAt: string | null; createdAt: string;
}
export interface BlogView extends BlogSummaryView {
	body: DocNode; bodyHtml: string; media: BlogMediaView[]; lastReview: ReviewView | null; archivedAt: string | null; updatedAt: string;
}
export interface BlogPage { items: BlogSummaryView[]; nextBefore: string | null }
export interface ReviewQueuePage { items: BlogSummaryView[]; nextAfter: string | null }
export interface BlogRequest {
	title: string; summary?: string; body: DocNode; categoryId?: string; coverMediaId?: string;
	visibility?: BlogVisibility; tags?: string[];
}

/** Bỏ dấu tiếng Việt và chữ hoa để so khớp ("muc" khớp "Mục"). */
export const foldText = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().trim();

const posts = (t: string) => `/posts/tenants/${t}`;
const blogs = (t: string) => `/blogs/tenants/${t}`;

function upload<T>(url: string, file: File) {
	const data = new FormData(); data.append('file', file);
	return httpClient.post<T>(url, data).then(r => r.data);
}

/** Bình luận và cảm xúc có cùng hình dạng cho post và blog, chỉ khác tiền tố đường dẫn. */
export function interactionApi(target: ContentTarget) {
	const item = (t: string, id: string) => target === 'POST' ? `${posts(t)}/posts/${id}` : `${blogs(t)}/blogs/${id}`;
	return {
		comments: async (t: string, id: string, params: { after?: string; limit?: number }) => (await httpClient.get<CommentPage>(`${item(t, id)}/comments`, { params })).data,
		comment: async (t: string, id: string, content: string) => (await httpClient.post<CommentView>(`${item(t, id)}/comments`, { content })).data,
		editComment: async (t: string, id: string, commentId: string, content: string) => (await httpClient.put<CommentView>(`${item(t, id)}/comments/${commentId}`, { content })).data,
		deleteComment: async (t: string, id: string, commentId: string) => { await httpClient.delete(`${item(t, id)}/comments/${commentId}`); },
		reactors: async (t: string, id: string, params: { type?: ReactionType; before?: string; limit?: number }) => (await httpClient.get<ReactorPage>(`${item(t, id)}/reactions`, { params })).data,
		react: async (t: string, id: string, type: ReactionType) => (await httpClient.put<ReactionSummary>(`${item(t, id)}/reactions`, { type })).data,
		unreact: async (t: string, id: string) => (await httpClient.delete<ReactionSummary>(`${item(t, id)}/reactions`)).data,
	};
}

export const postApi = {
	feed: async (t: string, params: { before?: string; limit?: number; groupId?: string; authorId?: string; tag?: string }) => (await httpClient.get<PostPage>(`${posts(t)}/posts`, { params })).data,
	pinned: async (t: string) => (await httpClient.get<PostView[]>(`${posts(t)}/posts/pinned`)).data,
	get: async (t: string, id: string) => (await httpClient.get<PostView>(`${posts(t)}/posts/${id}`)).data,
	create: async (t: string, body: PostRequest) => (await httpClient.post<PostView>(`${posts(t)}/posts`, body)).data,
	update: async (t: string, id: string, body: PostRequest) => (await httpClient.put<PostView>(`${posts(t)}/posts/${id}`, body)).data,
	remove: async (t: string, id: string) => { await httpClient.delete(`${posts(t)}/posts/${id}`); },
	addMedia: (t: string, id: string, file: File) => upload<PostMediaView>(`${posts(t)}/posts/${id}/media`, file),
	removeMedia: async (t: string, id: string, mediaId: string) => { await httpClient.delete(`${posts(t)}/posts/${id}/media/${mediaId}`); },
	mediaUrl: async (t: string, id: string, mediaId: string) => (await httpClient.get<FileLink>(`${posts(t)}/posts/${id}/media/${mediaId}/url`)).data,
	pin: async (t: string, id: string) => (await httpClient.put<PostView>(`${posts(t)}/posts/${id}/pin`)).data,
	unpin: async (t: string, id: string) => (await httpClient.delete<PostView>(`${posts(t)}/posts/${id}/pin`)).data,
	hide: async (t: string, id: string, reason: string) => (await httpClient.put<PostView>(`${posts(t)}/posts/${id}/hide`, { reason })).data,
	unhide: async (t: string, id: string) => (await httpClient.delete<PostView>(`${posts(t)}/posts/${id}/hide`)).data,
	/** Gợi ý tag theo tiền tố (không dấu), dùng chung cho post và blog. */
	tags: async (t: string, q?: string) => (await httpClient.get<TagView[]>(`${posts(t)}/tags`, { params: { q, limit: 20 } })).data,
};

export const blogApi = {
	list: async (t: string, params: { before?: string; limit?: number; categoryId?: string; tag?: string; q?: string }) => (await httpClient.get<BlogPage>(`${blogs(t)}/blogs`, { params })).data,
	mine: async (t: string, params: { status?: BlogStatus; before?: string; limit?: number }) => (await httpClient.get<BlogPage>(`${blogs(t)}/blogs/mine`, { params })).data,
	reviewQueue: async (t: string, params: { after?: string; limit?: number }) => (await httpClient.get<ReviewQueuePage>(`${blogs(t)}/blogs/review-queue`, { params })).data,
	get: async (t: string, id: string) => (await httpClient.get<BlogView>(`${blogs(t)}/blogs/${id}`)).data,
	bySlug: async (t: string, slug: string) => (await httpClient.get<BlogView>(`${blogs(t)}/blogs/by-slug/${encodeURIComponent(slug)}`)).data,
	create: async (t: string, body: BlogRequest) => (await httpClient.post<BlogView>(`${blogs(t)}/blogs`, body)).data,
	update: async (t: string, id: string, body: BlogRequest) => (await httpClient.put<BlogView>(`${blogs(t)}/blogs/${id}`, body)).data,
	remove: async (t: string, id: string) => { await httpClient.delete(`${blogs(t)}/blogs/${id}`); },
	submit: async (t: string, id: string) => (await httpClient.post<BlogView>(`${blogs(t)}/blogs/${id}/submit`)).data,
	withdraw: async (t: string, id: string) => (await httpClient.post<BlogView>(`${blogs(t)}/blogs/${id}/withdraw`)).data,
	publish: async (t: string, id: string) => (await httpClient.post<BlogView>(`${blogs(t)}/blogs/${id}/publish`)).data,
	approve: async (t: string, id: string, comment?: string) => (await httpClient.post<BlogView>(`${blogs(t)}/blogs/${id}/approve`, { comment })).data,
	reject: async (t: string, id: string, reason: string) => (await httpClient.post<BlogView>(`${blogs(t)}/blogs/${id}/reject`, { reason })).data,
	archive: async (t: string, id: string) => (await httpClient.post<BlogView>(`${blogs(t)}/blogs/${id}/archive`)).data,
	revisions: async (t: string, id: string) => (await httpClient.get<RevisionView[]>(`${blogs(t)}/blogs/${id}/revisions`)).data,
	reviews: async (t: string, id: string) => (await httpClient.get<ReviewView[]>(`${blogs(t)}/blogs/${id}/reviews`)).data,
	addMedia: (t: string, id: string, file: File) => upload<BlogMediaView>(`${blogs(t)}/blogs/${id}/media`, file),
	mediaUrl: async (t: string, id: string, mediaId: string) => (await httpClient.get<FileLink>(`${blogs(t)}/blogs/${id}/media/${mediaId}/url`)).data,
	categories: async (t: string) => (await httpClient.get<CategoryView[]>(`${blogs(t)}/categories`)).data,
	/**
	 * Tìm chuyên mục đang dùng theo chữ người dùng gõ: gửi `q` lên API danh sách chuyên mục. Backend hiện chưa lọc theo
	 * `q` (trả cả danh sách) nên lọc thêm ở đây theo tên không dấu, chứa chuỗi gõ; khi backend lọc thì bước này vô hại.
	 */
	searchCategories: async (t: string, q?: string) => {
		const data = (await httpClient.get<CategoryView[]>(`${blogs(t)}/categories`, { params: { q: q || undefined } })).data;
		const needle = foldText(q ?? '');
		return data.filter(c => c.active && (!needle || foldText(c.name).includes(needle)))
			.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'vi'));
	},
	/**
	 * Một trang chuyên mục đang dùng theo thứ tự hiển thị, bắt đầu từ `offset`. `GET /categories` chưa phân trang (trả cả
	 * danh sách, gồm mục đã tắt) nên lọc và cắt trang ở đây; khi backend có `offset/limit` thì chỉ cần sửa hàm này.
	 */
	activeCategoryPage: async (t: string, offset: number, limit: number) => {
		const data = (await httpClient.get<CategoryView[]>(`${blogs(t)}/categories`)).data;
		const active = data.filter(c => c.active).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'vi'));
		const items = active.slice(offset, offset + limit);
		return { items, nextOffset: offset + limit < active.length ? offset + limit : undefined };
	},
	createCategory: async (t: string, body: CategoryRequest) => (await httpClient.post<CategoryView>(`${blogs(t)}/categories`, body)).data,
	updateCategory: async (t: string, id: string, body: CategoryRequest) => (await httpClient.put<CategoryView>(`${blogs(t)}/categories/${id}`, body)).data,
};

/**
 * Blog công khai cho người ngoài (`/api/public/blogs/...`, không cần JWT): chỉ bài PUBLIC đã xuất bản; bài lưu trữ vẫn
 * mở được bằng id/slug. Dùng axios riêng không gắn token: token hết hạn gửi kèm làm backend trả 401 dù API công khai.
 */
const publicHttp = axios.create({ baseURL: '/api' });
const publicBlogs = (t: string) => `/public/blogs/tenants/${t}/blogs`;

export const publicBlogApi = {
	list: async (t: string, params: { before?: string; limit?: number; categoryId?: string; tag?: string; q?: string }) => (await publicHttp.get<BlogPage>(publicBlogs(t), { params })).data,
	get: async (t: string, id: string) => (await publicHttp.get<BlogView>(`${publicBlogs(t)}/${id}`)).data,
	bySlug: async (t: string, slug: string) => (await publicHttp.get<BlogView>(`${publicBlogs(t)}/by-slug/${encodeURIComponent(slug)}`)).data,
	mediaUrl: async (t: string, id: string, mediaId: string) => (await publicHttp.get<FileLink>(`${publicBlogs(t)}/${id}/media/${mediaId}/url`)).data,
};

/** Link chia sẻ là trang web `/blog/{slug}` (không chứa tenantId: mỗi bản triển khai là một công ty). */
export const blogSharePath = (slug: string) => `/blog/${encodeURIComponent(slug)}`;
