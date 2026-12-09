# Cài đặt

| | |
|---|---|
| **Đường dẫn** | `/settings` |
| **Menu** | Không còn trong menu; mở bằng nút **Cấu hình** ở Công ty & Pháp nhân (đường dẫn `/settings` vẫn dùng được) |
| **Quyền cần có** | Vào trang: `ORG_UNIT_READ` (menu hiện nếu có `ORG_UNIT_READ`, `ORG_UNIT_WRITE` hoặc `EMPLOYEE_ASSIGNMENT_WRITE`). Lưu thay đổi: `ORG_UNIT_WRITE` hoặc `EMPLOYEE_ASSIGNMENT_WRITE` (vai trò mặc định: ADMIN, HR) |
| **Mã nguồn** | `src/pages/SettingsPage.tsx`, `src/components/TenantSettings.tsx` (dùng chung với ngăn kéo "Cấu hình" ở trang Công ty & Pháp nhân), `src/api/settingsApi.ts`, `src/hooks/useCompany.ts` |
| **Backend** | Module `platform` — `setting.md`; các `*Settings.java` của từng module; `docs/api-reference.md` (`/api/settings/tenant`) |

## 1. Mục đích
Xem và chỉnh các chính sách vận hành riêng của từng công ty (bán kính chấm công GPS, múi giờ, cảnh báo hợp đồng hết hạn, quy tắc ngày phép...). Mỗi công ty có bộ giá trị riêng; công ty chưa chỉnh thì dùng giá trị mặc định của hệ thống.

## 2. Nghiệp vụ và quy tắc
- **Page chỉ quản lý cài đặt cấp công ty.** Tùy chọn cá nhân (giao diện, ngôn ngữ, thông báo email/đẩy) tồn tại ở backend (`/api/settings/me`) nhưng page này không có giao diện cho chúng.
- **Thứ tự giá trị: giá trị riêng của công ty, nếu chưa có thì mặc định khai báo trong code.** Dòng chú thích dưới mỗi ô cho biết "Cấu hình riêng công ty" (đã được chỉnh) hay "Giá trị mặc định" (chưa chỉnh). Lưu một giá trị bằng đúng mặc định vẫn tạo giá trị riêng.
- **Công ty áp dụng**: chọn ở ô "Công ty áp dụng". Mặc định: chế độ `SINGLE` luôn là công ty tạo sớm nhất và bỏ qua lựa chọn thủ công (ô chọn chỉ còn công ty đó); chế độ `MULTIPLE` là công ty của nhân viên đang đăng nhập, không có thì công ty đầu tiên. Lựa chọn công ty được dùng chung giữa các page vận hành trong phiên và gắn với tài khoản.
- **Mỗi cài đặt có kiểu**: STRING (ô nhập chữ), INTEGER (số nguyên), DECIMAL (số thập phân), BOOLEAN (công tắc bật/tắt), JSON (khung nhập JSON). Ô trống bị chặn: "Vui lòng nhập giá trị"; JSON sai cú pháp: "Nội dung JSON không hợp lệ".
- **Mỗi thẻ lưu độc lập** bằng nút **Lưu** riêng. Không có nút "Lưu tất cả" và không có nút khôi phục mặc định.
- Người chỉ có quyền xem thấy giá trị nhưng form bị khóa và không có nút **Lưu**.
- **Hiệu lực**: giá trị lưu có hiệu lực ngay cho các tính năng đọc cài đặt đó. Backend chưa kiểm tra miền giá trị khi ghi (ví dụ múi giờ sai tên, bán kính âm) — nhập sai sẽ được lưu như nhập; người nhập tự chịu trách nhiệm đúng định dạng.
- Key không tồn tại hoặc thiếu trường: backend trả 400 ("Unknown setting key", "Missing tenantId, key, or value"). Thiếu quyền trả 403.

