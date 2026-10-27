import { PictureOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, App, Button, Col, Drawer, Flex, Form, Input, Popover, Row, Select, Space, Table, Tabs, Typography, Upload } from 'antd';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import { isAxiosError } from 'axios';
import { Fragment, useRef, useState, type ReactNode } from 'react';

import { getApiErrorMessage } from '../api/errors';
import { BLOG_MAX_MEDIA, blogApi, type BlogRequest, type BlogView, type BlogVisibility, type DocNode } from '../api/postApi';
import { useAuth } from '../auth/AuthContext';
import { BLOG_SYNTAX_HELP, docToText, textToDoc } from '../components/content/blogBody';
import { BlogCover } from '../components/content/ContentMedia';
import { BlogVisibilityField, CategorySelect, TagSelect } from '../components/content/ContentWidgets';
import { mediaProblem } from '../components/content/contentFormat';
import { PERMISSIONS } from '../constants/permissions';
import { useResponsiveDrawerSize } from '../hooks/useResponsiveDrawerSize';
import { COLORS } from '../theme/colors';
import { useRefreshBlogs } from './BlogDetail';

interface EditorValues { title: string; summary?: string; categoryId?: string; coverMediaId?: string; visibility: BlogVisibility; tags?: string[]; body: string }

const toRequest = (v: EditorValues): BlogRequest => ({
	title: v.title.trim(), summary: v.summary?.trim() || undefined, body: textToDoc(v.body ?? ''), categoryId: v.categoryId, coverMediaId: v.coverMediaId,
	visibility: v.visibility, tags: v.tags?.length ? v.tags : undefined,
});

/**
 * Soạn blog mới hoặc sửa bản nháp/bài bị từ chối (bài bị từ chối sửa xong về bản nháp); bài đã xuất bản chỉ sửa khi
 * có BLOG_PUBLISH. Ảnh chỉ tải được sau khi bài đã lưu lần đầu vì ảnh gắn với blog.
 * Trang cha chỉ gắn component khi mở (kèm `key` theo bài) để mỗi lần mở bắt đầu từ dữ liệu của bài.
 */
