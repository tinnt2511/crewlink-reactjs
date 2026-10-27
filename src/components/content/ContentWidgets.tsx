import { DeleteOutlined, EditOutlined, GlobalOutlined, LockOutlined, TeamOutlined } from '@ant-design/icons';
import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Avatar, Button, Empty, Flex, Form, Input, List, Modal, Popover, Radio, Select, Space, Spin, Tabs, Tag, Tooltip, Typography } from 'antd';
import { useEffect, useState } from 'react';

import { getApiErrorMessage } from '../../api/errors';
import { organizationApi } from '../../api/organizationApi';
import {
	COMMENT_MAX_CONTENT, MAX_TAGS, REACTION_TYPES, blogApi, interactionApi, postApi,
	type AuthorView, type BlogVisibility, type CategoryView, type CommentView, type ContentTarget, type ReactionSummary, type ReactionType, type Visibility,
} from '../../api/postApi';
import { useAuth } from '../../auth/AuthContext';
import { blogVisibilityHint, blogVisibilityLabel, reactionEmoji, reactionLabel, visibilityHint, visibilityLabel } from '../../constants/labels';
import { COLORS } from '../../theme/colors';
import { initials } from '../chat/chatFormat';
import { formatContentTime } from './contentFormat';

export function AuthorAvatar({ author, size = 40 }: { author: AuthorView; size?: number }) {
	return <Avatar size={size} src={author.avatarUrl ?? undefined} style={{ background: COLORS.primary.main, flexShrink: 0 }}>{initials(author.fullName)}</Avatar>;
}

const VISIBILITY_ICON: Record<Visibility, React.ReactNode> = { COMPANY: <GlobalOutlined />, GROUP: <TeamOutlined />, PRIVATE: <LockOutlined /> };

/** Phạm vi hiển thị kèm tên phòng ban khi là bài của nhóm. */
export function VisibilityTag({ visibility, groupName }: { visibility: Visibility; groupName?: string }) {
	return <Tag icon={VISIBILITY_ICON[visibility]} style={{ marginInlineEnd: 0 }}>{visibility === 'GROUP' && groupName ? groupName : visibilityLabel(visibility)}</Tag>;
}

const BLOG_VISIBILITY_ICON: Record<BlogVisibility, React.ReactNode> = { COMPANY: <TeamOutlined />, PUBLIC: <GlobalOutlined /> };

export function BlogVisibilityTag({ visibility }: { visibility: BlogVisibility }) {
	return <Tag icon={BLOG_VISIBILITY_ICON[visibility]} color={visibility === 'PUBLIC' ? 'blue' : undefined} style={{ marginInlineEnd: 0 }}>{blogVisibilityLabel(visibility)}</Tag>;
}

/** Trường "Ai đọc được" của blog (field `visibility`): Nội bộ công ty hoặc Công khai. Blog không có nhóm/riêng tư. */
export function BlogVisibilityField() {
	return <Form.Item name="visibility" label="Ai đọc được" initialValue="COMPANY" style={{ marginBottom: 12 }}>
		<Radio.Group style={{ width: '100%' }}>
			<Flex gap={8} wrap>
				{(['COMPANY', 'PUBLIC'] as BlogVisibility[]).map(v => <Radio.Button key={v} value={v} style={{ height: 'auto', padding: '6px 12px', lineHeight: 1.4, flex: '1 1 220px' }}>
					<Space size={6}>{BLOG_VISIBILITY_ICON[v]}<b>{blogVisibilityLabel(v)}</b></Space>
					<div style={{ fontSize: 12, color: COLORS.text.muted }}>{blogVisibilityHint(v)}</div>
				</Radio.Button>)}
			</Flex>
		</Radio.Group>
	</Form.Item>;
}

