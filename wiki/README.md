# Wiki CrewLink Web

Mỗi **page** (route trong `src/App.tsx`) có đúng một file trong thư mục này, mô tả nghiệp vụ của page, giải thích các rule và hướng dẫn sử dụng. Đọc cùng với README của module backend tương ứng khi cần chi tiết ở phía server.

## Quy ước cập nhật (bắt buộc khi làm task)
1. **Thêm page mới** → tạo `wiki/<slug>.md` từ [`_template.md`](./_template.md), thêm dòng vào bảng bên dưới.
2. **Thêm/sửa tính năng, hành động, tab, rule trong một page** → cập nhật **ngay file wiki của page đó**: sửa các mục 2–6 cho đúng hiện trạng và thêm một dòng vào mục 7 "Nhật ký thay đổi". Không tạo file mới cho tính năng mới của page cũ.
3. **Component dùng chung nhiều page** (panel, modal, tab) → mô tả trong file của page chứa nó; nếu nhiều page dùng thì mô tả ở page chính và nhắc tên ở các page còn lại.
4. **Xóa page** → xóa file wiki và dòng trong bảng.
5. Viết bằng tiếng Việt, gọi tên nút/trường đúng như trên giao diện, nêu rõ quyền và rule; không chép lại code. Mục "Giới hạn đã biết" phải ghi thật những gì chưa làm hoặc chưa kiểm chứng.
6. Kiểm tra bằng `npm run wiki:check` (mỗi route có một file wiki, mỗi file có đủ các mục bắt buộc, không còn file mồ côi).

## Tính năng đang tắt bằng cờ build
Một số kênh chấm công cần thiết bị đầu vào đang bị ẩn khỏi giao diện (cờ trong `src/config/features.ts`, bật bằng biến `VITE_FEATURE_*=true` lúc build): ZKTeco (`VITE_FEATURE_ZKTECO`), kiosk QR và trang `/kiosk` (`VITE_FEATURE_KIOSK_QR`), quét QR bằng camera (`VITE_FEATURE_QR_SCAN`). Backend vẫn giữ nguyên các API này. Wiki của page liên quan có ghi chú ở đầu file.