export function BlogEditorDrawer({ tenantId, open, blog, onClose, onSaved }: {
	tenantId: string; open: boolean; blog?: BlogView; onClose: () => void; onSaved: (blog: BlogView) => void;
}) {
	const { hasPermission } = useAuth();
	const { message } = App.useApp();
	const size = useResponsiveDrawerSize('wide');
	const refresh = useRefreshBlogs();
	const [form] = Form.useForm<EditorValues>();
	const bodyRef = useRef<TextAreaRef>(null);
	const [current, setCurrent] = useState<BlogView | undefined>(blog);
	const [initialValues] = useState<Partial<EditorValues>>(() => blog ? {
		title: blog.title, summary: blog.summary ?? undefined, categoryId: blog.category?.id, coverMediaId: blog.coverMediaId ?? undefined,
		visibility: blog.visibility, tags: blog.tags.map(t => t.name), body: docToText(blog.body),
	} : { visibility: 'COMPANY', body: '' });
	const [busy, setBusy] = useState(false);
	const [uploading, setUploading] = useState(false);
	const body = Form.useWatch('body', form) ?? '';
	const canPublish = hasPermission(PERMISSIONS.BLOG_PUBLISH);
	const published = current?.status === 'PUBLISHED';

	/** Lưu (tạo hoặc cập nhật) rồi tùy chọn gửi duyệt/xuất bản. */
	async function save(next?: 'submit' | 'publish') {
		const values = await form.validateFields();
		setBusy(true);
		try {
			let saved = current ? await blogApi.update(tenantId, current.id, toRequest(values)) : await blogApi.create(tenantId, toRequest(values));
			setCurrent(saved);
			if (next === 'submit') saved = await blogApi.submit(tenantId, saved.id);
			if (next === 'publish') saved = await blogApi.publish(tenantId, saved.id);
			message.success(next === 'submit' ? 'Đã lưu và gửi duyệt' : next === 'publish' ? 'Đã lưu và xuất bản' : current ? 'Đã lưu thay đổi' : 'Đã lưu bản nháp — giờ có thể tải ảnh lên');
			await refresh();
			if (next || published) onSaved(saved);
		} catch (e) {
			// Sửa (kể cả đổi chế độ hiển thị) bài đã xuất bản cần BLOG_PUBLISH.
			message.error(isAxiosError(e) && e.response?.status === 403 && current?.status === 'PUBLISHED' ? 'Bạn không có quyền sửa bài đã xuất bản' : getApiErrorMessage(e));
		} finally { setBusy(false); }
	}

	function upload(file: File) {
		const problem = mediaProblem(file, true);
		if (problem) { message.error(problem); return false; }
		setUploading(true);
		blogApi.addMedia(tenantId, current!.id, file)
			.then(async media => {
				message.success('Đã tải ảnh lên');
				setCurrent(c => c && { ...c, media: [...c.media, media] });
				if (!form.getFieldValue('coverMediaId')) form.setFieldValue('coverMediaId', media.id);
			})
			.catch(e => message.error(getApiErrorMessage(e)))
			.finally(() => setUploading(false));
		return false;
	}

	/** Chèn ảnh thành một khối riêng tại vị trí con trỏ. */
	function insertImage(mediaId: string, name: string) {
		const el = bodyRef.current?.resizableTextArea?.textArea;
		const text: string = form.getFieldValue('body') ?? '';
		const at = el ? el.selectionStart : text.length;
		const block = `\n\n![${name.replace(/[[\]]/g, '')}](media:${mediaId})\n\n`;
		form.setFieldValue('body', `${text.slice(0, at)}${block}${text.slice(at)}`.replace(/^\n+/, ''));
	}

	const media = current?.media ?? [];
	const syntax = <Table size="small" pagination={false} rowKey={r => r[0]} dataSource={[...BLOG_SYNTAX_HELP]} style={{ maxWidth: 460 }}
		columns={[{ title: 'Gõ', render: (_, r) => <Typography.Text code>{r[0]}</Typography.Text> }, { title: 'Kết quả', render: (_, r) => r[1] }]} />;

	const footer = <Flex justify="flex-end" gap={8} wrap>
		<Button onClick={onClose}>Đóng</Button>
		{published
			? <Button type="primary" loading={busy} onClick={() => save()}>Lưu thay đổi</Button>
			: <>
				<Button loading={busy} onClick={() => save()}>Lưu nháp</Button>
				<Button type={canPublish ? 'default' : 'primary'} loading={busy} onClick={() => save('submit')}>Lưu & gửi duyệt</Button>
				{canPublish && <Button type="primary" loading={busy} onClick={() => save('publish')}>Lưu & xuất bản</Button>}
			</>}
	</Flex>;

	return <Drawer open={open} onClose={onClose} size={size} destroyOnHidden footer={footer}
		title={current ? `Sửa blog: ${current.title}` : 'Viết blog mới'}>
		{published && <Alert type="warning" showIcon style={{ marginBottom: 16 }} title="Bài đang xuất bản" description="Thay đổi hiển thị ngay với người đọc và được lưu thành phiên bản mới. Đường dẫn (slug) giữ nguyên." />}
		{current?.status === 'REJECTED' && <Alert type="info" showIcon style={{ marginBottom: 16 }} title="Bài bị từ chối" description={`${current.lastReview?.comment ? `Lý do: ${current.lastReview.comment}. ` : ''}Lưu thay đổi sẽ đưa bài về bản nháp.`} />}
		<Form form={form} layout="vertical" initialValues={initialValues}>
			<Row gutter={16}>
				<Col xs={24} lg={16}>
					<Form.Item name="title" label="Tiêu đề" rules={[{ required: true, whitespace: true, message: 'Nhập tiêu đề' }]}><Input maxLength={255} showCount size="large" /></Form.Item>
					<Form.Item name="summary" label="Tóm tắt" extra="Hiện ở danh sách blog và dùng cho tìm kiếm."><Input.TextArea rows={2} maxLength={500} showCount /></Form.Item>
					<Form.Item label={<Space>Nội dung<Popover title="Cú pháp định dạng" content={syntax}><QuestionCircleOutlined style={{ color: COLORS.text.muted }} /></Popover></Space>} required>
						<Tabs size="small" items={[
							{ key: 'write', label: 'Soạn', children: <Form.Item name="body" noStyle rules={[{ required: true, whitespace: true, message: 'Nhập nội dung' }]}>
								<Input.TextArea ref={bodyRef} autoSize={{ minRows: 14, maxRows: 32 }} style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}
									placeholder={'# Tiêu đề mục\n\nĐoạn văn với **chữ đậm** và [liên kết](https://...).\n\n- Ý thứ nhất\n- Ý thứ hai'} />
							</Form.Item> },
							{ key: 'preview', label: 'Xem trước', children: <div className="blog-body" style={{ minHeight: 200, border: `1px solid ${COLORS.border.default}`, borderRadius: COLORS.radius.md, padding: 16 }}>
								<DocPreview doc={textToDoc(body)} tenantId={tenantId} blogId={current?.id} />
							</div> },
						]} />
					</Form.Item>
				</Col>
				<Col xs={24} lg={8}>
					<Form.Item name="categoryId" label="Chuyên mục"><CategorySelect tenantId={tenantId} current={current?.category} /></Form.Item>
					<Form.Item name="tags" label="Tag"><TagSelect tenantId={tenantId} /></Form.Item>
					<BlogVisibilityField />
					<Typography.Text strong>Ảnh ({media.length}/{BLOG_MAX_MEDIA})</Typography.Text>
					{!current ? <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>Lưu nháp trước để tải ảnh bìa và ảnh minh họa.</Typography.Paragraph> : <>
						<Upload showUploadList={false} accept="image/*" multiple beforeUpload={upload} disabled={media.length >= BLOG_MAX_MEDIA}>
							<Button icon={<PictureOutlined />} loading={uploading} disabled={media.length >= BLOG_MAX_MEDIA} style={{ margin: '8px 0' }}>Tải ảnh lên</Button>
						</Upload>
						<Form.Item name="coverMediaId" label="Ảnh bìa" style={{ marginBottom: 8 }}>
							<Select allowClear placeholder="Không có ảnh bìa" options={media.map(m => ({ value: m.id, label: m.fileName }))} />
						</Form.Item>
						<Form.Item noStyle shouldUpdate={(a, b) => a.coverMediaId !== b.coverMediaId}>
							{({ getFieldValue }) => getFieldValue('coverMediaId') && <BlogCover tenantId={tenantId} blogId={current.id} mediaId={getFieldValue('coverMediaId')} height={120} />}
						</Form.Item>
						<Flex vertical gap={4} style={{ marginTop: 8 }}>
							{media.map(m => <Flex key={m.id} justify="space-between" align="center" gap={8}>
								<Typography.Text ellipsis style={{ fontSize: 13 }}>{m.fileName}</Typography.Text>
								<Button size="small" type="link" onClick={() => insertImage(m.id, m.fileName)}>Chèn vào nội dung</Button>
							</Flex>)}
						</Flex>
					</>}
				</Col>
			</Row>
		</Form>
	</Drawer>;
}

