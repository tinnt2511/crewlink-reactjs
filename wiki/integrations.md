# Tích hợp dữ liệu

| | |
|---|---|
| **Đường dẫn** | `/integrations` |
| **Menu** | Hệ thống › Tích hợp |
| **Quyền cần có** | Một trong `INTEGRATION_INGEST`, `INTEGRATION_EXPORT`, `INTEGRATION_MANAGE` để vào page. Mặc định: `INTEGRATION_INGEST` và `INTEGRATION_EXPORT` cho ADMIN, HR; `INTEGRATION_MANAGE` chỉ ADMIN. Mỗi tab hiện theo quyền riêng (xem mục 2) |
| **Mã nguồn** | `src/pages/IntegrationsPage.tsx` (+ `src/pages/ZkDevicesPanel.tsx`) |
| **Backend** | Module `integration` — `src/main/java/vn/crewlink/integration/README.md`, `docs/api-reference.md` mục "Integration, webhook và audit" |

> **Đang tắt tạm thời:** tab **Máy chấm công ZKTeco** (chưa có thiết bị) bị ẩn. Bật lại bằng cờ build `VITE_FEATURE_ZKTECO=true` (xem `src/config/features.ts`). Các mục mô tả ZKTeco bên dưới chỉ áp dụng khi cờ được bật; tab **Nhập sự kiện** cũng đang bị ẩn, bật lại bằng cờ `VITE_FEATURE_INGEST_EVENT=true`; các tab Xuất XLSX, Webhook vẫn dùng bình thường.

## 1. Mục đích
Đưa dữ liệu chấm công từ hệ thống ngoài vào CrewLink và đưa ra ngoài: kết nối **máy chấm công ZKTeco** (giao thức push ADMS/iclock), nhập từng sự kiện chuẩn hóa, nhập hàng loạt bằng file XLSX, xuất lượt chấm công ra XLSX và đăng ký **webhook** để hệ thống khác nhận thông báo mỗi khi có lượt chấm công mới. Người dùng chính là quản trị viên/HR phụ trách tích hợp. Page cần chọn **Công ty** trước; chưa chọn thì chỉ hiện "Chọn công ty để thao tác tích hợp."

## 2. Nghiệp vụ và quy tắc

### 2.1. Nguyên tắc chung
- Mọi nguồn (máy ZK, sự kiện, XLSX) đều đi vào cùng cổng ghi chấm công của module Chấm công, nên **mọi luật chấm công vẫn áp dụng**: công trình phải khớp điều động hiệu lực của nhân viên; chỉ nhận log trong **7 ngày** quá khứ và tối đa 5 phút tương lai; **không ghi vào tháng đã chốt**. Vi phạm bị từ chối (hoặc ghi nhận ở trạng thái "Bị từ chối" với máy ZK).
- Chống trùng: khóa `(công ty, nguồn, mã sự kiện ngoài)`. Gửi lại cùng mã và cùng nội dung → không tạo log trùng; cùng mã nhưng nội dung khác → 409.
- Log nhận xong kích hoạt tính lại công ngày của nhân viên như mọi lần chấm công. Sai giờ/công trình thì HR dùng tab "Nhập tay chấm công" ở page Chấm công (wiki `attendance`).

