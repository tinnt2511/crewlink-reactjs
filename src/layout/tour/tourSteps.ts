/**
 * Nội dung các tour hướng dẫn.
 * - `MAIN_TOUR`: tour giới thiệu chung, đi qua menu theo thứ tự thiết lập hệ thống.
 * - `PAGE_TOURS`: tour riêng của từng page, khóa theo đường dẫn route.
 * Mỗi bước trỏ vào phần tử có `data-tour` (khai báo bằng `tourAnchor(...)`) hoặc một bộ chọn CSS trong vùng nội dung page;
 * bước không có `target` hiện ở giữa màn hình. Bước nào không tìm được phần tử đang hiển thị thì tự bỏ qua.
 */

export type TourTarget =
	| string
	/** Thử lần lượt các điểm neo, dùng cái đầu tiên đang hiển thị. */
	| { anchor: string[] }
	/** Bộ chọn CSS trong vùng nội dung page; `closest` mở rộng ra khung bao quanh. */
	| { selector: string; closest?: string };

export interface TourStepDef {
	target?: TourTarget;
	title: string;
	body: string;
	links?: { to: string; label: string }[];
	placement?: 'top' | 'bottom' | 'left' | 'right' | 'bottomLeft' | 'bottomRight';
}

const menu = (anchor: string | string[]): Pick<TourStepDef, 'target' | 'placement'> => ({
	target: { anchor: Array.isArray(anchor) ? anchor : [anchor] },
	placement: 'right',
});

