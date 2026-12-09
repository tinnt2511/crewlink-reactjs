# Quyền hạn của tôi

| | |
|---|---|
| **Đường dẫn** | `/account/permissions` |
| **Menu** | Không nằm trong menu bên trái; vào từ menu người dùng ở góc trên (dropdown) › Quyền hạn |
| **Quyền cần có** | Chỉ cần đã đăng nhập (route trong `RequireAuth`, không có `RequirePermission`); mọi vai trò đều xem được |
| **Mã nguồn** | `src/pages/AccountPermissionsPage.tsx` (dữ liệu từ `useAuth()`: `user.permissions`, `permissionLabel`) |
| **Backend** | Module `iam` — quyền lấy cùng phiên đăng nhập (`/api/session`), không có endpoint riêng |

## 1. Mục đích
Cho người dùng xem toàn bộ quyền đã được cấp cho tài khoản của mình, gom theo nhóm nghiệp vụ, để biết vì sao một menu hoặc nút có hoặc không hiển thị.

## 2. Nghiệp vụ và quy tắc
- Chỉ xem, không có thao tác sửa. Quyền do quản trị cấp tại trang **Tài khoản & phân quyền**.
- Quyền hiển thị bằng nhãn tiếng Việt, gom theo nhóm (Chấm công, Nhân viên, Bảng lương...); không hiện mã kỹ thuật.
- Dữ liệu lấy từ phiên đăng nhập và được làm mới khi phiên làm mới, nên thay đổi quyền phản ánh sau tối đa khoảng 1 phút hoặc khi đăng nhập lại.
- Tiêu đề hiện tổng số quyền đang có.

## 3. Hướng dẫn sử dụng
1. Bấm tên/avatar người dùng ở góc trên, chọn **Quyền hạn**.
2. Xem danh sách quyền theo nhóm; gõ vào ô **Tìm quyền theo tên** để lọc.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Quyền hạn của tôi**, **Tìm quyền**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Tài khoản chưa được cấp quyền nào." | Tài khoản chưa có quyền | Liên hệ quản trị để được cấp quyền |
| "Không có quyền khớp từ khóa." | Từ khóa tìm không khớp quyền nào | Đổi từ khóa hoặc xóa ô tìm |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách quyền và nhãn | Lấy từ phiên đăng nhập (`sessionApi.get`), không gọi thêm endpoint |

## 6. Giới hạn đã biết
- Chỉ hiện quyền, chưa hiện vai trò hay phạm vi (đơn vị, điểm làm việc) áp dụng cho từng quyền.
- Quyền chưa có nhãn trong phiên sẽ hiển thị theo mã.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-25 | Tạo page xem quyền hạn của tài khoản (thay cho tooltip ở menu người dùng) | — |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
