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
const intro = (title: string, body: string): TourStepDef => ({ title, body });
const tabs = (title: string, body: string) => inContent('.ant-tabs-nav', title, body);
const table = (title: string, body: string) => inContent('.ant-table-wrapper', title, body);
const COMPANY_NOTE = 'Trang làm việc theo công ty đang thao tác (ô chọn ở đầu menu bên trái khi có nhiều công ty).';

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

	'/': [
		{ target: 'dash-shortcuts', placement: 'left', title: 'Đi nhanh', body: '"Sơ đồ Tổ chức" mở cơ cấu tổ chức; "Điều động Nhân sự" mở trang điều động.' },
		{ target: 'dash-metrics', placement: 'bottom', title: 'Số liệu tổng quan', body: 'Số đơn vị tổ chức, địa điểm & công trình, tổng nhân sự và tỷ lệ hồ sơ đang hoạt động. Bấm một thẻ để mở trang chi tiết.' },
		{ target: 'dash-tasks', placement: 'top', title: 'Cần xử lý hôm nay', body: 'Bất thường chấm công, bảng công chờ bạn xác nhận, yêu cầu chờ duyệt. Bấm một dòng để tới trang xử lý.' },
		{ target: 'dash-session', placement: 'left', title: 'Phiên làm việc', body: 'Tài khoản đang đăng nhập và các quyền được cấp.' },
	],
	'/account/security': [
		intro('Xác thực hai lớp', 'Nhập mật khẩu hiện tại, bấm "Bắt đầu thiết lập", thêm khóa vào ứng dụng xác thực (Google Authenticator, Microsoft Authenticator...) rồi nhập mã 6 chữ số để bật. Khi đăng nhập sẽ phải nhập thêm mã từ ứng dụng.'),
		inContent('.ant-card', 'Trạng thái và thao tác', 'Khi đã bật, nhập mật khẩu và mã 6 chữ số rồi bấm "Tắt xác thực hai lớp" để tắt.'),
	],
	'/account/permissions': [
		intro('Quyền hạn của tôi', 'Danh sách quyền đang được cấp cho tài khoản, gom theo nhóm. Quyền quyết định bạn thấy mục menu và nút nào.'),
		inContent('.ant-input-search, .ant-input-affix-wrapper', 'Tìm quyền', 'Gõ tên quyền để lọc danh sách.'),
	],
	'/chat': [
		intro('Tin nhắn', 'Cột trái là các hội thoại (in đậm khi có tin chưa đọc); bấm biểu tượng bút cạnh tiêu đề "Tin nhắn" để bắt đầu hội thoại mới với đồng nghiệp.'),
		intro('Gửi và quản lý tin', 'Enter để gửi, Shift+Enter để xuống dòng. Kính lúp ở đầu khung chat để tìm tin; nút ⋯ cạnh tin để sao chép hoặc thu hồi (tin của bạn, trong 24 giờ). Có thể gửi ảnh hoặc tệp.'),
	],
	'/posts': [
		intro('Bảng tin', 'Đăng thông báo, hình ảnh, tệp cho đồng nghiệp. Bài đăng ngay, không cần duyệt; gõ @ để nhắc tên đồng nghiệp.'),
		inContent('textarea', 'Soạn bài', 'Nhập nội dung, chọn tag và "Ai xem được" (có thể giới hạn theo phòng ban), đính kèm ảnh/tệp rồi bấm "Đăng bài".', '.ant-card'),
		intro('Lọc và tương tác', 'Lọc "Tất cả bài / Bài của tôi", theo phòng ban hoặc tag. Nút ⋯ trên bài để sửa, ghim, ẩn hoặc gỡ (tùy quyền). Bấm Thích hoặc Bình luận dưới mỗi bài.'),
	],
	'/blogs': [
		actions('Viết blog', 'Soạn bài với tiêu đề, tóm tắt, nội dung, chuyên mục và tag; chọn đọc nội bộ hay công khai. Lưu nháp rồi gửi duyệt (hoặc xuất bản ngay nếu có quyền).'),
		inContent('.ant-input-search', 'Tìm blog', 'Gõ từ khóa, thêm #tag để lọc theo tag. Thanh chuyên mục bên dưới lọc theo chuyên mục.', '.ant-flex'),
		intro('Đọc bài', 'Bấm thẻ bài để đọc, bình luận và bày tỏ cảm xúc. Bài của bạn được theo dõi ở Quản trị blog › Blog của tôi.'),
	],
	'/blogs/review': [
		intro('Hàng chờ duyệt', 'Các bài blog đang chờ duyệt. Bấm "Đọc & duyệt" ở một bài, rồi "Duyệt & xuất bản" (nhận xét tùy chọn) hoặc "Từ chối" (bắt buộc lý do).'),
		table('Danh sách bài chờ', 'Mỗi dòng là một bài gửi duyệt, kèm tác giả và thời gian gửi.'),
	],
	'/blogs/mine': [
		intro('Blog của tôi', 'Theo dõi mọi bài bạn viết. Chọn trạng thái ở thanh lọc (mặc định Tất cả).'),
		table('Bài của bạn', 'Bấm một dòng để mở bài; tùy trạng thái có Sửa bài, Gửi duyệt, Rút lại, Xuất bản ngay, Lưu trữ, Xóa.'),
	],
	'/blogs/categories': [
		inContent('.ant-btn-primary', 'Thêm chuyên mục', 'Nhập tên và thứ tự hiển thị (số nhỏ hiện trước). Muốn bỏ chuyên mục thì tắt thay vì xóa: blog cũ giữ chuyên mục, blog mới không chọn được.'),
		table('Danh sách chuyên mục', 'Bấm "Sửa" ở một dòng để đổi tên, thứ tự, hoặc bỏ chọn "Đang dùng" để tắt chuyên mục.'),
	],
	'/employees/reassign': [
		intro('Điều động công tác', 'Chọn nhân viên, đơn vị tiếp nhận, vị trí, (tùy chọn) công trình và người quản lý trực tiếp, hình thức (Chính thức hoặc Biệt phái / Tạm thời), ngày hiệu lực và lý do, rồi xác nhận ban hành quyết định.'),
		inContent('form', 'Phiếu thông tin điều động', 'Vị trí chỉ liệt kê theo đơn vị vừa chọn; đổi nhân viên hoặc đơn vị sẽ xóa lựa chọn vị trí. Nên ghi số quyết định vào phần lý do.', '.ant-card'),
		table('Lịch sử điều động', 'Lọc theo khoảng ngày. "Sửa" cập nhật thông tin quyết định (không đổi được ngày hiệu lực); "Hủy" đánh dấu lệnh đã hủy, không xóa.'),
	],
	'/contracts': [
		intro('Hợp đồng & phụ lục', `${COMPANY_NOTE} Chọn nhân viên để xem và tạo hợp đồng của người đó.`),
		tabs('Hợp đồng và Mẫu', 'Tạo mẫu trước ở tab "Mẫu" (có thể trích nội dung từ tệp DOCX/PDF, dùng biến ${...}). Tab "Hợp đồng": chọn mẫu, ngày hiệu lực, (phụ lục thì chọn hợp đồng gốc) rồi "Tạo hồ sơ".'),
		table('Theo dõi hợp đồng', '"Bản tạo" tải bản DOCX để kiểm tra; "Yêu cầu ký" gửi cho người ký, sau đó "Đồng bộ" để lấy kết quả và tải "Bản ký".'),
	],
	'/attendance': [
		intro('Chấm công & lịch ca', `${COMPANY_NOTE} Chọn nhân viên và khoảng ngày ở thanh trên để xem dữ liệu của người đó.`),
		inContent('.ant-tabs-card > .ant-tabs-nav', 'Ba cụm tab', '"Của tôi": điểm danh, lịch ca, giải trình. "Quản lý": duyệt công, công ngày, chốt công. "Cấu hình": mẫu ca, wifi chấm công, nhập tay chấm công. Chỉ hiện cụm bạn có quyền.'),
		intro('Quy trình cuối tháng', 'Xử lý bất thường ở "Công ngày" (nhập log tay, duyệt giải trình) → tổ trưởng rồi quản lý xác nhận ở "Duyệt công" → HR "Xem bảng công" và "Chốt tháng" ở "Chốt công". Bảng công đã chốt là đầu vào của bảng lương.'),
	],
	'/leave': [
		intro('Phép năm & đơn từ', `${COMPANY_NOTE} Nhân viên mặc định là chính bạn; chọn năm để xem quỹ phép: phép cơ bản, thâm niên, chuyển kỳ, đang chờ, còn lại.`),
		intro('Gửi đơn', 'Ở "Gửi đơn mới": chọn loại đơn, khoảng ngày, số phút nếu là đi muộn/về sớm, lý do, rồi "Gửi duyệt". Đơn đi theo luồng duyệt cấu hình ở trang Phê duyệt.'),
		table('Lịch sử đơn', 'Loại, thời gian, lý do và trạng thái duyệt của từng đơn.'),
	],
	'/workflow': [
		intro('Phê duyệt & luồng xử lý', `${COMPANY_NOTE} Đơn phép và giải trình công đi qua các cấp duyệt theo luồng của công ty.`),
		tabs('Các tab', '"Yêu cầu": mặc định là đơn chờ bạn duyệt; bấm "Chi tiết" để duyệt hoặc từ chối. "Cấu hình luồng": tạo luồng (loại hồ sơ, người duyệt theo thứ tự) rồi "Kích hoạt". "Ủy quyền": giao quyền duyệt khi vắng. "Điểm nghẽn": đơn chờ lâu theo người duyệt (tùy quyền).'),
		table('Danh sách', 'Nội dung bảng thay đổi theo tab đang mở.'),
	],
	'/integrations': [
		intro('Tích hợp dữ liệu', `Dành cho kết nối hệ thống ngoài; nhân viên chấm công ở trang Chấm công. ${COMPANY_NOTE}`),
		tabs('Các kênh tích hợp', '"Máy chấm công ZKTeco": khai báo máy, gắn PIN với nhân viên, xem log nhận từ máy. "Nhập sự kiện", "Nhập XLSX": đưa dữ liệu chấm công từ hệ thống khác. "Xuất XLSX": tải dữ liệu theo khoảng ngày. "Webhook": đăng ký URL nhận sự kiện.'),
	],
	'/audit': [
		intro('Nhật ký thay đổi', `Ai đã sửa gì, lúc nào. ${COMPANY_NOTE}`),
		tabs('Hai cách tra', '"Theo hồ sơ": chọn loại hồ sơ và mã hồ sơ để xem toàn bộ lịch sử của hồ sơ đó. "Theo thời gian": lọc theo loại, thao tác và khoảng thời gian.'),
	],
	'/audit/search': [
		intro('Tra cứu nhật ký', `Tìm thay đổi theo loại hồ sơ, thao tác (tạo, sửa, xóa) và khoảng thời gian. ${COMPANY_NOTE}`),
		tabs('Hai cách tra', '"Theo thời gian" cho tìm kiếm theo bộ lọc; "Theo hồ sơ" khi đã biết mã hồ sơ.'),
	],
	'/files': [
		intro('Kho tệp', `${COMPANY_NOTE} Tệp được mở bằng liên kết có thời hạn, theo quyền truy cập đã chọn khi tải lên.`),
		intro('Ba thao tác', '"Tải lên": chọn tệp, danh mục, quyền truy cập; sau khi tải sẽ có mã tệp để sao chép. "Mở tệp": dán mã tệp để mở. "Gắn tệp": gắn tệp vào một hồ sơ (hiện có hợp đồng).'),
	],
	'/catalog': [
		intro('Danh mục & pháp lý', `Mã dùng chung và tham số pháp lý có hiệu lực theo ngày. ${COMPANY_NOTE}`),
		tabs('Hai tab', '"Danh mục": lọc theo loại, thêm mục mới (loại, mã, tên). "Tham số pháp lý": chọn ngày áp dụng để xem giá trị đang hiệu lực (lương tối thiểu vùng, tỷ lệ bảo hiểm...); thêm phiên bản mới thì phiên bản cũ tự đóng.'),
		table('Danh sách', 'Nội dung bảng theo tab đang mở.'),
	],
	'/salary': [
		intro('Mức lương', `Lương cơ bản và phụ cấp theo ngày hiệu lực, có lưu vết thay đổi. ${COMPANY_NOTE}`),
		inContent('.ant-input-search, .ant-input-affix-wrapper', 'Tìm và lọc', 'Tìm theo mã hoặc họ tên; chọn "Chưa có hồ sơ lương" để chỉ xem người cần nhập lương.', '.ant-flex'),
		table('Nhân viên và mức lương hiện tại', 'Số tiền ẩn mặc định, bật công tắc "Hiện số tiền" để xem. "Lịch sử" mở các mức lương theo thời gian và biểu mẫu thêm mức lương mới (tùy quyền).'),
	],
	'/payroll': [
		intro('Bảng lương', `Chạy lương từ bảng công đã chốt. ${COMPANY_NOTE}`),
		tabs('Thứ tự làm', 'Lần đầu: tab "Thành phần & công thức" để tạo thành phần lương (hoặc áp bộ mẫu chuẩn). Mỗi kỳ: tab "Kỳ lương" chọn kỳ, "Tính lương", kiểm tra lỗi và lệch, xem phiếu ("Vì sao?" giải thích từng dòng), rồi "Khóa kỳ" và "Xuất chuyển khoản". "Phân tích tác động" cho biết đổi công thức ảnh hưởng ai.'),
	],
	'/reports': [
		intro('Báo cáo', `Biến động nhân sự và chi phí lương. ${COMPANY_NOTE}`),
		tabs('Hai báo cáo', '"Nhân sự": chọn khoảng ngày để xem tuyển mới, nghỉ việc, quân số và cơ cấu. "Chi phí lương": chọn kỳ lương để xem theo đơn vị và theo công trình. Mỗi báo cáo có nút "Xuất Excel".'),
	],
	'/payslips': [
		intro('Phiếu lương', 'Chỉ hiện các kỳ đã được duyệt và khóa. Chọn năm để đổi năm; người có quyền xem bảng lương còn chọn được nhân viên khác.'),
		intro('Đọc phiếu', 'Bấm một kỳ để mở bảng thành phần (thu nhập, khấu trừ) kèm công thức. "Vì sao?" ở một dòng cho biết con số đến từ công thức, hồ sơ lương, tham số pháp lý và ngày công nào.'),
	],
	'/wiki': [
		inContent('.ant-input-search, .ant-input-affix-wrapper', 'Tìm trong hướng dẫn', 'Gõ từ khóa để lọc các trang có chứa từ đó.'),
		intro('Đọc hướng dẫn', 'Chọn một trang ở danh sách bên trái. Mỗi trang mô tả mục đích, quy tắc, cách dùng và các thông báo thường gặp. Từ trang bất kỳ, dấu hỏi cạnh tiêu đề mở thẳng hướng dẫn của trang đó.'),
	],
	'/punch': [
		intro('Chấm công của tôi', 'Cho phép trình duyệt dùng vị trí, kiểm tra công trình (mặc định là công trình gần nhất), rồi bấm vào ca hoặc ra ca. Chỉ chấm được khi đứng trong vùng định vị của công trình.'),
	],
	'/team': [
		intro('Đội của tôi', 'Nhân viên trong phạm vi bạn quản lý theo cây tổ chức, kèm bất thường chấm công. Đội được xác định bởi đơn vị bạn làm trưởng (kể cả đơn vị con).'),
		table('Danh sách đội', 'Chọn khoảng ngày để xem; bấm "Nhắn tin" để mở hội thoại với một người. HR có thêm ô xem đội của quản lý khác.'),
	],
	'/roster': [
		actions('Tạo ô ca', 'Tạo ô ca theo dây chuyền và đặt số người tối thiểu (cần quyền cấu hình lịch ca).'),
		tabs('Các tab', '"Lịch ô ca": xem ô ca, tìm người thay khi có người vắng, nhãn "Thiếu N" khi chưa đủ người. "Kỹ năng & dây chuyền": kỹ năng cần cho từng dây chuyền. "Rủi ro kỹ năng": kỹ năng chỉ một người có và gợi ý đào tạo chéo.'),
	],
	'/groups': [
		actions('Tạo nhóm', 'Đặt tên, mô tả, loại nhóm, ai được vào và nhóm cha (tùy chọn). Người tạo là chủ nhóm.'),
		inContent('.ant-input-search, .ant-input-affix-wrapper', 'Danh sách nhóm', 'Tìm theo tên nhóm hoặc chuyển sang xem cây nhóm. Chọn một nhóm để xem thành viên, lịch và tham gia (hoặc gửi yêu cầu nếu nhóm riêng tư).'),
		intro('Quản lý nhóm', 'Chủ nhóm và quản trị nhóm duyệt yêu cầu tham gia, thêm hoặc xóa thành viên, đổi vai trò, chuyển nhóm sang nhóm cha khác.'),
	],
	'/events': [
		actions('Tạo sự kiện', 'Tiêu đề, loại, nhóm tổ chức, ai tham gia, thời gian, lặp lại, địa điểm hoặc link họp và nhắc lịch.'),
		intro('Xem lịch', 'Chọn ngày trên lịch tháng để xem sự kiện trong ngày, hoặc xem theo tuần (‹ Tuần trước, Hôm nay, Tuần sau ›). Trả lời Tham dự / Có thể / Không tham dự ngay trên sự kiện.'),
		intro('Chi tiết sự kiện', 'Bấm tên sự kiện để xem danh sách trả lời; người quản lý có thể sửa, dời, hủy buổi, điểm danh và xuất CSV.'),
	],
	'/documents': [
		intro('Hồ sơ công ty', 'Hồ sơ pháp lý, ủy quyền, hợp đồng, biểu mẫu của công ty: có phiên bản tệp, ngày hiệu lực và nhắc hạn.'),
		intro('Thêm và cập nhật', '"+ Thêm tài liệu" tạo bản nháp, "Tải tệp" để đính kèm, rồi "Kích hoạt". Khi có bản mới, dùng "Thay bản mới"; bản cũ chuyển sang đã bị thay thế khi bản mới được kích hoạt.'),
		table('Danh sách tài liệu', 'Lọc theo nhóm, trạng thái hoặc tick "Sắp hết hạn" để tìm tài liệu cần gia hạn.'),
	],
	'/policy': [
		actions('Tạo chính sách', 'Chọn loại (hệ số lương, làm thêm, phụ cấp, số ngày phép...), đặt tên và giá trị.'),
		table('Chính sách và lượt gán', '"Gán" áp chính sách cho công ty, đơn vị, vị trí hoặc cá nhân theo khoảng ngày; chính sách cụ thể hơn thắng chính sách chung. "Kết thúc" rút ngắn hiệu lực một lượt gán.'),
		intro('Tra chính sách của một người', 'Chọn nhân viên, loại chính sách và ngày rồi "Tra cứu" để xem chính sách đang áp dụng và nguồn gốc của nó.'),
	],
	'/admin/graph': [
		intro('Sức khỏe đồ thị', 'Kiểm tra đồ thị quan hệ (dùng cho đội, phê duyệt, gợi ý...) có khớp dữ liệu gốc không.'),
		intro('Chạy đối soát', 'Chọn công ty rồi bấm "Chạy đối soát công ty này" để dựng lại phần lệch; kết quả cho biết số nút, cạnh đã sửa.'),
	],
	'/admin/jobs': [
		tabs('Job định kỳ', '"Danh sách job": lịch chạy, lần chạy tới, trạng thái lần gần nhất; mũi tên đầu dòng để xem lỗi. "Lịch sử chạy": lọc theo job, trạng thái, khoảng ngày.'),
		table('Danh sách', 'Bấm "Lịch sử" ở một job để xem các lần chạy của job đó.'),
	],
	'/settings': [
		intro('Cài đặt', 'Chính sách vận hành theo từng công ty. Mỗi thẻ là một cài đặt: đổi giá trị rồi bấm "Lưu" trong chính thẻ đó; chú thích chuyển thành "Cấu hình riêng công ty". Cũng mở được từ trang Công ty & Pháp nhân.'),
	],
};