/** Tên phòng ban theo id (phạm vi GROUP gắn với đơn vị tổ chức). */
export function useOrgUnitOptions(tenantId?: string) {
	const units = useQuery({ queryKey: ['content-org-units', tenantId], queryFn: () => organizationApi.listOrgUnits(tenantId), enabled: !!tenantId, staleTime: 5 * 60_000, retry: false });
	const options = (units.data ?? []).map(u => ({ value: u.id, label: u.name }));
	return { options, loading: units.isLoading, name: (id?: string | null) => (id ? options.find(o => o.value === id)?.label : undefined) };
}

/**
 * Trường "Ai xem được" (ADR-002: COMPANY, GROUP, PRIVATE) và "Nhóm" dùng chung cho form post và blog; tên field
 * `visibility`, `groupId`. Chọn Nhóm thì bắt buộc chọn nhóm; hai dạng còn lại không gửi `groupId` (CHECK ở DB).
 */
export function VisibilityFields({ tenantId }: { tenantId?: string }) {
	const units = useOrgUnitOptions(tenantId);
	return <>
		<Form.Item name="visibility" label="Ai xem được" initialValue="COMPANY" style={{ marginBottom: 12 }}>
			<Radio.Group style={{ width: '100%' }}>
				<Flex gap={8} wrap>
					{(['COMPANY', 'GROUP', 'PRIVATE'] as Visibility[]).map(v => <Radio.Button key={v} value={v} style={{ height: 'auto', padding: '6px 12px', lineHeight: 1.4, flex: '1 1 180px' }}>
						<Space size={6}>{VISIBILITY_ICON[v]}<b>{visibilityLabel(v)}</b></Space>
						<div style={{ fontSize: 12, color: COLORS.text.muted }}>{visibilityHint(v)}</div>
					</Radio.Button>)}
				</Flex>
			</Radio.Group>
		</Form.Item>
		<Form.Item noStyle shouldUpdate={(a, b) => a.visibility !== b.visibility}>
			{({ getFieldValue }) => getFieldValue('visibility') === 'GROUP' && <Form.Item name="groupId" label="Nhóm" style={{ marginBottom: 12 }}
				rules={[{ required: true, message: 'Chọn nhóm được xem bài' }]} extra="Nhóm là phòng ban/đơn vị tổ chức; thành viên đơn vị con cũng xem được. Bạn phải thuộc nhóm đó.">
				<Select showSearch optionFilterProp="label" loading={units.loading} options={units.options} placeholder="Chọn nhóm (phòng ban)" />
			</Form.Item>}
		</Form.Item>
	</>;
}

/**
 * Gõ để chọn tag có sẵn hoặc tạo tag mới (tối đa 10, mỗi tag ≤ 50 ký tự). Server so khớp tiền tố không dấu
 * ("ra mat" ra "Ra mắt") nên tắt bộ lọc phía trình duyệt, nếu không kết quả có dấu bị loại mất.
 */
export function TagSelect({ tenantId, value, onChange }: { tenantId?: string; value?: string[]; onChange?: (value: string[]) => void }) {
	const [text, setText] = useState('');
	const q = useDebounced(text.trim(), SEARCH_DEBOUNCE_MS);
	const tags = useQuery({ queryKey: ['content-tags', tenantId, q], queryFn: () => postApi.tags(tenantId!, q || undefined), enabled: !!tenantId,
		staleTime: 60_000, placeholderData: keepPreviousData });
	// Kết quả của từ khóa cũ không hiện khi đang chờ kết quả từ khóa mới, tránh chọn nhầm.
	const searching = text.trim() !== q || tags.isPlaceholderData;
	const results = searching ? [] : tags.data ?? [];
	return <Select mode="tags" value={value} onChange={v => onChange?.(v.map(t => t.trim()).filter(Boolean).slice(0, MAX_TAGS))}
		showSearch={{ searchValue: text, onSearch: setText, filterOption: false }} onBlur={() => setText('')}
		loading={tags.isFetching} maxCount={MAX_TAGS} placeholder="Gõ để tìm tag có sẵn hoặc tạo tag mới" tokenSeparators={[',']} style={{ width: '100%' }}
		notFoundContent={<SearchStatus loading={searching || tags.isFetching} error={tags.error} what="tag" empty={q ? `Không có tag nào bắt đầu bằng "${q}" — nhấn Enter để tạo tag mới` : 'Chưa có tag nào, gõ tên rồi nhấn Enter để tạo'} />}
		options={results.map(t => ({ value: t.name, label: `#${t.name}` }))} />;
}