export const MAIN_TOUR: TourStepDef[] = [
	{
		title: 'Chào mừng bạn đến với CrewLink',
		body: 'Vài bước ngắn sau giới thiệu các khu vực của hệ thống và thứ tự nên làm khi thiết lập lần đầu: khai báo tổ chức, thêm nhân viên, cấp tài khoản, rồi cấu hình chấm công và lương. Bấm vào liên kết trong từng bước để mở trang đó, tour vẫn tiếp tục.',
	},
	{
		...menu('company-select'),
		title: 'Công ty đang thao tác',
		body: 'Hệ thống có nhiều công ty. Chọn công ty ở đây trước: chấm công, phép, phê duyệt và lương đều làm việc theo công ty đang chọn.',
	},
	{
		...menu('m-dashboard'),
		title: 'Tổng quan',
		body: 'Trang đầu sau khi đăng nhập: số đơn vị, công trình, nhân sự và các việc cần xử lý hôm nay theo quyền của bạn.',
	},
	{
		...menu('g-org'),
		title: 'Bước 1 · Khai báo tổ chức',
		body: 'Bắt đầu với công ty và pháp nhân, sau đó dựng cơ cấu phòng ban, cuối cùng thêm địa điểm và công trình (có vùng định vị dùng cho chấm công GPS).',
		links: [
			{ to: '/organizations/tenants', label: 'Công ty & pháp nhân' },
			{ to: '/organizations/structure', label: 'Cơ cấu tổ chức' },
			{ to: '/organizations/worksites', label: 'Địa điểm & công trình' },
		],
	},
	{
		...menu('g-hr'),
		title: 'Bước 2 · Thêm nhân sự',
		body: 'Tạo cấp bậc và vị trí, rồi thêm hồ sơ nhân viên và hợp đồng. Điều động dùng khi chuyển nhân viên giữa đơn vị hoặc công trình; Hồ sơ công ty và Chính sách lưu tài liệu nội bộ.',
		links: [
			{ to: '/employees/positions', label: 'Vị trí & cấp bậc' },
			{ to: '/employees', label: 'Hồ sơ nhân viên' },
		],
	},
	{
		...menu('g-sys'),
		title: 'Bước 3 · Tài khoản & phân quyền',
		body: 'Cấp tài khoản đăng nhập cho nhân viên và gán vai trò. Nhóm Hệ thống còn có danh mục & pháp lý (tham số dùng chung như lương tối thiểu, tỷ lệ bảo hiểm), tích hợp dữ liệu, kho tệp, nhật ký thay đổi và job định kỳ.',
		links: [
			{ to: '/iam/admin', label: 'Tài khoản & phân quyền' },
			{ to: '/catalog', label: 'Danh mục & pháp lý' },
		],
	},
	{
		...menu('g-time'),
		title: 'Bước 4 · Chấm công & phép',
		body: 'Xếp lịch ca và đổi ca, theo dõi chấm công, duyệt đơn phép và các luồng phê duyệt khác.',
	},
	{
		...menu('g-pay'),
		title: 'Bước 5 · Lương & báo cáo',
		body: 'Khai báo mức lương, chạy bảng lương hằng kỳ, gửi phiếu lương và xem báo cáo nhân sự, lương.',
	},
	{
		...menu('g-team'),
		title: 'Đội nhóm',
		body: 'Xem đội của bạn theo sơ đồ báo cáo, lập nhóm làm việc và lên lịch sự kiện cho nhóm.',
	},
	{
		...menu(['m-posts', 'm-blogs']),
		title: 'Bảng tin & Blog',
		body: 'Bảng tin đăng thông báo nội bộ; Blog cho bài viết dài, có thể chia sẻ công khai bằng đường dẫn.',
	},
	{
		...menu('g-blog-admin'),
		title: 'Quản trị blog',
		body: 'Duyệt bài chờ đăng, quản lý bài của bạn và chuyên mục blog.',
	},
	{
		...menu('wiki'),
		title: 'Hướng dẫn chi tiết',
		body: 'Mục Hướng dẫn mô tả nghiệp vụ và cách dùng từng trang.',
	},
	{
		target: 'page-help',
		placement: 'bottom',
		title: 'Hướng dẫn và tour của từng trang',
		body: 'Trên mỗi trang, dấu hỏi cạnh tiêu đề mở hướng dẫn của trang đó; nút la bàn (nếu có) chạy tour giới thiệu các nút và khu vực trong trang.',
	},
	{
		target: 'chat',
		placement: 'bottom',
		title: 'Tin nhắn',
		body: 'Nhắn tin trực tiếp hoặc theo nhóm với đồng nghiệp; số trên biểu tượng là tin chưa đọc.',
	},
	{
		target: 'notifications',
		placement: 'bottom',
		title: 'Thông báo',
		body: 'Thông báo của công ty đang thao tác: đơn chờ duyệt, thay đổi lịch ca, phiếu lương... Bấm vào một thông báo để mở trang liên quan.',
	},
	{
		target: 'account-menu',
		placement: 'bottomRight',
		title: 'Tài khoản của bạn',
		body: 'Xem quyền được cấp, bật thông báo đẩy, đổi mật khẩu và xác thực hai lớp. Chọn "Hướng dẫn nhanh" để chạy lại tour này bất cứ lúc nào.',
	},
];

const actions = (title: string, body: string): TourStepDef => ({ target: 'page-actions', placement: 'bottomRight', title, body });
const inContent = (selector: string, title: string, body: string, closest?: string): TourStepDef => ({ target: { selector, closest }, title, body });

