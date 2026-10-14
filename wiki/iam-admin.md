# Quản trị IAM

| | |
|---|---|
| **Đường dẫn** | `/iam/admin` |
| **Menu** | Hệ thống › Quản trị IAM |
| **Quyền cần có** | `IAM_ADMIN` (mặc định: chỉ ADMIN) |
| **Mã nguồn** | `src/pages/IamAdminPage.tsx` |
| **Backend** | Module `iam` — mục "Quản trị IAM" và "DataScopeService" trong `src/main/java/vn/crewlink/iam/README.md`; `docs/api-reference.md` |

## 1. Mục đích
Cho quản trị viên nhìn tổng quan tài khoản đăng nhập, vai trò, quyền và phạm vi dữ liệu đang cấp, khóa/mở tài khoản và tạo vai trò mới.

## 2. Nghiệp vụ và quy tắc
- Mô hình phân quyền: **User** (đăng nhập bằng số điện thoại) được **gán Role**; mỗi Role chứa nhiều **Permission** (mã quyền như `EMPLOYEE_READ`). Role hệ thống: ADMIN, HR, MANAGER, EMPLOYEE.
- **Phạm vi dữ liệu** của mỗi lần gán role là một trong: `COMPANY` (toàn công ty), `ORG_UNIT` (đơn vị và các đơn vị con theo cây hiện tại), `WORK_SITE` (nhân viên đang có điều động tại công trình đó), `SELF` (chỉ hồ sơ của chính mình). Có quyền (permission) nhưng không có phạm vi phù hợp vẫn bị 403 hoặc thấy danh sách rỗng.
- Việc gán role có **ngày hiệu lực** (`validFrom`/`validTo`, khoảng `[từ, đến)`): role chưa đến ngày hoặc đã hết hạn không cấp quyền. Thu hồi có hiệu lực ngay với các API có kiểm tra phạm vi dù token cũ chưa hết hạn (access token sống tối đa 15 phút).
- **Trạng thái tài khoản** chỉ có `ACTIVE` và `DISABLED`. Tài khoản không `ACTIVE` không có phạm vi dữ liệu nào. Giá trị khác bị máy chủ từ chối ("Trạng thái user không hợp lệ").
- **Mã vai trò** phải viết hoa, bắt đầu bằng chữ cái, gồm chữ hoa, số, dấu gạch dưới, dài 2–50 ký tự (ví dụ `HR_PAYROLL`); sai định dạng thì form không cho gửi. Mã đã tồn tại thì bị từ chối ("Role code đã tồn tại").
- **Vai trò mới không tự có quyền nào.** Quyền gắn vào role được khai báo ở backend (class `*Permissions` của từng module rồi chạy `./crew upgrade`), không chỉnh được trên page này.
- Mật khẩu không bao giờ được trả về; tạo user yêu cầu mật khẩu tối thiểu 12 ký tự (API).
- Số "Grant EMPLOYEE_READ" là số lượt gán quyền xem nhân viên đang hiệu lực của **chính tài khoản đang đăng nhập** (API `/scopes`), không phải của toàn hệ thống.

## 3. Hướng dẫn sử dụng
### 3.1. Xem tổng quan
1. Mở **Quản trị IAM**. Ba thẻ hiện: **Vai trò** (số role khả dụng), **Permission** (số quyền khả dụng), **Grant EMPLOYEE_READ** (số scope đang hiệu lực của bạn).
2. Bảng bên dưới liệt kê tài khoản: **Số điện thoại**, **Employee ID**, **Trạng thái**, **Thao tác**.

### 3.2. Khóa hoặc mở lại tài khoản
1. Ở dòng tài khoản, chọn giá trị ở cột **Thao tác**: `ACTIVE` hoặc `DISABLED`.
2. Thành công: "Đã cập nhật trạng thái"; thẻ trạng thái đổi màu (xanh/đỏ). Tài khoản không `ACTIVE` bị từ chối khi đăng nhập (backend kiểm tra trạng thái ở bước đăng nhập).

### 3.3. Tạo vai trò
1. Bấm **Tạo vai trò**.
2. Nhập **Mã vai trò** (ví dụ `HR_PAYROLL`) và **Tên vai trò**, bấm **Tạo**.
3. Thành công: "Đã tạo vai trò". Muốn role có quyền, cần khai báo ở backend.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Thẻ **ACTIVE** (xanh) | Tài khoản dùng được | — |
| Thẻ **DISABLED** (đỏ) | Tài khoản bị khóa | Chọn lại ACTIVE nếu cần |
| Thông báo lỗi tạo role (hiện nguyên chuỗi lỗi) | Mã trùng hoặc sai định dạng | Đổi mã |
| Hộp lỗi trên đầu bảng | Không tải được danh sách user | Bấm thử lại |
| Không thấy menu / 403 | Không có `IAM_ADMIN` | Nhờ ADMIN |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách tài khoản | `GET /api/iam/admin/users` |
| Đổi trạng thái | `PUT /api/iam/admin/users/{id}/status` |
| Đếm vai trò | `GET /api/iam/admin/roles` |
| Đếm quyền | `GET /api/iam/admin/permissions` |
| Tạo vai trò | `POST /api/iam/admin/roles` |
| Đếm scope EMPLOYEE_READ | `GET /api/iam/admin/scopes?permission=EMPLOYEE_READ` |

## 6. Giới hạn đã biết
- API đã có tạo user (`POST /users`) và gán/thu hồi role theo phạm vi và ngày hiệu lực (`/users/{userId}/assignments`), nhưng **page này chưa có giao diện** cho các việc đó: chưa tạo user, chưa gán/thu hồi role, chưa chọn COMPANY/ORG_UNIT/WORK_SITE/SELF hay ngày hiệu lực, chưa xem quyền của từng role.
- Hai thẻ Vai trò và Permission chỉ hiện số lượng, không liệt kê.
- Đổi trạng thái chưa có xác nhận; lỗi khi đổi trạng thái chưa hiển thị thông báo riêng (chưa kiểm chứng).
- Đếm permission lấy từ các role hiện có nên quyền chưa gán cho role nào có thể không được đếm (theo cách backend lấy danh sách; chưa kiểm chứng).
- Không có SSO/2FA trên page này (xem backend README, mục CO-17).

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