/** Lọc theo một tag có sẵn: gõ để gọi API gợi ý tag (như `TagSelect`) nhưng chỉ chọn được tag đã có, không tạo mới. */
export function TagFilterSelect({ tenantId, value, onChange, style }: { tenantId?: string; value?: string; onChange: (value?: string) => void; style?: React.CSSProperties }) {
	const [text, setText] = useState('');
	const q = useDebounced(text.trim(), SEARCH_DEBOUNCE_MS);
	const tags = useQuery({ queryKey: ['content-tags', tenantId, q], queryFn: () => postApi.tags(tenantId!, q || undefined), enabled: !!tenantId,
		staleTime: 60_000, placeholderData: keepPreviousData });
	const searching = text.trim() !== q || tags.isPlaceholderData;
	const results = searching ? [] : tags.data ?? [];
	// Tag đang lọc (có thể chọn từ thẻ bài) luôn có trong options khi không gõ để ô hiện đúng tên.
	const options = [...results.map(t => ({ value: t.name, label: `#${t.name}` })),
		...(value && !text && !results.some(t => t.name === value) ? [{ value, label: `#${value}` }] : [])];
	return <Select allowClear value={value} placeholder="Lọc theo tag" style={{ minWidth: 200, ...style }}
		showSearch={{ searchValue: text, onSearch: setText, filterOption: false }} onBlur={() => setText('')}
		onChange={(v?: string) => { onChange(v); setText(''); }} loading={tags.isFetching} options={options}
		notFoundContent={<SearchStatus loading={searching || tags.isFetching} error={tags.error} what="tag" empty={q ? `Không có tag nào bắt đầu bằng "${q}"` : 'Chưa có tag nào'} />} />;
}

const SEARCH_DEBOUNCE_MS = 300;

/** Giá trị trễ `ms` sau lần gõ cuối, để mỗi lần dừng gõ mới gọi API một lần. */
function useDebounced<T>(value: T, ms: number): T {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => { const timer = window.setTimeout(() => setDebounced(value), ms); return () => window.clearTimeout(timer); }, [value, ms]);
	return debounced;
}

/** Nội dung dropdown khi chưa có kết quả: đang tìm, lỗi API, hoặc không có kết quả. */
function SearchStatus({ loading, error, what, empty }: { loading: boolean; error: unknown; what: string; empty: string }) {
	if (loading) return <Flex align="center" gap={8} style={{ padding: 8 }}><Spin size="small" /><Typography.Text type="secondary">Đang tìm {what}…</Typography.Text></Flex>;
	if (error) return <Typography.Text type="danger" style={{ display: 'block', padding: 8 }}>Không tải được danh sách {what}: {getApiErrorMessage(error)}</Typography.Text>;
	return <Typography.Text type="secondary" style={{ display: 'block', padding: 8 }}>{empty}</Typography.Text>;
}

/**
 * Chọn chuyên mục blog: gõ chữ thì gọi API danh sách chuyên mục với `q` và hiện các chuyên mục liên quan để chọn.
 * `current` là chuyên mục bài đang có (có thể đã tắt) để ô vẫn hiện tên khi chuyên mục đó không nằm trong kết quả tìm.
 */
