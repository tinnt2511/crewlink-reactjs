# Đăng nhập

| | |
|---|---|
| **Đường dẫn** | `/login` và `/login/sso` |
| **Menu** | Không có (page công khai, nằm ngoài khung `AppLayout`) |
| **Quyền cần có** | Không cần đăng nhập. Mọi route khác chuyển về `/login` nếu chưa có phiên |
| **Mã nguồn** | `src/pages/LoginPage.tsx` (+ `src/auth/AuthContext.tsx`, `src/auth/RequireAuth.tsx`, `src/api/authApi.ts`) |
| **Backend** | Module `iam` — `docs/api-reference.md` mục "Đăng nhập và lỗi" và "IAM và cấu hình"; README `iam` mục "CO-17" |

## 1. Mục đích
Cổng vào của hệ thống quản trị CrewLink. Người dùng đăng nhập bằng **số điện thoại + mật khẩu** do quản trị cấp; nếu tài khoản bật xác thực hai lớp (TOTP) thì nhập thêm mã 6 chữ số; nếu công ty cấu hình SSO (OIDC) thì có thêm nút đăng nhập bằng SSO. Route `/login/sso` là điểm quay về sau khi nhà cung cấp danh tính (IdP) xác thực xong.

## 2. Nghiệp vụ và quy tắc
- **Tài khoản do quản trị cấp, không có tự đăng ký hay quên mật khẩu** trên giao diện. Số điện thoại đăng nhập là số của bảng tài khoản (`users`), không phải số liên hệ trong hồ sơ nhân viên.
- **Sai số điện thoại, sai mật khẩu hoặc tài khoản không ở trạng thái ACTIVE (vd bị khóa) đều trả cùng một thông báo** "Sai số điện thoại hoặc mật khẩu" (401) để không lộ tài khoản có tồn tại hay không. Hậu quả: không vào được, phải nhờ quản trị kiểm tra trạng thái tài khoản ở "Tài khoản & phân quyền".
- **Xác thực hai lớp**: nếu tài khoản đã bật 2FA, bước đăng nhập mật khẩu chưa cấp phiên mà trả một *challenge* (HTTP 202). Form chuyển sang ô "Mã xác thực 2 lớp". Theo README backend, challenge dùng một lần, sống 5 phút và tối đa 5 lần nhập sai; quá hạn hoặc quá số lần thì phải đăng nhập lại từ đầu.
- **Mã TOTP**: đúng 6 chữ số (ô nhập báo "Nhập 6 chữ số" nếu sai định dạng), chu kỳ 30 giây, backend chấp nhận lệch ±1 bước và **không cho dùng lại một mã đã được chấp nhận** — nếu vừa dùng mã đó, hãy chờ mã kế tiếp.
- **SSO chỉ hiện khi backend báo đã bật** (`enabled`). SSO không tự tạo tài khoản: tài khoản CrewLink phải được liên kết trước với issuer/subject bởi người có quyền `IAM_SSO_LINK`. Chưa liên kết thì đổi mã thất bại và hiện "Đăng nhập SSO không thành công" (hoặc chi tiết lỗi từ server).
- **Định tuyến trên Vercel**: các request `/api/*` được rewrite về backend production; khi bắt đầu SSO, trình duyệt chuyển thẳng sang domain backend để callback OAuth giữ đúng host. Callback hoàn tất đưa người dùng về `/login/sso` trên frontend.
- **Mã SSO dùng một lần, sống 60 giây** (README backend). Mã được trả về qua phần fragment của URL (`#code=...`); trang đọc mã, xóa fragment khỏi thanh địa chỉ ngay, rồi mới gọi đổi lấy token. Tải lại trang `/login/sso` sau đó sẽ không còn mã nên không làm gì.
- **Token**: access token (JWT, 15 phút) và refresh token được lưu ở trình duyệt; khi access token hết hạn, lớp gọi API tự dùng refresh token để gia hạn, nếu thất bại thì xóa phiên và bị đưa về `/login`. Quyền của người dùng lấy từ JWT, nên quyền mới được cấp chỉ có hiệu lực sau khi gia hạn/đăng nhập lại.
- **Quay lại trang đang xem**: nếu bị đưa tới `/login` từ một route khác, sau khi đăng nhập mật khẩu/2FA thành công hệ thống chuyển về đúng route đó; ngược lại về `/`. Đăng nhập SSO luôn về `/`.
- Đổi sang tài khoản khác sẽ xóa toàn bộ dữ liệu cache của phiên cũ trước khi hiển thị.

## 3. Hướng dẫn sử dụng