### 2.2. Máy chấm công ZKTeco (tab "Máy chấm công ZKTeco", hiện khi có `INTEGRATION_MANAGE` hoặc `INTEGRATION_INGEST`)
- Khối "Máy chấm công" (đăng ký máy) cần `INTEGRATION_MANAGE`; khối "PIN trên máy → nhân viên" và "Log nhận từ máy" cần `INTEGRATION_INGEST`.
- Cách hoạt động: **máy tự gọi về server** (cấu hình trên máy: Cloud Server / ADMS = địa chỉ và cổng của backend, giao thức HTTP, không cần đường dẫn). Các đường `/iclock/**` **không dùng đăng nhập**. Máy chỉ được phục vụ khi: **số serial đã đăng ký**, máy đang **Bật**, và nếu có **IP cho phép** thì IP kết nối phải khớp (một IP hoặc dải CIDR như `192.168.1.0/24`, nhiều giá trị ngăn bằng dấu phẩy). Máy lạ/tắt/sai IP đều nhận 403 giống nhau. Hệ thống không tin `X-Forwarded-For`; nếu đứng sau reverse proxy, proxy phải giữ IP gốc ở tầng mạng.
- **Serial là bí mật yếu** — nên luôn đặt IP cho phép hoặc cho máy đi qua VPN/mạng nội bộ. Serial hợp lệ gồm 4–60 ký tự chữ/số/`_`/`-`. Mỗi máy gắn một **Công trình**; log của máy được coi là phát sinh tại công trình đó.
- **Log thô bất biến**: mỗi dòng máy gửi lên được ghi nguyên vào kho log (duy nhất theo máy + PIN + thời điểm, nên máy gửi lại không tạo trùng) rồi mới xử lý; không sửa/xóa. Kết quả mỗi dòng (cột "Kết quả"): `Đã nhận` (đã vào chấm công), `Chưa gắn PIN` (chưa biết nhân viên nào), `Bị từ chối` (kèm lý do ở cột "Chi tiết", ví dụ ngoài công trình điều động, quá 7 ngày, tháng đã chốt, mã trạng thái lạ).
- **Máy luôn nhận phản hồi `OK`** kể cả khi dòng bị từ chối (vì máy sẽ gửi lại mãi nếu nhận lỗi); HR phải xem danh sách "Log nhận từ máy" để phát hiện dòng bị từ chối — hệ thống không tự báo.
- **Ghép PIN → nhân viên**: PIN không gắn thủ công sẽ được khớp với **mã nhân viên**. Phần "PIN trên máy → nhân viên" dùng để gắn thủ công (**Gắn PIN**) hoặc **Bỏ gắn**. Log của PIN chưa khớp được giữ lại; sau khi gắn PIN, bấm **Xử lý lại log chưa gắn PIN** để nhận chúng vào chấm công (thông báo "Đã nhận N log vào chấm công"). Log chưa gắn quá 7 ngày khi xử lý lại sẽ thành `Bị từ chối`.
- **Chiều vào/ra** (cột "Chiều vào/ra" ở danh sách máy, trường "Chiều" khi đăng ký):
  - `Theo mã máy` (`STATUS`): mã trạng thái 0/3/4 = Vào, 1/2/5 = Ra, mã khác bị từ chối.
  - `Tự đảo chiều (máy gửi 0)` (`AUTO_TOGGLE`): dành cho máy gửi 0 cho mọi lần chấm; đảo chiều so với lần chấm gần nhất trong 16 giờ (log đã bị hủy không tính), chưa có thì là Vào.
- **Múi giờ**: giờ trên máy là giờ địa phương không kèm múi giờ; hệ thống dùng "Múi giờ máy" nếu điền, không thì múi giờ công ty. Máy lệch giờ sẽ lệch công; log tương lai quá 5 phút bị từ chối.
- Cột "Kết nối": `Đang kết nối` nếu máy có liên lạc trong 30 phút gần nhất, ngược lại `Mất kết nối` kèm lần cuối.
- Tắt máy: công tắc "Bật" có hỏi xác nhận; máy tắt bị từ chối như máy lạ. Không có chức năng xóa máy.
- Hệ thống **bỏ qua** các bảng không phải chấm công (OPERLOG, ảnh chấm công, USERINFO…): không lưu ảnh/sinh trắc.

### 2.3. Nhập sự kiện (tab "Nhập sự kiện", cần `INTEGRATION_INGEST`)
- Dành cho adapter/hệ thống ngoài đã xác thực nguồn, hoặc kiểm thử. Điền: **Nhân viên** (chọn theo mã · họ tên), **Địa điểm** (chọn theo tên), **Nguồn** (Khuôn mặt, Wifi, Mã QR, Máy chấm công), **Chiều** (`IN`/`OUT`), **Mã sự kiện ngoài**, **Thời gian xảy ra** (chọn ngày giờ; hệ thống gửi đúng định dạng ISO 8601 kèm múi giờ) → **Tiếp nhận**. Giữ nguyên mã sự kiện khi gửi lại để không trùng.

### 2.4. Nhập XLSX (tab "Nhập XLSX", cần `INTEGRATION_INGEST`)
- File `.xlsx` tối đa 5 MB, **một sheet, tối đa 1000 dòng**, tiêu đề cột cố định: `employeeId`, `workSiteId`, `source`, `direction`, `externalEventId`, `occurredAt`. Ô công thức không được thực thi. **Cả file nằm trong một giao dịch**: một dòng lỗi thì toàn bộ file bị từ chối, không dòng nào được nhập.