export function CategorySelect({ tenantId, current, value, onChange }: {
	tenantId: string; current?: CategoryView | null; value?: string; onChange?: (value?: string) => void;
}) {
	const [text, setText] = useState('');
	const q = useDebounced(text.trim(), SEARCH_DEBOUNCE_MS);
	const [picked, setPicked] = useState<CategoryView | undefined>(current ?? undefined);
	const categories = useQuery({ queryKey: ['blog-categories', tenantId, 'search', q], queryFn: () => blogApi.searchCategories(tenantId, q),
		staleTime: 60_000, placeholderData: keepPreviousData });
	const searching = text.trim() !== q || categories.isPlaceholderData;
	const results = searching ? [] : categories.data ?? [];
	// Khi không gõ, chuyên mục đang chọn luôn có trong options để ô hiện tên thay vì id (lúc đang gõ ô hiện chữ gõ,
	// bỏ nó ra để danh sách chỉ còn kết quả tìm và hiện được "không có kết quả").
	const selected = text ? undefined : [picked, current].find(c => c && c.id === value && !results.some(r => r.id === c.id));
	const options = [
		...results.map(c => ({ value: c.id, label: c.name })),
		...(selected ? [{ value: selected.id, label: selected.active ? selected.name : `${selected.name} (đã tắt)` }] : []),
	];
	return <Select allowClear value={value} placeholder="Gõ để tìm chuyên mục" style={{ width: '100%' }}
		showSearch={{ searchValue: text, onSearch: setText, filterOption: false }} onBlur={() => setText('')}
		onChange={(id?: string) => { setPicked(results.find(c => c.id === id) ?? picked); onChange?.(id); setText(''); }}
		loading={categories.isFetching} options={options}
		notFoundContent={<SearchStatus loading={searching || categories.isFetching} error={categories.error} what="chuyên mục" empty={q ? `Không có chuyên mục nào khớp "${q}"` : 'Chưa có chuyên mục đang dùng'} />} />;
}

/** Nút cảm xúc: bấm để Thích, rê chuột để chọn cảm xúc khác; bấm lại cảm xúc đang chọn để bỏ. */
export function ReactionBar({ target, tenantId, id, reactions, canInteract, disabledReason }: {
	target: ContentTarget; tenantId: string; id: string; reactions: ReactionSummary; canInteract: boolean; disabledReason?: string;
}) {
	const { message } = App.useApp();
	// Kết quả bấm gần nhất chỉ dùng khi dữ liệu bài chưa đổi; bài được tải lại thì lấy số của server.
	const [local, setLocal] = useState<{ from: ReactionSummary; summary: ReactionSummary }>();
	const summary = local?.from === reactions ? local.summary : reactions;
	const setSummary = (next: ReactionSummary) => setLocal({ from: reactions, summary: next });
	const [busy, setBusy] = useState(false);
	const [listOpen, setListOpen] = useState(false);
	const api = interactionApi(target);
	async function choose(type: ReactionType) {
		setBusy(true);
		try { setSummary(summary.myReaction === type ? await api.unreact(tenantId, id) : await api.react(tenantId, id, type)); }
		catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}
	const mine = summary.myReaction;
	const top = REACTION_TYPES.filter(t => (summary.byType[t] ?? 0) > 0).sort((a, b) => (summary.byType[b] ?? 0) - (summary.byType[a] ?? 0)).slice(0, 3);
	const disabled = !canInteract || !!disabledReason;
	const picker = <Space size={2}>{REACTION_TYPES.map(t => <Tooltip key={t} title={reactionLabel(t)}>
		<Button type={mine === t ? 'primary' : 'text'} ghost={mine === t} shape="circle" onClick={() => choose(t)} style={{ fontSize: 20 }}>{reactionEmoji[t]}</Button>
	</Tooltip>)}</Space>;
	return <Flex align="center" gap={8} wrap>
		<Tooltip title={disabledReason ?? (!canInteract ? 'Bạn chưa có quyền bày tỏ cảm xúc' : undefined)}>
			<Popover content={picker} trigger={disabled ? [] : ['hover']} mouseEnterDelay={0.3}>
				<Button size="small" loading={busy} disabled={disabled} onClick={() => choose(mine ?? 'LIKE')}
					style={mine ? { color: COLORS.primary.main, borderColor: COLORS.primary.main, background: COLORS.primary.light } : undefined}>
					{mine ? `${reactionEmoji[mine]} ${reactionLabel(mine)}` : '👍 Thích'}
				</Button>
			</Popover>
		</Tooltip>
		{summary.total > 0 && <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setListOpen(true)}>
			{top.map(t => reactionEmoji[t]).join('')} {summary.total}
		</Button>}
		{listOpen && <ReactorsModal target={target} tenantId={tenantId} id={id} summary={summary} onClose={() => setListOpen(false)} />}
	</Flex>;
}