export const PAGE_TOURS: Record<string, TourStepDef[]> = {
	'/organizations/tenants': [
		actions('Thêm công ty', 'Mỗi công ty là một pháp nhân riêng: mã số thuế, địa chỉ, người đại diện. Phần lớn doanh nghiệp chỉ cần một công ty.'),
		inContent('.ant-descriptions', 'Thông tin pháp lý', 'Khi hệ thống chỉ có một công ty, trang hiện thẳng thông tin của công ty đó; bấm "Chỉnh sửa" để cập nhật.'),
		inContent('.ant-table-wrapper', 'Danh sách công ty', 'Khi có nhiều công ty, mỗi dòng là một pháp nhân; chọn công ty đang thao tác ở đầu menu bên trái.'),
	],
	'/organizations/structure': [
		actions('Xem theo ngày và thêm đơn vị', 'Cơ cấu có ngày hiệu lực: chọn ngày để xem cơ cấu tại thời điểm đó (khi xem ngày khác hôm nay, các nút sửa bị khóa). "Thêm Đơn vị" tạo phòng ban, chi nhánh hoặc tổ đội mới.'),
		{ target: 'org-tree', placement: 'right', title: 'Sơ đồ cây', body: 'Đơn vị sắp theo cấp cha – con. Bấm một đơn vị để xem chi tiết bên phải.' },
		{ target: 'org-detail', placement: 'left', title: 'Chi tiết đơn vị', body: 'Mã, tên, đơn vị cha và trưởng đơn vị. "Lịch sử" xem các phiên bản theo ngày hiệu lực; "Tái cơ cấu" đổi đơn vị cha, trưởng đơn vị hoặc tên từ một ngày nhất định mà vẫn giữ lịch sử cũ.' },
	],
	'/organizations/worksites': [
		actions('Thêm địa điểm', 'Khai báo văn phòng, công trường hoặc kho: nhập tọa độ hoặc chọn trên bản đồ, và bán kính vùng định vị (mét). Nhân viên chỉ chấm công GPS được khi đứng trong vùng này.'),
		inContent('.ant-table-wrapper', 'Danh sách địa điểm', 'Các địa điểm của công ty đang chọn, kèm tọa độ và bán kính. Bấm "Chỉnh sửa" ở một dòng để đổi vùng chấm công.'),
	],
	'/employees/positions': [
		inContent('.ant-tabs-nav', 'Cấp bậc trước, vị trí sau', 'Tạo danh mục cấp bậc ở tab thứ hai trước; nút "Thêm vị trí" chỉ bật khi đã có đơn vị tổ chức và cấp bậc.'),
		inContent('.ant-select', 'Lọc theo đơn vị', 'Chỉ xem các vị trí của một đơn vị; để trống để xem tất cả.', '.ant-flex'),
		inContent('.ant-table-wrapper', 'Vị trí & định biên', 'Mỗi vị trí thuộc một đơn vị và một cấp bậc. Cột "Định biên" là số người cần, "Đang giữ" là số người đang làm; nút "Định biên" xem ai đang giữ vị trí.'),
	],
	'/employees': [
		actions('Thêm nhân viên', 'Tạo hồ sơ nhân viên: thông tin cá nhân, công ty, đơn vị và vị trí. Cần khai báo công ty trước.'),
		inContent('.ant-input-search', 'Tìm và lọc', 'Tìm theo tên, mã nhân viên hoặc số điện thoại; lọc theo trạng thái làm việc.', '.ant-flex'),
		inContent('.ant-table-wrapper', 'Danh sách nhân viên', '"Chi tiết" mở hồ sơ đầy đủ (thông tin, gia đình & liên hệ, ngân hàng, lịch sử công tác); "Sửa" cập nhật hồ sơ; "Điều động" chuyển nhân viên sang đơn vị hoặc công trình khác.'),
	],
	'/iam/admin': [
		actions('Tạo tài khoản và vai trò', 'Tạo tài khoản đăng nhập cho nhân viên (chọn theo mã hoặc họ tên) và gán vai trò. "Tạo vai trò" thêm nhóm quyền mới, ví dụ kế toán lương.'),
		inContent('.ant-tabs-nav', 'Hai tab quản lý', '"Tài khoản & vai trò" xem và đổi vai trò từng tài khoản; "Quyền theo vai trò" bật/tắt quyền cho từng vai trò.'),
		inContent('.ant-table-wrapper', 'Danh sách tài khoản', 'Mỗi dòng là một tài khoản, kèm nhân viên được liên kết và vai trò. Menu ở cột Thao tác dùng để quản lý vai trò và cập nhật mật khẩu.'),
	],
};
