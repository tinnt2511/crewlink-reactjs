# Tổng quan (Dashboard)

| | |
|---|---|
| **Đường dẫn** | `/` |
| **Menu** | Tổng quan (mục đầu tiên của menu bên trái) |
| **Quyền cần có** | Chỉ cần đăng nhập (không có `RequirePermission` ở route). Các số liệu phụ thuộc quyền đọc: `ORG_UNIT_READ`, `WORKSITE_READ`, `EMPLOYEE_READ` (mặc định ADMIN, HR, MANAGER, EMPLOYEE đều có theo ma trận trong README `iam`) |
| **Mã nguồn** | `src/pages/DashboardPage.tsx` (+ `src/auth/permissionLabels.ts`, `src/api/organizationApi.ts`, `workSiteApi.ts`, `employeeApi.ts`) |
| **Backend** | Module `organization` (đơn vị tổ chức, công trình) và `employee` (nhân viên) — `docs/api-reference.md` |

## 1. Mục đích
Trang chào sau khi đăng nhập: cho cái nhìn nhanh về quy mô dữ liệu (số đơn vị tổ chức, công trình, nhân sự), lối tắt tới bốn phân hệ thường dùng và thông tin phiên làm việc của chính người dùng (số điện thoại, ID, danh sách quyền). Không có thao tác nghiệp vụ trực tiếp tại page này.

## 2. Nghiệp vụ và quy tắc
- **Lời chào** "Xin chào, <số điện thoại>!" lấy từ JWT của phiên hiện tại; ngày hiển thị theo đồng hồ của trình duyệt.
- **ĐƠN VỊ TỔ CHỨC** = tổng số đơn vị trả về từ API danh sách đơn vị; dòng "Đang vận hành trực tuyến" là chữ cố định, không phản ánh trạng thái thực.
- **ĐỊA ĐIỂM & CÔNG TRÌNH** = tổng số công trình; "N điểm đang mở" đếm công trình có trạng thái `ACTIVE`.
- **TỔNG NHÂN SỰ** = tổng số nhân viên trả về; "N đang hoạt động" đếm nhân viên có trạng thái `ACTIVE`.
- **TỶ LỆ KHẢ DỤNG** = nhân viên `ACTIVE` / tổng nhân viên, làm tròn phần trăm; khi chưa có nhân viên nào hiển thị 100%.
- **Số liệu phụ thuộc phạm vi dữ liệu của bạn**: API trả về những gì tài khoản được phép xem, nên cùng một công ty, người có phạm vi hẹp (theo đơn vị/công trình/bản thân) thấy con số nhỏ hơn quản trị. Không phải lỗi.
- **Lối tắt không kiểm tra quyền trước khi bấm**: nếu thiếu quyền của trang đích, bạn sẽ bị chặn bởi trang đích (RequirePermission). Ví dụ "Điều động Nhân sự"/"Điều động Công tác" cần `EMPLOYEE_ASSIGNMENT_WRITE` (EMPLOYEE không có).
- **Khối "QUYỀN HẠN TRUY CẬP (N)"** liệt kê quyền trong JWT bằng nhãn tiếng Việt (mã gốc nằm ở menu người dùng). Quyền mới cấp chỉ xuất hiện sau khi đăng nhập lại hoặc token được gia hạn.

## 3. Hướng dẫn sử dụng

### 3.1. Xem số liệu tổng quan
1. Đăng nhập; hệ thống mở `/`.
2. Xem bốn thẻ: **ĐƠN VỊ TỔ CHỨC**, **ĐỊA ĐIỂM & CÔNG TRÌNH**, **TỔNG NHÂN SỰ**, **TỶ LỆ KHẢ DỤNG**. Trong lúc tải, ba thẻ đầu hiện "...".
3. Bấm vào thẻ (trừ TỶ LỆ KHẢ DỤNG, thẻ này không bấm được) để mở trang chi tiết: Cơ cấu Tổ chức, Địa điểm & Công trình, Hồ sơ Nhân viên.

### 3.2. Đi nhanh tới phân hệ
1. Ở đầu trang, bấm **Sơ đồ Tổ chức** (tới `/organizations/structure`) hoặc **Điều động Nhân sự** (tới `/employees/reassign`).
2. Hoặc dùng khối **Cần xử lý hôm nay**: mỗi dòng cho biết số bất thường chấm công trong tháng, số đơn vị chờ bạn xác nhận bảng công, số yêu cầu đang chờ duyệt; bấm vào dòng để đến trang xử lý. Dòng nào chỉ hiện khi tài khoản có quyền tương ứng.

### 3.3. Kiểm tra phiên và quyền của mình
1. Xem khối **Phiên Làm việc & Bảo mật**: avatar (2 số cuối điện thoại), số điện thoại và 16 ký tự đầu của ID tài khoản.
2. Đọc các thẻ quyền bên dưới để biết mình làm được gì. Muốn bật xác thực hai lớp, dùng menu người dùng › Bảo mật tài khoản (xem wiki `account-security`).

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Đi nhanh**, **Số liệu tổng quan**, **Cần xử lý hôm nay**, **Phiên làm việc**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Thẻ hiện "..." | Đang tải | Chờ |
| Thẻ hiện 0 hoặc số nhỏ bất thường | Không có dữ liệu, thiếu quyền đọc hoặc phạm vi hẹp; page không hiện thông báo lỗi riêng | Kiểm tra quyền/phạm vi ở "Tài khoản & phân quyền", hoặc mở trang chi tiết để xem lỗi |
| Bấm lối tắt bị chặn | Thiếu quyền của trang đích | Nhờ quản trị cấp quyền phù hợp |
| Hồ sơ đang hoạt động 100% khi chưa có nhân sự | Quy ước khi mẫu số bằng 0 | Không cần xử lý |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Thẻ ĐƠN VỊ TỔ CHỨC | `GET /api/organizations/units` |
| Thẻ ĐỊA ĐIỂM & CÔNG TRÌNH | `GET /api/organizations/worksites` |
| Thẻ TỔNG NHÂN SỰ, TỶ LỆ KHẢ DỤNG | `GET /api/employees` |
| Thông tin phiên và quyền | Giải mã JWT ở trình duyệt, không gọi API |

## 6. Giới hạn đã biết
- Chưa có xử lý lỗi/hiển thị lỗi tải ở page: nếu một API lỗi (vd 403), thẻ tương ứng chỉ hiện 0.
- Dòng "Đang vận hành", nhãn "Đang hoạt động" và "Hệ thống CrewLink v0.0.1" là chữ cố định, không phản ánh tình trạng hệ thống hay phiên bản thực.
- Các số liệu đếm toàn bộ danh sách trả về (không lọc theo ngày hiệu lực); chưa xác minh danh sách có phân trang phía server hay không.
- Không có biểu đồ, thống kê chấm công, nghỉ phép hay lương trên page này.
- Page gọi các API này không truyền `tenantId`; chưa xác minh hành vi khi hệ thống có nhiều công ty (số liệu có thể gộp hoặc theo công ty mặc định).

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