## Thành phần dùng chung của khung giao diện
Các thành phần này nằm trong `src/layout/AppLayout.tsx` và dùng ở mọi page đăng nhập, nên không có file riêng:
- **Menu bên trái**: Tổng quan, Bảng tin, Blog, nhóm thu gọn Quản trị blog, sáu nhóm thu gọn (Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) và Hướng dẫn (Wiki). Nhóm/mục nào tài khoản không có quyền thì ẩn; nhóm không còn mục nào thì ẩn cả nhóm. Màn hình hẹp (dưới 992 px) menu tự thu thành cột biểu tượng.
- **Công ty đang thao tác**: ô chọn ở đầu menu, chỉ hiện khi hệ thống có hơn một công ty. Công ty chọn ở đây dùng chung cho các page làm việc theo công ty (Chấm công, Lương, Phép, Phê duyệt...); riêng Cơ cấu tổ chức và Địa điểm & công trình có ô chọn công ty riêng trong page.
- **Tiêu đề page và nút chính**: tiêu đề, mô tả và nút tạo mới (xanh) của page hiện ở thanh trên cùng; biểu tượng dấu hỏi cạnh tiêu đề mở trang hướng dẫn của page đó trong Wiki.
- **Nút Tin nhắn** (biểu tượng bong bóng chat trên thanh trên cùng, giữa nút Về tác giả và chuông thông báo, kèm số tin chưa đọc): mở trang Tin nhắn. Tin nhắn không còn nằm trong menu bên trái.
- **Nút Về tác giả** (thanh trên cùng, cạnh nút Tin nhắn): mở trang portfolio của tác giả (https://portfolio-tinnt.vercel.app/) trong tab mới.
- **Chuông thông báo** (thanh trên cùng, chỉ hiện khi đã có công ty): bấm để mở hộp thư thông báo của công ty đang thao tác, có số chưa đọc (tự làm mới mỗi 30 giây). Lọc **Tất cả / Chưa xem / Đã xem**; bấm một thông báo để đánh dấu đã xem và mở trang liên quan nếu thông báo có đường dẫn; **Đọc tất cả** đánh dấu đã xem hết; công tắc **Nhận email thông báo** bật/tắt kênh email của chính bạn. Danh sách tải thêm theo trang. API: `GET /api/notifications/me`, `GET /api/notifications/me/unread-count`, `POST /api/notifications/me/{id}/read`, `POST /api/notifications/me/read-all`, `GET`/`PUT /api/notifications/me/preferences`.
- **Menu tài khoản** (bấm vào tên ở góc phải): Quyền hạn (kèm số quyền được cấp), Bật thông báo đẩy (chỉ hiện khi trình duyệt hỗ trợ và bạn chưa chọn cho phép/chặn), Hướng dẫn nhanh, Bảo mật tài khoản, Đăng xuất.
- **Hướng dẫn nhanh** (tour giới thiệu chung, `src/layout/tour/`): lần đầu một quản trị viên (tài khoản có quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) đăng nhập trên trình duyệt, tour tự mở và đi qua toàn bộ khung giao diện: Công ty đang thao tác (khi có hơn một công ty), Tổng quan, các nhóm menu theo thứ tự thiết lập (Tổ chức → Nhân sự → Hệ thống → Chấm công & phép → Lương & báo cáo), Đội nhóm, Bảng tin & Blog, Quản trị blog, Hướng dẫn, dấu hỏi và nút la bàn cạnh tiêu đề trang, Tin nhắn, Thông báo và menu tài khoản. Bước trỏ vào mục tài khoản không thấy thì tự bỏ qua; một số bước có liên kết mở thẳng trang liên quan. Chạy lại bằng **Hướng dẫn nhanh** trong menu tài khoản.
- **Tour giới thiệu trang** (biểu tượng la bàn cạnh tiêu đề): mọi trang trong khung đăng nhập đều có tour riêng giới thiệu nút chính, tab, bộ lọc và bảng của trang. Với quản trị viên, tour của trang tự mở một lần ở lần đầu vào trang, sau khi đã xem tour giới thiệu chung; nội dung mô tả ở wiki của từng trang. Thêm tour cho trang khác: khai báo bước trong `src/layout/tour/tourSteps.ts` (`PAGE_TOURS`, khóa theo đường dẫn).
- Giới hạn của các tour: trạng thái đã xem lưu trong `localStorage` theo tài khoản, chưa lưu lên server, nên đổi trình duyệt hoặc xóa dữ liệu trình duyệt thì tour tự mở lại.

## Mục lục page

| Page | Đường dẫn | File |
|---|---|---|
| Đăng nhập | `/login` và `/login/sso` | [login.md](./login.md) |
| Kiosk chấm công (QR động) | `/kiosk` | [kiosk.md](./kiosk.md) |
| Tổng quan (Dashboard) | `/` | [dashboard.md](./dashboard.md) |
| Bảo mật tài khoản | `/account/security` | [account-security.md](./account-security.md) |
| Quyền hạn của tôi | `/account/permissions` | [account-permissions.md](./account-permissions.md) |
| Tin nhắn | `/chat` và `/chat/:conversationId` | [chat.md](./chat.md) |
| Bảng tin | `/posts` | [posts.md](./posts.md) |
| Blog nội bộ | `/blogs` | [blogs.md](./blogs.md) |
| Quản trị blog | `/blogs/review`, `/blogs/mine`, `/blogs/categories` | [blog-admin.md](./blog-admin.md) |
| Trang blog chia sẻ | `/blog`, `/blog/:slug` | [public-blogs.md](./public-blogs.md) |
| Cơ cấu Tổ chức | `/organizations/structure` | [org-structure.md](./org-structure.md) |
| Địa điểm & Công trình | `/organizations/worksites` | [work-sites.md](./work-sites.md) |
| Công ty & Pháp nhân | `/organizations/tenants` | [tenants.md](./tenants.md) |
| Vị trí & Cấp bậc | `/employees/positions` | [positions.md](./positions.md) |
| Cài đặt | `/settings` | [settings.md](./settings.md) |
| Hồ sơ Nhân viên | `/employees` | [employees.md](./employees.md) |
| Điều động Công tác | `/employees/reassign` (có thể kèm tham số truy vấn employeeId để chọn sẵn nhân viên) | [employee-reassign.md](./employee-reassign.md) |
| Hợp đồng & phụ lục | `/contracts` | [contracts.md](./contracts.md) |
| Chấm công & lịch ca | `/attendance` | [attendance.md](./attendance.md) |
| Phép & đơn từ | `/leave` | [leave.md](./leave.md) |
| Phê duyệt & luồng xử lý | `/workflow` | [workflow.md](./workflow.md) |
| Tích hợp dữ liệu | `/integrations` | [integrations.md](./integrations.md) |
| Bảng lương | `/payroll` | [payroll.md](./payroll.md) |
| Báo cáo | `/reports` | [reports.md](./reports.md) |
| Phiếu lương của tôi | `/payslips` | [my-payslips.md](./my-payslips.md) |
| Mức lương | `/salary` | [salary.md](./salary.md) |
| Danh mục & pháp lý | `/catalog` | [catalog.md](./catalog.md) |
| Tài khoản & phân quyền | `/iam/admin` | [iam-admin.md](./iam-admin.md) |
| Hướng dẫn (wiki) | `/wiki` | [wiki.md](./wiki.md) |
| Nhật ký thay đổi | `/audit` | [audit.md](./audit.md) |
| Tra cứu nhật ký | `/audit/search` | [audit-search.md](./audit-search.md) |
| Đội của tôi | `/team` | [team.md](./team.md) |
| Chấm công của tôi | `/punch` | [punch.md](./punch.md) |
| Lịch ca & đổi ca | `/roster` | [roster.md](./roster.md) |
| Chính sách | `/policy` | [policy.md](./policy.md) |
| Hồ sơ công ty | `/documents` | [documents.md](./documents.md) |
| Nhóm | `/groups` | [groups.md](./groups.md) |
| Lịch sự kiện | `/events` | [events.md](./events.md) |
| Sức khỏe đồ thị | `/admin/graph` | [graph-health.md](./graph-health.md) |
| Job định kỳ | `/admin/jobs` | [jobs.md](./jobs.md) |
| Kho tệp | `/files` | [files.md](./files.md) |
| Không tìm thấy trang (404) | `/404` (mọi đường dẫn không khớp route nào được chuyển hướng về đây) | [not-found.md](./not-found.md) |
