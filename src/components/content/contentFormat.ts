import dayjs from 'dayjs';

import { FILE_EXTENSIONS, IMAGE_EXTENSIONS, MEDIA_MAX_BYTES, type AuthorView } from '../../api/postApi';
import { formatBytes } from '../chat/chatFormat';

/** "Vừa xong", "x phút/giờ trước" trong ngày; ngày cũ hơn hiện ngày giờ đầy đủ. */
export function formatContentTime(iso: string | null | undefined): string {
	if (!iso) return '';
	const t = dayjs(iso);
	const minutes = dayjs().diff(t, 'minute');
	if (minutes < 1) return 'Vừa xong';
	if (minutes < 60) return `${minutes} phút trước`;
	if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} giờ trước`;
	return t.isSame(dayjs(), 'year') ? t.format('DD/MM HH:mm') : t.format('DD/MM/YYYY HH:mm');
}

const MENTION = /@\[([0-9a-fA-F-]{36})\]/g;

export type ContentPart = { text: string } | { mention: AuthorView };

/** Tách nội dung post thành chữ và mention `@[userId]`; mention không có trong danh sách hiện "@Người dùng". */
export function splitMentions(content: string, mentions: AuthorView[]): ContentPart[] {
	const byId = new Map(mentions.map(m => [m.id, m]));
	const parts: ContentPart[] = [];
	let last = 0;
	for (const m of content.matchAll(MENTION)) {
		if (m.index > last) parts.push({ text: content.slice(last, m.index) });
		parts.push({ mention: byId.get(m[1]) ?? { id: m[1], fullName: 'Người dùng', avatarUrl: null } });
		last = m.index + m[0].length;
	}
	if (last < content.length) parts.push({ text: content.slice(last) });
	return parts;
}

export function mentionedUserIds(content: string): string[] {
	return [...new Set([...content.matchAll(MENTION)].map(m => m[1]))];
}

/**
 * Ô soạn hiện mention dạng `@Họ Tên` cho dễ đọc; trước khi gửi đổi sang `@[userId]` theo những người đã chọn từ
 * gợi ý (tên dài thay trước để "@Nguyễn Văn An" không bị "@Nguyễn Văn A" ăn mất). Chữ `@...` không chọn từ gợi ý giữ nguyên.
 */
export function namesToMentions(text: string, userIdOfName: Record<string, string>): string {
	return Object.entries(userIdOfName).sort((a, b) => b[0].length - a[0].length)
		.reduce((acc, [name, id]) => acc.split(`@${name}`).join(`@[${id}]`), text);
}

/** Đổi `@[userId]` của bài cũ về `@Họ Tên` để sửa. */
export function mentionsToNames(text: string, mentions: AuthorView[]): string {
	const names = new Map(mentions.map(m => [m.id, m.fullName]));
	return text.replace(MENTION, (raw, id: string) => names.has(id) ? `@${names.get(id)}` : raw);
}

const extension = (name: string) => name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
export const isImageName = (name: string) => IMAGE_EXTENSIONS.includes(extension(name));

/** Cùng danh sách trắng với backend; trả lý do từ chối hoặc null nếu tải lên được. */
export function mediaProblem(file: File, imagesOnly: boolean): string | null {
	const ext = extension(file.name);
	const allowed = imagesOnly ? IMAGE_EXTENSIONS : [...IMAGE_EXTENSIONS, ...FILE_EXTENSIONS];
	if (!allowed.includes(ext)) {
		return imagesOnly ? `Chỉ nhận ảnh jpg, png, gif, webp (tệp .${ext || '?'})` : `Không hỗ trợ tệp .${ext || '?'} — chỉ nhận ảnh, PDF, Word, Excel, PowerPoint, TXT, CSV, ZIP`;
	}
	if (file.size === 0) return 'Tệp rỗng';
	if (file.size > MEDIA_MAX_BYTES) return `Tệp ${formatBytes(file.size)} vượt giới hạn 10 MB`;
	return null;
}
