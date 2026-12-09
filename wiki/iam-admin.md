# Tài khoản & phân quyền

| | |
|---|---|
| **Đường dẫn** | `/iam/admin` |
| **Menu** | Hệ thống › Tài khoản & phân quyền |
| **Quyền cần có** | `IAM_ADMIN` (mặc định: chỉ ADMIN) |
| **Mã nguồn** | `src/pages/IamAdminPage.tsx`, `src/pages/IamPermissionTabs.tsx` (quyền theo vai trò và gán vai trò) |
| **Backend** | Module `iam` — mục "Quản trị IAM" và "DataScopeService" trong `src/main/java/vn/crewlink/iam/README.md`; `docs/api-reference.md` |

## 1. Mục đích
Cho quản trị viên quản lý tài khoản đăng nhập, liên kết hồ sơ nhân viên, vai trò và quyền trên **hai tab**: **Tài khoản & vai trò** (danh sách/tạo tài khoản, xem tên vai trò đang hiệu lực, liên kết/gỡ liên kết nhân viên, khóa/mở tài khoản, cập nhật mật khẩu, tạo vai trò, gán/thu hồi vai trò của từng người theo phạm vi và ngày hiệu lực) và **Quyền theo vai trò** (xem và sửa quyền của từng vai trò).

## 2. Nghiệp vụ và quy tắc
- Mô hình phân quyền: **User** (đăng nhập bằng số điện thoại) được **gán Role**; mỗi Role chứa nhiều **Permission** (mã quyền như `EMPLOYEE_READ`). Role hệ thống: ADMIN, HR, MANAGER, EMPLOYEE.
- **Phạm vi dữ liệu** của mỗi lần gán role là một trong: `COMPANY` (toàn công ty), `ORG_UNIT` (đơn vị và các đơn vị con theo cây hiện tại), `WORK_SITE` (nhân viên đang có điều động tại công trình đó), `SELF` (chỉ hồ sơ của chính mình). Có quyền (permission) nhưng không có phạm vi phù hợp vẫn bị 403 hoặc thấy danh sách rỗng.
- Việc gán role có **ngày hiệu lực** (`validFrom`/`validTo`, khoảng `[từ, đến)`): role chưa đến ngày hoặc đã hết hạn không cấp quyền. Thu hồi có hiệu lực ngay với các API có kiểm tra phạm vi dù token cũ chưa hết hạn (access token sống tối đa 15 phút).
- **Trạng thái tài khoản** chỉ có `ACTIVE` và `DISABLED`. Tài khoản không `ACTIVE` không có phạm vi dữ liệu nào. Giá trị khác bị máy chủ từ chối ("Trạng thái user không hợp lệ").
- **Mã vai trò** phải viết hoa, bắt đầu bằng chữ cái, gồm chữ hoa, số, dấu gạch dưới, dài 2–50 ký tự (ví dụ `HR_PAYROLL`); sai định dạng thì form không cho gửi. Mã đã tồn tại thì bị từ chối ("Role code đã tồn tại").
- **Vai trò mới không tự có quyền nào**; gắn quyền ở tab **Quyền theo vai trò**. Quyền mặc định của role vẫn được khai báo ở backend (class `*Permissions` rồi chạy `./crew upgrade`).
- Tab **Quyền theo vai trò** chọn một vai trò ở danh sách bên trái (mỗi vai trò hiện tên và số quyền đã có trên tổng số quyền), phần bên phải liệt kê **toàn bộ quyền trong hệ thống** (kể cả quyền chưa gắn cho vai trò nào), nhóm theo tiền tố mã quyền (ví dụ `EMPLOYEE_READ` thuộc nhóm **Nhân viên**). Quyền được gom theo **nhóm** (tên nhóm, kèm số quyền đã có/tổng số của nhóm); mỗi quyền chỉ hiện tên (rê chuột để xem mã quyền); quyền chưa có hiện mờ. Tên nhóm khai báo ở `PERMISSION_GROUP_LABELS` (`src/constants/permissions.ts`); tiền tố chưa khai báo hiện nguyên mã.
- Lưu **thay toàn bộ** tập quyền của từng vai trò đã đổi; vai trò không đổi không bị gửi lên.
- Không thể gỡ `IAM_ADMIN` khỏi vai trò ADMIN (checkbox bị khóa; backend cũng từ chối) để quản trị viên không tự khóa mình.
- Gán vai trò: phạm vi `COMPANY` không cần Scope ID; `SELF` (bản thân) cũng không cần chọn gì; `ORG_UNIT` bắt buộc chọn **Đơn vị** và `WORK_SITE` bắt buộc chọn **Địa điểm** theo tên (thiếu thì backend từ chối "Phạm vi này cần chọn đơn vị hoặc địa điểm").
- Thu hồi vai trò đặt ngày hết hiệu lực (không xóa bản ghi); dòng đã hết hạn hiện thẻ **Đã thu hồi**.
- Quyền mới của vai trò có hiệu lực với token mới: người dùng đang đăng nhập nhận quyền khi token được làm mới hoặc đăng nhập lại.
- Mật khẩu không bao giờ được trả về; tạo user và cập nhật mật khẩu yêu cầu mật khẩu tối thiểu 12 ký tự (API). Cập nhật mật khẩu sẽ thu hồi các refresh token đang hoạt động của tài khoản.
- Có thể liên kết hoặc đổi hồ sơ nhân viên cho tài khoản bằng cách chọn **mã · họ tên**; không nhập mã kỹ thuật. Một hồ sơ nhân viên chỉ được liên kết với tối đa một tài khoản. Danh sách lựa chọn ẩn các nhân viên đã liên kết với tài khoản khác; **Gỡ liên kết** chỉ bỏ quan hệ tài khoản–nhân viên, không xóa dữ liệu hai bên.
- Thao tác liên kết/gỡ liên kết cần `IAM_ADMIN`; để chọn nhân viên trên giao diện, tài khoản quản trị cần thêm `EMPLOYEE_READ` và phạm vi xem nhân viên phù hợp. API chỉ trả `userId` và `employeeId` khi liên kết thành công, không trả thông tin tài khoản khác.

