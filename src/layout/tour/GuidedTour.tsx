import { Tour, Typography, type TourProps } from 'antd';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import type { TourStepDef, TourTarget } from './tourSteps';

/**
 * Hiển thị một tour (tour giới thiệu chung hoặc tour của một page) từ danh sách bước khai báo trong `tourSteps.ts`.
 * Bước trỏ vào phần tử không hiển thị (thiếu quyền, page không có khu vực đó) thì tự bỏ qua.
 */

function isVisible(el: HTMLElement) {
	const rect = el.getBoundingClientRect();
	return rect.width > 0 && rect.height > 0;
}

function resolveTarget(target: TourTarget): HTMLElement | null {
	if (typeof target === 'string' || 'anchor' in target) {
		for (const id of typeof target === 'string' ? [target] : target.anchor) {
			const el = document.querySelector<HTMLElement>(`[data-tour="${id}"]`);
			// Nhãn của nhóm/mục menu nằm trong hàng menu: trỏ vào cả hàng cho dễ nhìn.
			const row = el?.closest<HTMLElement>('.ant-menu-submenu-title, .ant-menu-item') ?? el;
			if (row && isVisible(row)) return row;
		}
		return null;
	}
	// Bộ chọn CSS chỉ tìm trong vùng nội dung của page đang mở.
	const scope = document.querySelector<HTMLElement>('[data-tour="page-content"]') ?? document.body;
	const el = scope.querySelector<HTMLElement>(target.selector);
	const box = el && target.closest ? el.closest<HTMLElement>(target.closest) ?? el : el;
	return box && isVisible(box) ? box : null;
}

function StepBody({ def }: { def: TourStepDef }) {
	return (
		<>
			<Typography.Paragraph style={{ marginBottom: def.links ? 8 : 0 }}>{def.body}</Typography.Paragraph>
			{def.links && (
				<div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
					{def.links.map((l) => <Link key={l.to} to={l.to}>{l.label} →</Link>)}
				</div>
			)}
		</>
	);
}

/** Chỉ render khi đang mở: mỗi lần mở là một lần mount mới, bắt đầu lại từ bước đầu và tính lại các bước hiển thị. */
export function GuidedTour({ steps: defs, onClose }: { steps: TourStepDef[]; onClose: () => void }) {
	const [current, setCurrent] = useState(0);

	const steps = useMemo<TourProps['steps']>(() => defs
		.filter((def) => !def.target || resolveTarget(def.target))
		.map((def) => ({
			title: def.title,
			description: <StepBody def={def} />,
			target: def.target ? () => resolveTarget(def.target!) as HTMLElement : undefined,
			placement: def.placement,
		})), [defs]);

	return (
		<Tour
			open={(steps?.length ?? 0) > 0}
			current={current}
			onChange={setCurrent}
			onClose={onClose}
			onFinish={onClose}
			steps={steps}
			indicatorsRender={(cur, total) => <span>{cur + 1}/{total}</span>}
		/>
	);
}