function ReactorsModal({ target, tenantId, id, summary, onClose }: { target: ContentTarget; tenantId: string; id: string; summary: ReactionSummary; onClose: () => void }) {
	const [type, setType] = useState<ReactionType | 'ALL'>('ALL');
	const reactors = useInfiniteQuery({
		queryKey: ['content-reactors', target, id, type],
		queryFn: ({ pageParam }) => interactionApi(target).reactors(tenantId, id, { type: type === 'ALL' ? undefined : type, before: pageParam, limit: 50 }),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: page => page.nextBefore ?? undefined,
	});
	const items = reactors.data?.pages.flatMap(p => p.items) ?? [];
	return <Modal open title="Cảm xúc" footer={null} onCancel={onClose}>
		<Tabs activeKey={type} onChange={k => setType(k as ReactionType | 'ALL')} items={[
			{ key: 'ALL', label: `Tất cả ${summary.total}` },
			...REACTION_TYPES.filter(t => (summary.byType[t] ?? 0) > 0).map(t => ({ key: t, label: `${reactionEmoji[t]} ${summary.byType[t]}` })),
		]} />
		<List loading={reactors.isLoading} dataSource={items} locale={{ emptyText: <Empty description="Chưa có cảm xúc" /> }}
			renderItem={r => <List.Item extra={<span style={{ fontSize: 18 }}>{reactionEmoji[r.type]}</span>}>
				<List.Item.Meta avatar={<AuthorAvatar author={r.user} size={32} />} title={r.user.fullName} description={formatContentTime(r.reactedAt)} />
			</List.Item>} />
		{reactors.hasNextPage && <Button block loading={reactors.isFetchingNextPage} onClick={() => reactors.fetchNextPage()}>Xem thêm</Button>}
	</Modal>;
}

/**
 * Bình luận một cấp, cũ → mới, tải thêm theo cursor `after`. Người viết sửa/xoá bình luận của mình;
 * `canModerate` (POST_MODERATE với post, BLOG_MANAGE với blog) gỡ được bình luận của người khác.
 */