## 3. Hướng dẫn sử dụng
### 3.1. Xem danh sách tài khoản
1. Mở **Tài khoản & phân quyền**, tab **Tài khoản & vai trò**. Bảng liệt kê tài khoản với các cột **Số điện thoại**, **Nhân viên**, **Vai trò**, **Trạng thái**, **Thao tác**. Vai trò hiện theo tên; tài khoản chưa được gán vai trò hiện **Chưa gán**. Nhân viên đã liên kết hiện theo dạng **mã · họ tên**; tài khoản chưa liên kết hiện **Chưa liên kết**.

### 3.2. Tạo tài khoản
1. Ở tab **Tài khoản & vai trò**, bấm **Tạo tài khoản** ở thanh tiêu đề page.
2. Có thể chọn hồ sơ nhân viên trước theo **mã · họ tên** nếu có quyền xem nhân viên; hồ sơ đã liên kết với tài khoản khác không xuất hiện. Nếu hồ sơ có số điện thoại, trường đăng nhập sẽ tự điền số đó và vẫn có thể chỉnh sửa.
3. Nhập số điện thoại đăng nhập (nếu chưa tự điền) và mật khẩu ban đầu (12–200 ký tự).
4. Bấm **Tạo tài khoản**. Thành công, tài khoản xuất hiện trong danh sách. Sau đó bấm **Vai trò** ở dòng tài khoản để gán vai trò và phạm vi truy cập.

### 3.3. Khóa hoặc mở lại tài khoản
1. Ở dòng tài khoản, mở menu **Thêm thao tác** rồi chọn **Khóa tài khoản** hoặc **Mở khóa tài khoản**.
2. Thành công: "Đã cập nhật trạng thái"; thẻ trạng thái đổi màu (xanh/đỏ). Tài khoản không `ACTIVE` bị từ chối khi đăng nhập (backend kiểm tra trạng thái ở bước đăng nhập).

### 3.4. Tạo vai trò
1. Ở tab **Tài khoản & vai trò**, bấm **Tạo vai trò** ở thanh tiêu đề page.
2. Nhập **Mã vai trò** (ví dụ `HR_PAYROLL`) và **Tên vai trò**, bấm **Tạo**.
3. Thành công: "Đã tạo vai trò". Muốn role có quyền, sửa ở tab **Quyền theo vai trò**.

### 3.5. Cập nhật mật khẩu
1. Ở dòng tài khoản, mở menu **Thêm thao tác** rồi chọn **Cập nhật mật khẩu**.
2. Nhập mật khẩu mới và nhập lại để xác nhận (12–200 ký tự), sau đó bấm **Cập nhật mật khẩu**.
3. Thành công: "Đã cập nhật mật khẩu"; các phiên đăng nhập hiện tại của tài khoản bị đăng xuất.

