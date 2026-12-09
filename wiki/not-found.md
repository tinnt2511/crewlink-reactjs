# Không tìm thấy trang (404)

| | |
|---|---|
| **Đường dẫn** | `/404` (mọi đường dẫn không khớp route nào được chuyển hướng về đây) |
| **Menu** | Không có |
| **Quyền cần có** | Không cần đăng nhập (route nằm ngoài `RequireAuth`) |
| **Mã nguồn** | `src/pages/NotFoundPage.tsx`; route trong `src/App.tsx` |
| **Backend** | Không gọi API |

## 1. Mục đích
Hiển thị thông báo khi người dùng gõ sai đường dẫn hoặc mở liên kết cũ không còn tồn tại, kèm nút quay về trang chủ.

## 2. Nghiệp vụ và quy tắc
- Route `*` dùng `Navigate to="/404" replace`: URL gõ sai bị **thay** bằng `/404` (không giữ lại URL sai trong lịch sử, nên nút Back không quay lại URL sai).
- Page nằm ngoài vùng yêu cầu đăng nhập, nên người chưa đăng nhập gõ sai đường dẫn cũng thấy 404 thay vì bị đưa tới `/login`.
- Phân biệt với trường hợp **không đủ quyền**: route có thật nhưng thiếu permission được xử lý bởi `RequirePermission`, không hiện trang 404 này.
- Route công khai `/login`, `/login/sso`, `/kiosk` vẫn khớp trước nên không rơi vào 404.
- Tải lại trang (F5) hoặc mở thẳng một URL sâu (vd `/employees`, `/chat/<id>`): máy chủ web trả về `index.html` cho mọi đường dẫn không phải tệp tĩnh và không phải `/api/*` (Vercel: rewrite trong `vercel.json`; Docker/nginx: `try_files` trong `nginx.conf.template`), sau đó ứng dụng tự định tuyến. Chỉ đường dẫn không khớp route nào mới về trang 404 này.

## 3. Hướng dẫn sử dụng

### 3.1. Quay lại làm việc
1. Đọc thông báo "404 — Trang không tồn tại.".
2. Bấm **Về trang chủ** để sang `/`. Nếu chưa đăng nhập, bạn sẽ được đưa tiếp tới `/login`.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "404 / Trang không tồn tại." | Đường dẫn không có trong hệ thống | Kiểm tra lại địa chỉ hoặc dùng menu bên trái |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Không có | — |

## 6. Giới hạn đã biết
- Trang không nhắc lại đường dẫn người dùng đã gõ và không có gợi ý tìm kiếm.
- Nút **Về trang chủ** là liên kết bên trong nút; chưa kiểm tra hành vi khi nhấp ngoài vùng chữ liên kết.
- SPA fallback trên Vercel mới được kiểm bằng cấu hình (`vercel.json`) và build cục bộ; cần thử lại sau khi deploy bằng cách tải lại một trang sâu.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-12-09 | Sửa lỗi 404 của Vercel khi tải lại trang hoặc mở thẳng URL sâu: thêm rewrite SPA fallback về `/index.html` trong `vercel.json` | |
