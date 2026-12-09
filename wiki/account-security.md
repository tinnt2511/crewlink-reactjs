# Bảo mật tài khoản

| | |
|---|---|
| **Đường dẫn** | `/account/security` |
| **Menu** | Không nằm trong menu bên trái; vào từ menu người dùng ở góc trên (dropdown) › Bảo mật tài khoản |
| **Quyền cần có** | Chỉ cần đã đăng nhập (route trong `RequireAuth`, không có `RequirePermission`); mọi vai trò đều dùng được |
| **Mã nguồn** | `src/pages/AccountSecurityPage.tsx` (+ `src/api/authApi.ts`) |
| **Backend** | Module `iam` — `docs/api-reference.md` mục "IAM và cấu hình" (`/api/auth/2fa/*`); README `iam` mục "CO-17" |

## 1. Mục đích
Cho người dùng tự bật hoặc tắt **xác thực hai lớp (2FA) bằng TOTP** (ứng dụng như Google Authenticator) cho tài khoản của mình. Sau khi bật, mỗi lần đăng nhập bằng mật khẩu hoặc SSO đều phải nhập thêm mã 6 chữ số.

## 2. Nghiệp vụ và quy tắc
- **Trạng thái** hiển thị ở dòng "Trạng thái xác thực hai lớp: Đã bật / Chưa bật" (lấy từ server khi mở page).
- **Bật 2FA gồm hai bước**: (1) nhập mật khẩu để lấy khóa thiết lập; (2) nhập mã 6 chữ số đầu tiên từ ứng dụng để xác nhận. 2FA chỉ có hiệu lực sau bước 2.
- **Khóa thiết lập chỉ có hiệu lực 10 phút.** Quá hạn mà chưa xác nhận thì phải bắt đầu lại; xác nhận muộn sẽ bị server từ chối và hiện lỗi.
- **Cả bật và tắt đều yêu cầu mật khẩu** (xác nhận lại danh tính). Mật khẩu sai → thông báo lỗi từ server, không thay đổi gì.
- **Tắt 2FA yêu cầu thêm mã 6 chữ số hiện tại** trong ứng dụng; mã phải đúng định dạng 6 chữ số (ô nhập chặn mã sai định dạng).
- **Bật hoặc tắt 2FA thu hồi các refresh token hiện có** (README backend): các phiên khác của bạn sẽ phải đăng nhập lại khi access token (15 phút) hết hạn; phiên hiện tại cũng có thể bị đưa về đăng nhập sau khi token hết hạn.
- Mã TOTP đã dùng không được dùng lại (chống replay); nếu vừa dùng mã đó, chờ mã mới.
- Nếu máy chủ chưa cấu hình khóa mã hóa MFA (`CREWLINK_MFA_ENCRYPTION_KEY`), bước thiết lập báo lỗi cấu hình trong khi đăng nhập thường vẫn hoạt động. Liên hệ quản trị hệ thống.

## 3. Hướng dẫn sử dụng

### 3.1. Bật xác thực hai lớp
1. Bấm tên/avatar người dùng ở góc trên, chọn **Bảo mật tài khoản**.
2. Ở ô **Xác nhận mật khẩu**, nhập mật khẩu hiện tại rồi bấm **Bắt đầu thiết lập** (thông báo "Đã tạo mã thiết lập").
3. Thêm tài khoản vào ứng dụng xác thực: nhập khóa hiển thị (có nút sao chép) hoặc bấm "Sao chép liên kết otpauth" để dán vào ứng dụng hỗ trợ.
4. Nhập mã 6 chữ số hiện trong ứng dụng vào ô **Mã 6 chữ số đầu tiên**, bấm **Xác nhận**. Thông báo "Đã bật xác thực hai lớp" và trạng thái chuyển thành "Đã bật".

### 3.2. Tắt xác thực hai lớp
1. Vào **Bảo mật tài khoản** khi trạng thái là "Đã bật".
2. Nhập **Mật khẩu** và **Mã 6 chữ số trong ứng dụng**.
3. Bấm **Tắt xác thực hai lớp**. Thông báo "Đã tắt xác thực hai lớp".

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Xác thực hai lớp**, **Trạng thái và thao tác**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Không thể cập nhật xác thực hai lớp" | Lỗi không có chi tiết từ server | Thử lại; nếu lặp lại, báo quản trị |
| Lỗi mật khẩu/mã từ server | Mật khẩu sai, mã TOTP sai hoặc đã dùng, khóa thiết lập quá 10 phút | Kiểm tra lại, chờ mã mới hoặc bắt đầu thiết lập lại |
| Lỗi cấu hình khi bắt đầu thiết lập | Server chưa có khóa mã hóa MFA | Báo quản trị hệ thống |
| Đang lấy trạng thái (hiện "Chưa bật") | Dữ liệu trạng thái chưa tải xong hoặc lỗi tải | Tải lại trang; lưu ý page hiển thị "Chưa bật" mặc định khi chưa có dữ liệu |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Hiển thị trạng thái | `GET /api/auth/2fa/status` |
| **Bắt đầu thiết lập** | `POST /api/auth/2fa/setup` `{password}` (trả secret và otpauth URI) |
| **Xác nhận** | `POST /api/auth/2fa/confirm` `{code}` |
| **Tắt xác thực hai lớp** | `POST /api/auth/2fa/disable` `{password, code}` |

## 6. Giới hạn đã biết
- Không có mã QR để quét: chỉ có khóa văn bản và liên kết otpauth, người dùng phải nhập tay vào ứng dụng.
- Không có mã dự phòng (recovery codes) và không có luồng khôi phục khi mất thiết bị; chưa xác minh quy trình quản trị gỡ 2FA cho người dùng.
- Page chưa xử lý lỗi khi tải trạng thái (hiện "Chưa bật" nếu tải lỗi) nên có thể gây hiểu nhầm.
- Page không có chức năng đổi mật khẩu.
- Thông báo lỗi chi tiết cho từng trường hợp (sai mật khẩu, sai mã) do server quyết định; chưa liệt kê đầy đủ nội dung.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