export function CommentSection({ target, tenantId, id, canInteract, canModerate, disabledReason, onCountChange }: {
	target: ContentTarget; tenantId: string; id: string; canInteract: boolean; canModerate: boolean; disabledReason?: string; onCountChange?: (delta: number) => void;
}) {
	const { user } = useAuth();
	const { message, modal } = App.useApp();
	const client = useQueryClient();
	const api = interactionApi(target);
	const [draft, setDraft] = useState('');
	const [editing, setEditing] = useState<{ id: string; content: string }>();
	const [busy, setBusy] = useState(false);
	const comments = useInfiniteQuery({
		queryKey: ['content-comments', target, id],
		queryFn: ({ pageParam }) => api.comments(tenantId, id, { after: pageParam, limit: 20 }),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: page => page.nextAfter ?? undefined,
	});
	const items = comments.data?.pages.flatMap(p => p.items) ?? [];
	// Tải lại từ trang đầu: cursor `after` của trang sau có thể là bình luận vừa xóa, gửi lại sẽ bị 400.
	const reload = () => client.resetQueries({ queryKey: ['content-comments', target, id] });
	async function run(task: () => Promise<unknown>, done?: () => void, ok?: string) {
		setBusy(true);
		try { await task(); done?.(); if (ok) message.success(ok); await reload(); }
		catch (e) { message.error(getApiErrorMessage(e)); } finally { setBusy(false); }
	}
	const remove = (c: CommentView, own: boolean) => modal.confirm({
		title: own ? 'Xóa bình luận của bạn?' : `Gỡ bình luận của ${c.author.fullName}?`, content: c.content.length > 120 ? `${c.content.slice(0, 120)}…` : c.content,
		okText: own ? 'Xóa' : 'Gỡ', okButtonProps: { danger: true }, cancelText: 'Hủy',
		onOk: () => run(() => api.deleteComment(tenantId, id, c.id), () => onCountChange?.(-1), own ? 'Đã xóa bình luận' : 'Đã gỡ bình luận'),
	});
	const send = () => draft.trim() && run(() => api.comment(tenantId, id, draft.trim()), () => { setDraft(''); onCountChange?.(1); });
	const renderComment = (c: CommentView) => {
		const own = c.author.id === user?.id;
		const isEditing = editing?.id === c.id;
		return <List.Item key={c.id} style={{ alignItems: 'flex-start', padding: '8px 0', border: 0 }}>
			<Flex gap={8} style={{ width: '100%' }}>
				<AuthorAvatar author={c.author} size={32} />
				<div style={{ flex: 1, minWidth: 0 }}>
					<div style={{ background: COLORS.bg.muted, borderRadius: COLORS.radius.md, padding: '6px 12px' }}>
						<Typography.Text strong style={{ fontSize: 13 }}>{c.author.fullName}</Typography.Text>
						{isEditing
							? <Space.Compact style={{ width: '100%', marginTop: 4 }}>
								<Input.TextArea autoSize={{ minRows: 1, maxRows: 6 }} maxLength={COMMENT_MAX_CONTENT} value={editing.content} onChange={e => setEditing({ id: c.id, content: e.target.value })} />
								<Button type="primary" loading={busy} disabled={!editing.content.trim()} onClick={() => run(() => api.editComment(tenantId, id, c.id, editing.content.trim()), () => setEditing(undefined))}>Lưu</Button>
								<Button onClick={() => setEditing(undefined)}>Hủy</Button>
							</Space.Compact>
							: <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 14 }}>{c.content}</div>}
					</div>
					<Space size={12} style={{ fontSize: 12, color: COLORS.text.muted, paddingLeft: 12 }}>
						<span>{formatContentTime(c.createdAt)}{c.editedAt ? ' · đã sửa' : ''}</span>
						{own && canInteract && !isEditing && <Button type="link" size="small" icon={<EditOutlined />} style={{ padding: 0, fontSize: 12 }} onClick={() => setEditing({ id: c.id, content: c.content })}>Sửa</Button>}
						{(own || canModerate) && <Button type="link" danger size="small" icon={<DeleteOutlined />} disabled={busy} style={{ padding: 0, fontSize: 12 }}
							onClick={() => remove(c, own)}>{own ? 'Xóa' : 'Gỡ'}</Button>}
					</Space>
				</div>
			</Flex>
		</List.Item>;
	};
	return <div>
		{comments.isLoading ? <Spin size="small" /> : <List dataSource={items} renderItem={renderComment} split={false} locale={{ emptyText: <Typography.Text type="secondary">Chưa có bình luận</Typography.Text> }} />}
		{comments.hasNextPage && <Button type="link" size="small" loading={comments.isFetchingNextPage} onClick={() => comments.fetchNextPage()} style={{ padding: 0 }}>Xem thêm bình luận</Button>}
		{canInteract && !disabledReason
			? <Space.Compact style={{ width: '100%', marginTop: 8 }}>
				<Input.TextArea autoSize={{ minRows: 1, maxRows: 6 }} maxLength={COMMENT_MAX_CONTENT} value={draft} placeholder="Viết bình luận…"
					onChange={e => setDraft(e.target.value)} onPressEnter={e => { if (!e.shiftKey) { e.preventDefault(); void send(); } }} />
				<Button type="primary" loading={busy} disabled={!draft.trim()} onClick={() => void send()}>Gửi</Button>
			</Space.Compact>
			: disabledReason && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{disabledReason}</Typography.Text>}
	</div>;
}