### 2.5. Xuất XLSX (tab "Xuất XLSX", cần `INTEGRATION_EXPORT`)
- Chọn **Khoảng ngày** → **Tải XLSX** (tên file `crewlink-attendance-<từ>-<đến>.xlsx`). Tối đa 366 ngày và 100000 dòng; khoảng ngày tính theo múi giờ công ty. File chỉ chứa định danh và thời điểm, **không chứa GPS**; log đã bị hủy bởi điều chỉnh tay không được xuất.

### 2.6. Webhook (tab "Webhook", cần `INTEGRATION_MANAGE`)
- Mỗi webhook nhận sự kiện `attendance.punch.accepted` (có lượt chấm công mới được ghi; bản ghi trùng do retry không phát lại). **URL nhận** phải là HTTPS.
- Điều kiện triển khai: quản trị hệ thống phải cấu hình `crewlink.integration.webhook-allowed-hosts` (danh sách domain chính xác) và `crewlink.integration.webhook-encryption-key` trước khi đăng ký; mặc định không host nào được phép — đăng ký sẽ bị từ chối. Hệ thống từ chối host phân giải ra loopback/private/link-local, không dùng IP hay HTTP, không theo redirect.
- Đăng ký xong hiện hộp **"Bí mật webhook — chỉ hiển thị một lần"**: phải sao chép ngay (bấm "Đã lưu an toàn" để đóng); không xem lại được. Mất bí mật thì phải tắt webhook và đăng ký cái mới.
- Giao hàng **at-least-once**: tự thử lại theo lịch, tối đa 8 lần; bên nhận phải idempotent theo header `X-CrewLink-Event-Id`. Chữ ký trong `X-CrewLink-Signature: sha256=<HMAC-SHA256 hex>` tính trên nội dung (body UTF-8) bằng bí mật ở trên. Nội dung chỉ gồm `eventId`, `eventType`, `tenantId`, `punchId`, `occurredAt`, không có GPS.
- "Tắt" vô hiệu hóa webhook (nút chỉ hiện khi đang bật); "Lịch sử gửi" cho xem từng lần phát: mã sự kiện, trạng thái, số lần thử.

## 3. Hướng dẫn sử dụng

### 3.1. Đưa một máy ZKTeco vào hoạt động
1. Tại tab **Máy chấm công ZKTeco** (tài khoản có `INTEGRATION_MANAGE`), điền **Serial** (in trên máy), **Tên**, **Công trình**, **Chiều**, **IP cho phép** (nên điền), **Múi giờ máy** (nếu khác công ty) → **Đăng ký máy**.
2. Trên máy, trỏ Cloud Server / ADMS về địa chỉ và cổng HTTP của backend.
3. Chờ cột "Kết nối" chuyển `Đang kết nối`.
4. Ở "PIN trên máy → nhân viên": nếu PIN khác mã nhân viên, nhập **PIN** + chọn **Nhân viên** → **Gắn PIN**.
5. Cho nhân viên chấm thử; kiểm tra trong "Log nhận từ máy" (lọc theo khoảng ngày và kết quả) rằng dòng ở trạng thái `Đã nhận`.

### 3.2. Xử lý log chưa gắn PIN
1. Lọc "Log nhận từ máy" với kết quả `Chưa gắn PIN`.
2. Gắn PIN tương ứng cho nhân viên.
3. Bấm **Xử lý lại log chưa gắn PIN**. Nếu log đã quá 7 ngày sẽ thành `Bị từ chối` — nhờ HR nhập log tay bên page Chấm công.

