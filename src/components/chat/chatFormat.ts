import dayjs from 'dayjs';

import { FILE_EXTENSIONS, IMAGE_EXTENSIONS, MAX_ATTACHMENT_BYTES, type MessageView } from '../../api/chatApi';

/** Giờ trong ngày hôm nay, ngày/tháng trong năm nay, đủ ngày/tháng/năm cho năm khác. */
export function formatChatTime(iso: string | null | undefined): string {
	if (!iso) return '';
	const t = dayjs(iso);
	const now = dayjs();
	if (t.isSame(now, 'day')) return t.format('HH:mm');
	if (t.isSame(now, 'year')) return t.format('DD/MM');
	return t.format('DD/MM/YYYY');
}

export function formatDayDivider(iso: string): string {
	const t = dayjs(iso);
	const now = dayjs();
	if (t.isSame(now, 'day')) return 'Hôm nay';
	if (t.isSame(now.subtract(1, 'day'), 'day')) return 'Hôm qua';
	return t.format('DD/MM/YYYY');
}

export function initials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return '?';
	const last = parts[parts.length - 1][0];
	return parts.length > 1 ? `${parts[0][0]}${last}`.toUpperCase() : last.toUpperCase();
}

export function messagePreview(message: MessageView | null, meId: string | undefined): string {
	if (!message) return '';
	const body = message.recalled ? 'Tin nhắn đã bị thu hồi' : messageText(message).replace(/\s+/g, ' ');
	return message.senderId === meId ? `Bạn: ${body}` : body;
}

/** Nội dung tin để xem trước/thông báo: ảnh/tệp không kèm chú thích thì mô tả tệp thay vì chuỗi rỗng. */
export function messageText(message: MessageView): string {
	const content = message.content ?? '';
	if (content.trim() || !message.attachment) return content;
	return message.type === 'IMAGE' ? '📷 Ảnh' : `📎 ${message.attachment.fileName}`;
}

export function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
	return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Cùng danh sách trắng với backend; trả lý do từ chối hoặc null nếu gửi được. */
export function attachmentProblem(file: File): string | null {
	const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';
	if (![...IMAGE_EXTENSIONS, ...FILE_EXTENSIONS].includes(ext)) {
		return `Không hỗ trợ tệp .${ext || '?'} — chỉ gửi được ảnh, PDF, Word, Excel, PowerPoint, TXT, CSV, ZIP`;
	}
	if (file.size === 0) return 'Tệp rỗng';
	if (file.size > MAX_ATTACHMENT_BYTES) return `Tệp ${formatBytes(file.size)} vượt giới hạn 10 MB`;
	return null;
}

export function isImageFile(file: File): boolean {
	return IMAGE_EXTENSIONS.includes(file.name.split('.').pop()?.toLowerCase() ?? '');
}

/**
 * Id tin là UUIDv7 (bắt đầu bằng mốc thời gian) nên so chuỗi cho ra thứ tự gửi;
 * chỉ dùng khi không tìm được vị trí tin trong danh sách đã tải.
 */
export function isAtOrBefore(messageId: string, readUpToId: string, loadedIds: string[]): boolean {
	const readIdx = loadedIds.indexOf(readUpToId);
	const msgIdx = loadedIds.indexOf(messageId);
	if (readIdx >= 0 && msgIdx >= 0) return msgIdx <= readIdx;
	return messageId <= readUpToId;
}