### Các key cài đặt công ty đang có (theo code backend nhánh main của các module)
| Key | Kiểu | Mặc định | Ý nghĩa |
|---|---|---|---|
| `attendance.default_radius_m` | INTEGER | 200 | Bán kính chấm công GPS mặc định (mét) |
| `attendance.allow_outside_radius` | BOOLEAN | false | Cho phép chấm công ngoài bán kính kèm cảnh báo (hành vi khi tắt do module chấm công quyết định, chưa kiểm chứng) |
| `company.timezone` | STRING | Asia/Ho_Chi_Minh | Múi giờ làm việc chuẩn của công ty |
| `contract.expiry.warning_days` | INTEGER | 30 | Số ngày báo trước khi hợp đồng hết hạn |
| `leave.annual.days` | INTEGER | 0 | Số ngày phép năm cơ bản; 0 = chưa cấu hình |
| `leave.seniority.years_per_bonus` | INTEGER | 0 | Số năm thâm niên để cộng thêm một ngày phép; 0 = tắt |
| `leave.carryover.max_days` | INTEGER | 0 | Giới hạn số ngày phép chuyển sang năm sau; 0 = tắt |
| `leave.carryover.expiry_month` | INTEGER | 0 | Tháng cuối được dùng phép chuyển năm; 0 = không hết hạn |

Trên giao diện, mỗi thẻ hiện nhãn là phần mô tả tiếng Việt của key (ví dụ "Bán kính chấm công GPS mặc định (mét)"), không hiện mã key. Các key cá nhân (`user.theme`, `user.locale`, `notification.email.enabled`, `notification.push.enabled`) không xuất hiện ở page này.

## 3. Hướng dẫn sử dụng

### 3.1. Đổi một cài đặt của công ty
1. Vào menu **Cài đặt**.
2. Ở ô **Công ty áp dụng** chọn công ty (nếu hệ thống đang ở chế độ nhiều công ty).
3. Tìm thẻ có nhãn mô tả cần sửa, đổi giá trị (nhập số/chữ hoặc bật công tắc).
4. Bấm **Lưu** trong chính thẻ đó. Thành công: "Đã lưu cấu hình"; dòng chú thích chuyển thành "Cấu hình riêng công ty".

### 3.2. Xem cấu hình từ trang Công ty & Pháp nhân
1. Vào [tenants](./tenants.md), bấm **Cấu hình** ở dòng công ty. Ngăn kéo hiển thị cùng các thẻ như trên, cho đúng công ty đó.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Cài đặt**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Chưa hiện thẻ nào | Chưa chọn công ty | Chọn ở "Công ty áp dụng" |
| "Giá trị mặc định" | Công ty chưa có giá trị riêng | Sửa và Lưu nếu muốn khác mặc định |
| "Vui lòng nhập giá trị" | Ô trống | Nhập giá trị |
| "Nội dung JSON không hợp lệ" | JSON sai cú pháp | Sửa JSON |
| Form xám, không có nút Lưu | Thiếu `ORG_UNIT_WRITE` / `EMPLOYEE_ASSIGNMENT_WRITE` | Nhờ ADMIN/HR |
| Khung lỗi kèm nút thử lại | Không tải được cấu hình | Bấm thử lại |
| Thông báo lỗi sau khi Lưu | Server từ chối (400/403) | Đọc nội dung thông báo |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tải danh sách công ty (ô chọn) | `GET /api/organizations/tenants` |
| Xác định công ty mặc định và chế độ | `GET /api/me/company-context` |
| Tải các thẻ cài đặt | `GET /api/settings/tenant?tenantId=` |
| Lưu | `PUT /api/settings/tenant` (`{tenantId, key, value}`) |

## 6. Giới hạn đã biết
- Không có giao diện cho tùy chọn cá nhân, không có nút khôi phục mặc định, không có lịch sử thay đổi cài đặt.
- Backend chưa có quyền riêng cho cài đặt (đang dùng `ORG_UNIT_*` / `EMPLOYEE_*`) và chưa giới hạn theo công ty của người gọi; chưa kiểm tra miền giá trị khi ghi.
- Danh sách key trên lấy từ `*Settings.java` của main. Backend nhánh đang kiểm tra còn có thêm key của chấm công (`attendance.confirmation.*`) và báo cáo lương (`payroll.report.*`); các key này chưa thuộc phạm vi wiki và chưa được xác minh trên giao diện.
- Chưa xác minh được từng module hiện đọc key nào lúc chạy (ví dụ cách chấm công kết hợp `attendance.default_radius_m` với bán kính của từng [địa điểm](./work-sites.md)); bảng ý nghĩa dựa vào mô tả trong code.
- Không xác minh được hiển thị của key kiểu DECIMAL/JSON vì hiện chưa có key nào thuộc hai kiểu này (backend từ chối JSON).
- Cache cấu hình phía backend (Redis, TTL 24 giờ) có thể làm giá trị đổi chậm trong tình huống lỗi cache; chưa kiểm chứng.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