### 3.6. Xem quyền của vai trò
1. Mở tab **Quyền theo vai trò**, chọn vai trò ở danh sách bên trái (hiện tên vai trò và `số quyền đã có/tổng`).
2. Dùng ô **Tất cả nhóm** để chỉ xem một nhóm và ô **Tìm quyền...** để lọc theo mã hoặc tên quyền (kết hợp được). Dấu ✓ là vai trò có quyền, dấu – là không.

### 3.7. Sửa quyền của vai trò
1. Bấm **Chỉnh sửa**; các quyền chuyển thành checkbox, mỗi nhóm có checkbox chọn/bỏ cả nhóm.
2. Tick hoặc bỏ tick quyền; có thể chuyển qua lại giữa các vai trò, thay đổi được giữ đến khi lưu hoặc hủy. Vai trò có thay đổi hiện thẻ **Đã sửa**.
3. Bấm **Lưu (N vai trò)**. Thành công: "Đã cập nhật quyền". Bấm **Hủy** để bỏ thay đổi.

### 3.8. Gán vai trò cho người dùng
1. Ở tab **Tài khoản & vai trò**, mở menu **Thêm thao tác** rồi chọn **Quản lý vai trò**; hộp thoại **Vai trò của <số điện thoại>** mở ra: phía trên là biểu mẫu gán, phía dưới liệt kê các vai trò đã gán.
2. Chọn **Vai trò**, **Phạm vi dữ liệu**, chọn **Đơn vị** hoặc **Địa điểm** nếu phạm vi yêu cầu, chọn **Hiệu lực từ**, bấm **Gán vai trò**. Thành công: "Đã gán vai trò".

### 3.9. Thu hồi vai trò
1. Trong hộp thoại **Vai trò của ...**, ở dòng vai trò cần thu hồi bấm **Thu hồi** rồi xác nhận. Thành công: "Đã thu hồi vai trò".

### 3.10. Liên kết hoặc đổi nhân viên
1. Ở dòng tài khoản, mở menu **Thêm thao tác** rồi bấm **Liên kết nhân viên** hoặc **Đổi nhân viên**.
2. Chọn nhân viên theo **mã · họ tên**, rồi bấm **Lưu liên kết**. Nhân viên đã gắn với tài khoản khác không xuất hiện trong danh sách.
3. Thành công: "Đã liên kết nhân viên với tài khoản"; bảng hiển thị mã và họ tên mới.

### 3.11. Gỡ liên kết nhân viên
1. Ở tài khoản đã liên kết, mở menu **Thêm thao tác**, bấm **Gỡ liên kết nhân viên** và xác nhận.
2. Thành công: "Đã gỡ liên kết nhân viên"; tài khoản hiện **Chưa liên kết**. Hồ sơ nhân viên và tài khoản vẫn được giữ nguyên.

### Tour giới thiệu trang
Tour ngắn chỉ vào từng khu vực của trang: nút **Tạo tài khoản** và **Tạo vai trò**, hai tab **Tài khoản & vai trò** / **Quyền theo vai trò**, danh sách tài khoản. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Thẻ **Đang hoạt động** (xanh) | Tài khoản dùng được | — |
| Thẻ **Đã khóa** (đỏ) | Tài khoản bị khóa | Chọn lại **Đang hoạt động** nếu cần |
| Thông báo lỗi tạo role (hiện nguyên chuỗi lỗi) | Mã trùng hoặc sai định dạng | Đổi mã |
| Hộp lỗi trên đầu bảng | Không tải được danh sách user | Bấm thử lại |
| Lỗi khi lưu quyền (hiện nguyên chuỗi lỗi) | Quyền không tồn tại hoặc cố gỡ `IAM_ADMIN` khỏi ADMIN | Tải lại trang và chọn lại |
| Nút **Lưu** bị mờ | Chưa có thay đổi nào | Đổi ít nhất một ô |
| Không thấy menu / 403 | Không có `IAM_ADMIN` | Nhờ ADMIN |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách tài khoản | `GET /api/iam/admin/users` |
| Tạo tài khoản | `POST /api/iam/admin/users` (body: `phone`, `password`, tùy chọn `employeeId`) |
| Danh sách nhân viên để hiển thị/chọn | `GET /api/employees` |
| Liên kết hoặc đổi nhân viên | `PUT /api/iam/admin/users/{id}/employee` (body: `employeeId`) |
| Gỡ liên kết nhân viên | `DELETE /api/iam/admin/users/{id}/employee` |
| Đổi trạng thái | `PUT /api/iam/admin/users/{id}/status` |
| Cập nhật mật khẩu | `PUT /api/iam/admin/users/{id}/password` (body: `password`) |
| Tạo vai trò | `POST /api/iam/admin/roles` |
| Tải vai trò kèm quyền | `GET /api/iam/admin/roles` |
| Lưu quyền của vai trò | `PUT /api/iam/admin/roles/{id}/permissions` |
| Xem vai trò đã gán | `GET /api/iam/admin/users/{userId}/assignments` |
| Gán vai trò | `POST /api/iam/admin/users/{userId}/assignments` |
| Thu hồi vai trò | `DELETE /api/iam/admin/users/{userId}/assignments/{assignmentId}` |

