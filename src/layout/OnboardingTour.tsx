import { Tour, Typography, type TourProps } from 'antd';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

/**
 * Tour làm quen cho quản trị viên mới: dẫn qua menu theo thứ tự thiết lập hệ thống
 * (tổ chức → nhân sự → tài khoản & phân quyền → chấm công → lương) rồi tới các chỗ trợ giúp.
 * Mỗi bước trỏ vào phần tử gắn `tourAnchor(...)` trong AppLayout; bước nào tài khoản không có quyền
 * (phần tử không hiển thị) thì tự bỏ qua.
 */

function findAnchor(id: string): HTMLElement | null {
	const el = document.querySelector<HTMLElement>(`[data-tour="${id}"]`);
	if (!el) return null;
	// Nhãn của nhóm/mục menu nằm trong hàng menu: trỏ vào cả hàng cho dễ nhìn.
	return el.closest<HTMLElement>('.ant-menu-submenu-title, .ant-menu-item') ?? el;
}

interface StepDef { anchor?: string; title: string; body: ReactNode; links?: { to: string; label: string }[] }

const STEP_DEFS: StepDef[] = [
	{
		title: 'Chào mừng bạn đến với CrewLink',
		body: 'Vài bước ngắn sau giới thiệu thứ tự nên làm khi thiết lập hệ thống lần đầu: khai báo tổ chức, thêm nhân viên, cấp tài khoản, rồi cấu hình chấm công và lương. Bạn có thể bấm vào các liên kết trong từng bước để mở trang đó, tour vẫn tiếp tục.',
	},
	{
		anchor: 'company-select',
		title: 'Công ty đang thao tác',
		body: 'Hệ thống có nhiều công ty. Chọn công ty ở đây trước: chấm công, phép, phê duyệt và lương đều làm việc theo công ty đang chọn.',
	},
	{
		anchor: 'g-org',
		title: 'Bước 1 · Khai báo tổ chức',
		body: 'Bắt đầu với công ty và pháp nhân, sau đó dựng cơ cấu phòng ban, cuối cùng thêm địa điểm và công trình (có vùng định vị dùng cho chấm công GPS).',
		links: [
			{ to: '/organizations/tenants', label: 'Công ty & pháp nhân' },
			{ to: '/organizations/structure', label: 'Cơ cấu tổ chức' },
			{ to: '/organizations/worksites', label: 'Địa điểm & công trình' },
		],
	},
	{
		anchor: 'g-hr',
		title: 'Bước 2 · Thêm nhân sự',
		body: 'Tạo vị trí và cấp bậc, rồi thêm hồ sơ nhân viên và hợp đồng. Điều động dùng khi chuyển nhân viên giữa đơn vị hoặc công trình.',
		links: [
			{ to: '/employees/positions', label: 'Vị trí & cấp bậc' },
			{ to: '/employees', label: 'Hồ sơ nhân viên' },
		],
	},
	{
		anchor: 'g-sys',
		title: 'Bước 3 · Tài khoản & phân quyền',
		body: 'Cấp tài khoản đăng nhập cho nhân viên và gán quyền phù hợp. Danh mục & pháp lý chứa các tham số dùng chung như mức lương tối thiểu, tỷ lệ bảo hiểm.',
		links: [
			{ to: '/iam/admin', label: 'Tài khoản & phân quyền' },
			{ to: '/catalog', label: 'Danh mục & pháp lý' },
		],
	},
	{
		anchor: 'g-time',
		title: 'Bước 4 · Chấm công & phép',
		body: 'Xếp lịch ca, theo dõi chấm công, duyệt đơn phép và các luồng phê duyệt khác.',
	},
	{
		anchor: 'g-pay',
		title: 'Bước 5 · Lương & báo cáo',
		body: 'Khai báo mức lương, chạy bảng lương hằng kỳ và xem báo cáo nhân sự, lương.',
	},
	{
		anchor: 'wiki',
		title: 'Cần hướng dẫn chi tiết?',
		body: 'Mục Hướng dẫn mô tả nghiệp vụ và cách dùng từng trang. Ở mỗi trang, biểu tượng dấu hỏi cạnh tiêu đề mở thẳng hướng dẫn của trang đó.',
	},
	{
		anchor: 'account-menu',
		title: 'Xem lại hướng dẫn này',
		body: 'Mở menu tài khoản và chọn "Hướng dẫn nhanh" để chạy lại tour bất cứ lúc nào.',
	},
];

function StepBody({ def }: { def: StepDef }) {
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

/** Chỉ render khi đang mở: mỗi lần mở là một lần mount mới, bắt đầu lại từ bước đầu. */
export function OnboardingTour({ onClose }: { onClose: () => void }) {
	const [current, setCurrent] = useState(0);

	// Chỉ giữ bước có phần tử đang hiển thị (theo quyền và cấu hình), tính lại mỗi lần mở.
	const steps = useMemo<TourProps['steps']>(() => {
		return STEP_DEFS
			.filter((def) => !def.anchor || findAnchor(def.anchor))
			.map((def) => ({
				title: def.title,
				description: <StepBody def={def} />,
				target: def.anchor ? () => findAnchor(def.anchor!) as HTMLElement : undefined,
				placement: def.anchor === 'account-menu' ? 'bottomRight' as const : def.anchor ? 'right' as const : undefined,
			}));
	}, []);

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
