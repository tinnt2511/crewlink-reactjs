import { CloseOutlined, FileOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Flex, Image, Skeleton, Tooltip, Typography } from 'antd';
import { useEffect, useRef } from 'react';

import { getApiErrorMessage } from '../../api/errors';
import { blogApi, postApi, publicBlogApi, type FileLink, type PostMediaView } from '../../api/postApi';
import { COLORS } from '../../theme/colors';
import { formatBytes } from '../chat/chatFormat';

/** URL ký sống 10 phút: giữ 8 phút trong cache rồi xin lại, không lưu lâu. */
const SIGNED_URL_STALE = 8 * 60_000;

function useSignedUrl(key: unknown[], fetcher: () => Promise<FileLink>, enabled = true) {
	return useQuery({ queryKey: key, queryFn: fetcher, staleTime: SIGNED_URL_STALE, gcTime: SIGNED_URL_STALE, enabled, retry: false });
}

function PostImage({ tenantId, postId, media, size }: { tenantId: string; postId: string; media: PostMediaView; size: number }) {
	const link = useSignedUrl(['post-media-url', postId, media.id], () => postApi.mediaUrl(tenantId, postId, media.id));
	if (!link.data) return <Skeleton.Image active={link.isLoading} style={{ width: size, height: size }} />;
	return <Image src={link.data.url} alt={media.fileName} width={size} height={size} style={{ objectFit: 'cover', borderRadius: COLORS.radius.md }} />;
}

/** Ảnh hiện dạng lưới có xem phóng to, tệp khác hiện thành dòng bấm để mở; `onRemove` cho tác giả gỡ tệp. */
export function PostMediaList({ tenantId, postId, media, onRemove }: { tenantId: string; postId: string; media: PostMediaView[]; onRemove?: (media: PostMediaView) => void }) {
	const { message } = App.useApp();
	if (!media.length) return null;
	const images = media.filter(m => m.kind === 'IMAGE');
	const files = media.filter(m => m.kind === 'FILE');
	const size = images.length === 1 ? 320 : 150;
	async function open(m: PostMediaView) {
		try { window.open((await postApi.mediaUrl(tenantId, postId, m.id)).url, '_blank', 'noopener,noreferrer'); }
		catch (e) { message.error(getApiErrorMessage(e)); }
	}
	const remove = (m: PostMediaView) => onRemove && <Tooltip title="Gỡ tệp"><Button size="small" shape="circle" icon={<CloseOutlined />} onClick={() => onRemove(m)}
		style={{ position: 'absolute', top: 4, right: 4, zIndex: 1 }} /></Tooltip>;
	return <Flex vertical gap={8} style={{ marginTop: 12 }}>
		{images.length > 0 && <Image.PreviewGroup><Flex gap={8} wrap>
			{images.map(m => <div key={m.id} style={{ position: 'relative' }}>{remove(m)}<PostImage tenantId={tenantId} postId={postId} media={m} size={size} /></div>)}
		</Flex></Image.PreviewGroup>}
		{files.map(m => <Flex key={m.id} align="center" gap={8} style={{ position: 'relative', border: `1px solid ${COLORS.border.default}`, borderRadius: COLORS.radius.md, padding: '8px 40px 8px 12px', maxWidth: 480 }}>
			<FileOutlined style={{ color: COLORS.primary.main, fontSize: 18 }} />
			<Button type="link" style={{ padding: 0, height: 'auto', textAlign: 'left', whiteSpace: 'normal' }} onClick={() => open(m)}>{m.fileName}</Button>
			<Typography.Text type="secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{formatBytes(m.sizeBytes)}</Typography.Text>
			{remove(m)}
		</Flex>)}
	</Flex>;
}

/** Ảnh blog lấy URL ký qua API nội bộ, hoặc qua API công khai (`publicView`) khi người đọc không đăng nhập. */
const blogMediaUrl = (publicView?: boolean) => publicView ? publicBlogApi.mediaUrl : blogApi.mediaUrl;

export function BlogCover({ tenantId, blogId, mediaId, height = 160, publicView }: { tenantId: string; blogId: string; mediaId: string | null; height?: number; publicView?: boolean }) {
	const link = useSignedUrl(['blog-media-url', !!publicView, blogId, mediaId], () => blogMediaUrl(publicView)(tenantId, blogId, mediaId!), !!mediaId);
	// Link ký hết hạn sau 10 phút: ảnh lỗi (trang mở lâu) thì xin link mới, chỉ một lần để ảnh hỏng thật không lặp vô hạn.
	const retried = useRef(false);
	if (!mediaId) return null;
	if (!link.data) return <Skeleton.Image active={link.isLoading} style={{ width: '100%', height }} />;
	return <img src={link.data.url} alt="" onError={() => { if (!retried.current) { retried.current = true; void link.refetch(); } }} style={{ width: '100%', height, objectFit: 'cover', display: 'block', borderRadius: COLORS.radius.md }} />;
}

/**
 * HTML do server sinh từ JSON theo danh sách trắng và đã escape nên render trực tiếp được; ảnh nhúng là
 * `<img data-media-id>` không có src, đổi sang URL ký sau khi gắn vào DOM.
 */
export function BlogHtml({ tenantId, blogId, html, publicView }: { tenantId: string; blogId: string; html: string; publicView?: boolean }) {
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		let cancelled = false;
		ref.current?.querySelectorAll<HTMLImageElement>('img[data-media-id]').forEach(img => {
			const mediaId = img.dataset.mediaId!;
			const load = () => blogMediaUrl(publicView)(tenantId, blogId, mediaId).then(link => { if (!cancelled) img.src = link.url; })
				.catch(() => { if (!cancelled) img.alt = `${img.alt} (không tải được ảnh)`; });
			// Link ký hết hạn sau 10 phút: ảnh lỗi khi tải lại (trang mở lâu) thì xin link mới một lần.
			let retried = false;
			img.onerror = () => { if (!retried && !cancelled) { retried = true; void load(); } };
			void load();
		});
		return () => { cancelled = true; };
	}, [tenantId, blogId, html, publicView]);
	return <div ref={ref} className="blog-body" dangerouslySetInnerHTML={{ __html: html }} />;
}