### 3.3. Xuất chấm công / đăng ký webhook
1. Xuất: tab **Xuất XLSX** → chọn **Khoảng ngày** → **Tải XLSX**.
2. Webhook: tab **Webhook** → nhập **URL nhận** (HTTPS, host đã được cấu hình cho phép) → **Đăng ký** → lưu bí mật hiện ra → dùng "Lịch sử gửi" để kiểm tra.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Tích hợp dữ liệu**, **Các kênh tích hợp**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Máy `Mất kết nối` / "Chưa từng kết nối" | Không có liên lạc trong 30 phút / chưa bao giờ | Kiểm tra mạng, cấu hình ADMS, serial đã đăng ký, máy đang Bật, IP cho phép |
| Log `Chưa gắn PIN` | PIN không trùng mã nhân viên và chưa gắn tay | Gắn PIN rồi xử lý lại |
| Log `Bị từ chối` | Vi phạm luật chấm công (xem cột "Chi tiết") | Sửa nguyên nhân hoặc HR nhập log tay |
| Nhập XLSX báo lỗi | Sai tiêu đề/định dạng, quá 1000 dòng hoặc 5 MB, một dòng vi phạm luật | Sửa file; không có dòng nào được nhập một phần |
| Nhập sự kiện 409 | Mã sự kiện đã dùng với nội dung khác, hoặc tháng đã chốt | Dùng mã mới / không thể ghi vào tháng đã chốt |
| Đăng ký webhook bị từ chối | Chưa cấu hình host cho phép/khóa mã hóa, URL không HTTPS | Nhờ quản trị hệ thống cấu hình |
| Không thấy tab | Thiếu quyền tương ứng (mục 2) | Nhờ quản trị cấp quyền |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách / đăng ký máy | `GET/POST /api/integrations/tenants/{tenantId}/zk/devices` |
| Bật/tắt máy | `PUT /api/integrations/tenants/{tenantId}/zk/devices/{id}` |
| Danh sách / Gắn PIN / Bỏ gắn | `GET/POST …/zk/pins`, `DELETE …/zk/pins/{pin}` |
| Log nhận từ máy | `GET …/zk/events?from&to&result` |
| Xử lý lại log chưa gắn PIN | `POST …/zk/events/reprocess` |
| Máy gọi về (không đăng nhập) | `GET/POST /iclock/cdata`, `GET /iclock/getrequest`, `POST /iclock/devicecmd` |
| Tiếp nhận sự kiện | `POST …/attendance/events` |
| Nhập XLSX | `POST …/attendance/import` (multipart `file`) |
| Tải XLSX | `GET …/attendance/export?from&to` |
| Webhook | `GET/POST …/webhooks`, `PUT …/webhooks/{id}/disable`, `GET …/webhooks/{id}/deliveries` |

## 6. Giới hạn đã biết
- **Tích hợp ZKTeco chưa được thử trên máy thật**: giao thức viết theo tài liệu ADMS phổ biến và mới chỉ kiểm thử bằng request giả lập. Firmware khác nhau có thể gửi định dạng khác (OPERLOG, ảnh, mã hóa `Encrypt=1`); cần thử với máy thực tế trước khi dùng sản xuất.
- Chưa có: gửi lệnh xuống máy (đồng bộ giờ, thêm/xóa người dùng), nhận ảnh chấm công, cảnh báo máy mất kết nối quá 30 phút (chỉ có nhãn kết nối), Hikvision/camera AI. Nhiều máy cũ chỉ hỗ trợ HTTP, không HTTPS.
- Tab "Nhập XLSX" không có file mẫu để tải và không báo từng dòng lỗi trên giao diện (chỉ hiện thông báo lỗi từ backend); không xác minh được định dạng từng thông báo.
- Bảng webhook hiển thị tên sự kiện/URL/trạng thái; bảng "Lịch sử gửi" chỉ có mã sự kiện, trạng thái, lần thử. Webhook chỉ có một loại sự kiện (`attendance.punch.accepted`); không có thử gửi, sửa URL hay đăng ký lại bí mật.
- Nhập sự kiện qua giao diện không gửi toạ độ GPS (API có nhận trường này).
- Danh sách máy không hiển thị tên công trình nếu tài khoản thiếu `WORKSITE_READ` (khi đó hiện mã) và ô chọn công trình bị khóa kèm thông báo "Không có công trình khả dụng".
- Chưa kiểm chứng từng thông báo lỗi chi tiết với backend chạy thật.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-14 | Tắt hiển thị tab Máy chấm công ZKTeco (cờ tính năng `VITE_FEATURE_ZKTECO`) | — |
| 2026-10-17 | Nhập sự kiện: chọn nhân viên theo mã thay vì nhập UUID | — |
| 2026-10-17 | Hiển thị nhãn tiếng Việt thay cho mã trạng thái/loại thô (`src/constants/labels.ts`) | — |
| 2026-10-17 | Địa điểm chọn theo tên thay vì nhập UUID; ô chọn công ty/công trình không còn ô nhập UUID dự phòng | — |
| 2026-10-25 | Tạm ẩn tab Nhập sự kiện (cờ tính năng `VITE_FEATURE_INGEST_EVENT`) | — |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
