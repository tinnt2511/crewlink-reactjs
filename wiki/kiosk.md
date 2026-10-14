# Kiosk chấm công (QR động)

| | |
|---|---|
| **Đường dẫn** | `/kiosk` |
| **Menu** | Không có trong menu (page công khai, mở trực tiếp trên thiết bị đặt tại cổng công trình) |
| **Quyền cần có** | Không dùng JWT, không đăng nhập. Xác thực bằng *key kiosk* do HR tạo (HR cần `ATTENDANCE_CONFIGURE` để tạo/xoay key) |
| **Mã nguồn** | `src/pages/KioskPage.tsx`; phần quản lý kiosk nằm ở `src/pages/SiteChannelsTab.tsx` (tab "Wifi & Kiosk QR" của trang Chấm công) |
| **Backend** | Module `attendance` — `docs/api-reference.md` (`GET /api/kiosk/qr`), README `attendance` mục QR động |

> **Đang tắt tạm thời (chưa có thiết bị):** route `/kiosk` bị tắt, truy cập sẽ về trang 404. Bật lại bằng cờ build `VITE_FEATURE_KIOSK_QR=true` (xem `src/config/features.ts`).

## 1. Mục đích
Biến một máy tính bảng/màn hình đặt ở cổng công trình thành "máy chấm công QR": màn hình liên tục hiển thị mã QR đổi mỗi khoảng 30 giây. Nhân viên mở ứng dụng CrewLink, quét mã để chấm công vào/ra đúng công trình mình được điều động. Người dùng page này là bảo vệ/quản lý công trình (chỉ cần nhập key một lần); HR là người tạo kiosk và cấp key.

## 2. Nghiệp vụ và quy tắc
- **Không cần đăng nhập.** Page gửi key trong header `X-Kiosk-Key`; key chính là thứ xác định kiosk thuộc công ty/công trình nào.
- **Key chỉ hiện một lần** khi HR tạo kiosk hoặc **Xoay key**; hệ thống chỉ lưu bản băm nên không xem lại được. Mất key thì HR phải xoay key và nhập key mới trên thiết bị.
- **Key lưu trong localStorage** của trình duyệt trên thiết bị (khóa `crewlink.kiosk.key`), nên tải lại trang không phải nhập lại. Nếu trình duyệt chặn lưu trữ, kiosk vẫn chạy nhưng mỗi lần tải lại phải nhập key lại.
- **Key sai, kiosk bị tắt, hoặc đã xoay key → server trả 401.** Page tự xóa key đã lưu và quay về màn "Thiết lập kiosk chấm công" kèm câu "Key không đúng hoặc kiosk đã bị tắt/xoay key.".
- **Mã QR đổi mỗi 30 giây** và server chỉ chấp nhận cửa sổ hiện tại cộng cửa sổ liền trước (tối đa khoảng 60 giây). Hậu quả: ảnh chụp màn hình gửi đi sẽ hết hạn nhanh, nhưng vẫn dùng được trong ≤60 giây (QR không gắn với người quét).
- **Xoay key** làm key cũ và mọi mã QR đang hiển thị mất hiệu lực ngay; kiosk phải nhập key mới.
- Page chỉ hiển thị mã; việc ghi nhận chấm công diễn ra khi nhân viên quét bằng app (`POST /punches/qr`), tuân theo luật điều động/công trình/tháng đã chốt như chấm công GPS.
- Tự làm mới đúng lúc hết cửa sổ (tối thiểu cách nhau 2 giây). Khi mạng lỗi: hiện "Mất kết nối, đang thử lại…" và thử lại sau mỗi 5 giây.

## 3. Hướng dẫn sử dụng

### 3.1. HR tạo kiosk và lấy key
1. Vào **Chấm công**, tab **Wifi & Kiosk QR** (cần `ATTENDANCE_CONFIGURE`), mục "Kiosk QR động".
2. Điền **Tên kiosk** (ví dụ "Kiosk cổng 1"), chọn công trình, bấm **Tạo kiosk**.
3. Hộp thoại "Key kiosk — chỉ hiển thị một lần" hiện key (dạng `kk_…`). Sao chép rồi bấm **Đã lưu key**.
4. Muốn cấp key mới: bấm **Xoay key** ở dòng kiosk và xác nhận "Cấp key mới?".

### 3.2. Thiết lập thiết bị kiosk
1. Mở `/kiosk` trên thiết bị (địa chỉ cũng được ghi trong tab Wifi & Kiosk QR).
2. Ở màn "Thiết lập kiosk chấm công", dán key vào ô (gợi ý `kk_…`).
3. Bấm **Bắt đầu** hoặc nhấn Enter. Nút bị vô hiệu khi ô trống.
4. Màn hình hiện tên kiosk, mã QR và dòng "Mã đổi sau N giây". Để thiết bị chạy liên tục; nhân viên quét mã bằng ứng dụng CrewLink.

### 3.3. Đổi key trên thiết bị
1. Bấm **Đổi key kiosk** (nút nhỏ dưới cùng). Key đã lưu bị xóa và quay về màn nhập key.
2. Nhập key mới rồi bấm **Bắt đầu**.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Key không đúng hoặc kiosk đã bị tắt/xoay key." | Server trả 401 | Nhờ HR kiểm tra kiosk còn bật không; lấy key mới bằng **Xoay key** nếu cần |
| "Đang lấy mã mới…" (QR mờ) | Mã hiện tại đã hết hạn, đang chờ mã mới | Chờ vài giây |
| "Mất kết nối, đang thử lại…" | Lỗi mạng/server (không phải 401) | Kiểm tra mạng của thiết bị; trang tự thử lại |
| "Mã đổi sau N giây" | Bình thường | — |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Hiển thị/làm mới QR | `GET /api/kiosk/qr` (header `X-Kiosk-Key`, không JWT) |
| Tạo kiosk / **Xoay key** / bật-tắt (ở tab Wifi & Kiosk QR) | `POST /api/attendance/tenants/{tenantId}/kiosks`, `POST .../kiosks/{id}/rotate-key`, `PUT .../kiosks/{id}` |
| Nhân viên quét QR (ngoài page này) | `POST /api/attendance/tenants/{tenantId}/punches/qr` |

## 6. Giới hạn đã biết
- QR không gắn với người quét: ai chụp màn hình gửi đồng nghiệp trong ≤60 giây vẫn dùng được; nên kết hợp GPS/camera ở công trình rủi ro (theo README backend).
- Backend chưa giới hạn tần suất cho `GET /api/kiosk/qr`.
- Key nằm trong localStorage của thiết bị, ai có quyền truy cập trình duyệt thiết bị đều đọc được; nên dùng thiết bị chuyên dụng.
- Page không có nút đăng xuất/thoát khỏi chế độ kiosk ngoài **Đổi key kiosk**.
- Chưa xác minh app di động quét QR (theo README backend, app quét chưa có); tài liệu này chỉ mô tả phía hiển thị.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-14 | Tắt route `/kiosk` (cờ tính năng `VITE_FEATURE_KIOSK_QR`) | — |