## 6. Giới hạn đã biết
- Quyền thuộc nhóm mới phải thêm tên nhóm vào `PERMISSION_GROUP_LABELS`, nếu không cột **Nhóm** hiện mã tiền tố.
- Cột **Nhân viên** lấy từ danh sách nhân viên (`GET /api/employees`) nên cần quyền `EMPLOYEE_READ` và nhân viên nằm trong phạm vi bạn xem được; khi không có dữ liệu trong phạm vi, giao diện báo không thể tra hồ sơ. Tài khoản chưa gắn nhân viên hiện **Chưa liên kết**.
- Nếu không có quyền xem danh sách nhân viên, vẫn có thể xem các tài khoản và liên kết hiện có, nhưng giao diện không cho chọn nhân viên để thêm/thay liên kết.
- Các thay đổi mới (lưu quyền của vai trò, danh sách toàn bộ quyền) chưa có test tự động và chưa kiểm chứng với backend thật; giao diện chỉ được xem thử với dữ liệu giả.
- Lệnh `./crew upgrade` có thể gắn lại quyền mặc định đã gỡ (chưa kiểm chứng cách nó ghi `role_permissions`).
- Phạm vi `COMPANY` luôn là toàn bộ công ty, chưa có ô chọn một công ty cụ thể khi gán.
- Các thao tác khóa/mở tài khoản và gỡ liên kết đều yêu cầu xác nhận trong menu **Thêm thao tác**.
- Không có SSO/2FA trên page này (xem backend README, mục CO-17).

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-17 | Trỏ sang page Phân quyền cho việc gán role và sửa quyền role | — |
| 2026-10-17 | Gộp page Phân quyền vào Tài khoản & phân quyền; gán/thu hồi vai trò chuyển thành nút **Vai trò** trên từng tài khoản | — |
| 2026-10-17 | Ma trận quyền: thêm bộ lọc nhóm, cột Nhóm hiện tên nhóm, cột Quyền hiện tên trước mã | — |
| 2026-10-17 | Cột Employee ID đổi thành Mã nhân viên (lấy từ `employees.code`) | — |
| 2026-10-17 | Thẻ "Grant EMPLOYEE_READ" đổi thành "Phạm vi xem nhân viên của bạn", hiện theo loại phạm vi kèm giải thích | — |
| 2026-10-17 | Thiết kế lại tab quyền: bỏ ma trận ngang, chọn vai trò bên trái và gom quyền theo nhóm bên phải; đổi tên tab thành Quyền theo vai trò | — |
| 2026-10-17 | Bỏ ba thẻ tổng quan (Vai trò, Permission, Phạm vi xem nhân viên) ở tab Tài khoản & vai trò | — |
| 2026-10-17 | Nút **Tạo vai trò** chuyển lên hàng tiêu đề page (bên phải), chỉ hiện ở tab Tài khoản & vai trò | — |
| 2026-10-17 | UI không hiện mã kỹ thuật: trạng thái tài khoản hiện nhãn tiếng Việt; vai trò và quyền hiện tên (mã quyền chỉ xem khi rê chuột) | — |
| 2026-10-17 | Gán vai trò: chọn đơn vị/địa điểm theo tên, bảng hiện tên phạm vi; SELF không cần Scope ID; thêm endpoint `/iam/directory/employees-of-users` | — |
| 2026-10-24 | Thêm liên kết/đổi/gỡ hồ sơ nhân viên từ tài khoản bằng lựa chọn mã · họ tên | — |
| 2026-10-24 | Thêm hành động tạo tài khoản với hồ sơ nhân viên đứng trước và tự điền số điện thoại khi có | — |
| 2026-10-24 | Thêm cột tên vai trò, gom thao tác tài khoản vào menu more option và cho phép cập nhật mật khẩu | — |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