### 3.1. Đăng nhập bằng mật khẩu
1. Mở `/login`.
2. Nhập **Số điện thoại** (ví dụ 0912345678) và **Mật khẩu**; cả hai bắt buộc ("Vui lòng nhập số điện thoại", "Vui lòng nhập mật khẩu").
3. Bấm **Đăng nhập**. Thành công: thông báo "Đăng nhập thành công!" và chuyển trang.

### 3.2. Đăng nhập khi có xác thực hai lớp
1. Làm bước 3.1; thông báo "Nhập mã xác thực từ ứng dụng của bạn" xuất hiện và form đổi sang ô **Mã xác thực 2 lớp**.
2. Mở ứng dụng xác thực (Google Authenticator, v.v.), nhập mã 6 chữ số hiện tại.
3. Bấm **Xác nhận và đăng nhập**. Sai mã: "Mã xác thực không hợp lệ" (hoặc chi tiết lỗi từ server).
4. Muốn làm lại từ đầu hoặc đổi tài khoản: bấm **Dùng tài khoản khác** để quay về form mật khẩu.

### 3.3. Đăng nhập bằng SSO
1. Ở `/login`, bấm **Đăng nhập bằng SSO** (chỉ thấy khi SSO đã bật). Trình duyệt chuyển sang IdP của công ty.
2. Xác thực tại IdP; IdP đưa bạn về `/login/sso`, trang tự đổi mã lấy phiên rồi chuyển về `/`.
3. Nếu tài khoản có bật 2FA, form mã xác thực 2 lớp hiện ra trên `/login/sso`; nhập mã như mục 3.2.
4. Nếu lỗi, thông báo "Đăng nhập SSO không thành công" hiện lên; quay lại `/login` thử lại hoặc dùng mật khẩu.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Sai số điện thoại hoặc mật khẩu" | Sai thông tin hoặc tài khoản không ACTIVE | Kiểm tra lại; nhờ quản trị kiểm tra trạng thái tài khoản |
| "Nhập 6 chữ số" | Mã 2FA không đúng định dạng | Chỉ nhập đúng 6 chữ số |
| "Mã xác thực không hợp lệ" | Mã sai, đã dùng, hoặc challenge hết hạn/quá 5 lần sai | Chờ mã mới; nếu vẫn lỗi, bấm **Dùng tài khoản khác** để đăng nhập lại |
| "Đăng nhập SSO không thành công" | Mã SSO hết hạn/đã dùng hoặc tài khoản chưa được liên kết SSO | Thử lại từ nút SSO; nhờ người có `IAM_SSO_LINK` liên kết tài khoản |
| Không thấy nút SSO | SSO chưa cấu hình (hoặc gọi cấu hình lỗi) | Dùng mật khẩu; nhờ quản trị hệ thống cấu hình OIDC |
| Bị đưa về `/login` khi đang làm việc | Phiên/refresh token hết hạn hoặc bị thu hồi (vd bật/tắt 2FA thu hồi refresh token) | Đăng nhập lại |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| **Đăng nhập** | `POST /api/auth/login` (200 = token; 202 = cần 2FA) |
| **Xác nhận và đăng nhập** | `POST /api/auth/2fa/verify` `{challengeToken, code}` |
| Kiểm tra có hiện nút SSO | `GET /api/auth/sso/config` |
| **Đăng nhập bằng SSO** | Chuyển trình duyệt tới `authorizationUrl` do config trả về |
| Đổi mã SSO ở `/login/sso` | `POST /api/auth/sso/exchange` `{code}` |
| Gia hạn phiên tự động | `POST /api/auth/refresh` |
| Đăng xuất (từ menu người dùng) | `POST /api/auth/logout` |

## 6. Giới hạn đã biết
- Không có chức năng quên/đổi mật khẩu và tự đăng ký trên giao diện web.
- Sau khi thất bại 2FA đủ số lần, giao diện chỉ hiện thông báo lỗi chung của server; không có đếm số lần còn lại.
- Hộp "Tài khoản mẫu" (`0900000001` / `Admin@123456`) chỉ hiện khi chạy bản dev (`npm run dev`); bản build production không có hộp này. Dữ liệu seed vẫn chứa tài khoản đó, nên môi trường thật cần đổi mật khẩu hoặc vô hiệu hóa tài khoản seed.
- Đăng nhập SSO luôn về `/` (không nhớ route trước đó). Vòng OIDC thực tế với IdP bên ngoài không được kiểm chứng trong phạm vi tài liệu này.
- Chưa xác minh cơ chế khóa tài khoản sau nhiều lần nhập sai mật khẩu (không thấy trong luồng đăng nhập backend đã đọc).

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-14 | Ẩn hộp "Tài khoản mẫu" khỏi bản production (chỉ hiện khi chạy dev) | — |
| 2026-12-09 | Định tuyến API, SSO và WebSocket tới backend production Vercel | — |
