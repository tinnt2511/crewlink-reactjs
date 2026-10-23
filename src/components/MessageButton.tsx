import { App, Button } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { chatApi } from '../api/chatApi';
import { getApiErrorMessage } from '../api/errors';

/** Mở (hoặc tạo) hội thoại 1-1 với một tài khoản rồi chuyển sang trang Tin nhắn. */
export function MessageButton({ userId, size, children = 'Nhắn tin' }: { userId?: string | null; size?: 'small' | 'middle'; children?: React.ReactNode }) {
	const { message } = App.useApp();
	const navigate = useNavigate();
	const [busy, setBusy] = useState(false);
	if (!userId) return null;
	async function open() {
		setBusy(true);
		try { navigate(`/chat/${(await chatApi.openConversation(userId!)).id}`); }
		catch (e) { message.error(getApiErrorMessage(e, 'Không mở được hội thoại')); } finally { setBusy(false); }
	}
	return <Button size={size} loading={busy} onClick={open}>{children}</Button>;
}