const MARK_TAG: Record<string, (children: ReactNode) => ReactNode> = {
	bold: c => <strong>{c}</strong>, italic: c => <em>{c}</em>, underline: c => <u>{c}</u>, strike: c => <s>{c}</s>, code: c => <code>{c}</code>,
};

/** Xem trước nội dung bằng React (không dùng HTML) theo cùng cấu trúc mà server sẽ sinh. */
function DocPreview({ doc, tenantId, blogId }: { doc: DocNode; tenantId: string; blogId?: string }) {
	const render = (nodes: DocNode[] = []): ReactNode => nodes.map((n, i) => <Fragment key={i}>{node(n)}</Fragment>);
	const node = (n: DocNode): ReactNode => {
		switch (n.type) {
			case 'text': return (n.marks ?? []).reduce<ReactNode>((acc, m) => m.type === 'link'
				? <a href={String(m.attrs?.href)} target="_blank" rel="noopener noreferrer nofollow">{acc}</a> : MARK_TAG[m.type]?.(acc) ?? acc, n.text);
			case 'paragraph': return <p>{render(n.content)}</p>;
			case 'heading': { const H = `h${Math.min(6, Math.max(1, Number(n.attrs?.level ?? 2)))}` as 'h1'; return <H>{render(n.content)}</H>; }
			case 'blockquote': return <blockquote>{render(n.content)}</blockquote>;
			case 'bulletList': return <ul>{render(n.content)}</ul>;
			case 'orderedList': return <ol start={Number(n.attrs?.start ?? 1)}>{render(n.content)}</ol>;
			case 'listItem': return <li>{render(n.content)}</li>;
			case 'codeBlock': return <pre><code>{render(n.content)}</code></pre>;
			case 'hardBreak': return <br />;
			case 'horizontalRule': return <hr />;
			case 'image': return blogId ? <PreviewImage tenantId={tenantId} blogId={blogId} mediaId={String(n.attrs?.mediaId)} alt={String(n.attrs?.alt ?? '')} /> : null;
			default: return null;
		}
	};
	return <>{render(doc.content)}</>;
}

function PreviewImage({ tenantId, blogId, mediaId, alt }: { tenantId: string; blogId: string; mediaId: string; alt: string }) {
	const link = useQuery({ queryKey: ['blog-media-url', blogId, mediaId], queryFn: () => blogApi.mediaUrl(tenantId, blogId, mediaId), staleTime: 8 * 60_000, gcTime: 8 * 60_000, retry: false });
	return link.data ? <img src={link.data.url} alt={alt} /> : <Typography.Text type="secondary">[Ảnh: {alt || mediaId}]</Typography.Text>;
}
