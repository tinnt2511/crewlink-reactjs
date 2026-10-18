import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface PageMeta { title: string; description?: string }
interface PageHeaderState { meta: PageMeta | null; setMeta: (meta: PageMeta | null) => void; slot: HTMLElement | null; setSlot: (el: HTMLElement | null) => void }

const PageHeaderContext = createContext<PageHeaderState | null>(null);

/** Cung cấp tiêu đề/mô tả và chỗ đặt nút hành động cho thanh trên cùng của layout. */
export function PageHeaderProvider({ children }: { children: ReactNode }) {
	const [meta, setMeta] = useState<PageMeta | null>(null);
	const [slot, setSlot] = useState<HTMLElement | null>(null);
	const value = useMemo(() => ({ meta, setMeta, slot, setSlot }), [meta, slot]);
	return <PageHeaderContext.Provider value={value}>{children}</PageHeaderContext.Provider>;
}

export function usePageHeaderState() {
	const ctx = useContext(PageHeaderContext);
	if (!ctx) throw new Error('usePageHeaderState phải nằm trong PageHeaderProvider');
	return ctx;
}

/**
 * Mỗi page khai báo tiêu đề, mô tả và nút hành động (ví dụ "Thêm ..."); layout hiển thị chúng ở thanh trên cùng:
 * tiêu đề và mô tả bên trái, hành động bên phải. Page không tự vẽ tiêu đề trong nội dung nữa.
 */
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
	const { setMeta, slot } = usePageHeaderState();
	useEffect(() => { setMeta({ title, description }); return () => setMeta(null); }, [title, description, setMeta]);
	return actions && slot ? createPortal(actions, slot) : null;
}
