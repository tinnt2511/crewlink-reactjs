# Địa điểm & Công trình

| | |
|---|---|
| **Đường dẫn** | `/organizations/worksites` |
| **Menu** | Tổ chức › Địa điểm & công trình |
| **Quyền cần có** | Xem: `WORKSITE_READ`. Thêm / Chỉnh sửa: `WORKSITE_WRITE` (vai trò mặc định: ADMIN, HR; xem được: ADMIN, HR, MANAGER, EMPLOYEE) |
| **Mã nguồn** | `src/pages/WorkSitesPage.tsx`, `src/api/workSiteApi.ts` |
| **Backend** | Module `organization` — `README.md` mục "Cơ cấu hiệu lực và công trình"; `docs/api-reference.md` (`/api/organizations/worksites*`) |

## 1. Mục đích
Quản lý danh mục địa điểm làm việc / công trình của từng công ty: tên, địa chỉ, tọa độ GPS và bán kính geofence. Dữ liệu này được dùng để xác minh chấm công bằng GPS và để điều động nhân sự tới nơi làm việc. HR/Admin cập nhật; các vai trò khác chỉ xem.

## 2. Nghiệp vụ và quy tắc
- **Mỗi địa điểm thuộc đúng một công ty**, chọn khi tạo và không đổi sau đó. Danh sách chỉ hiện địa điểm của công ty đang chọn.
- **Vĩ độ từ -90 đến 90, Kinh độ từ -180 đến 180.** Vi phạm: form báo "Vĩ độ từ -90 đến 90" / "Kinh độ từ -180 đến 180"; nếu vẫn gửi lên, backend trả 400.
- **Bán kính Geofence là số nguyên mét, tối thiểu 1.** Khi tạo mới, để trống sẽ lấy 100 mét. Vi phạm: "Bán kính là số nguyên từ 1 mét" (form) hoặc 400 (server).
- **Tọa độ và bán kính là tùy chọn**, nhưng địa điểm thiếu tọa độ/bán kính không có vùng geofence để đối chiếu; cột tương ứng hiện "—". Hậu quả đối với chấm công GPS tại địa điểm đó không được kiểm chứng trên page này.
- **Trạng thái chỉ nhận `ACTIVE` ("Đang hoạt động") hoặc `INACTIVE` ("Tạm dừng")**; giá trị khác bị backend từ chối (400). Trạng thái chỉ sửa được khi chỉnh sửa, địa điểm mới luôn bắt đầu ở "Đang hoạt động".
- **Ghi cần `WORKSITE_WRITE` và phạm vi COMPANY phù hợp công ty của địa điểm**; thiếu quyền trả 403. Nút "Thêm Địa điểm Mới" và "Chỉnh sửa" bị vô hiệu hóa khi không có quyền ghi.
- Không có xóa: muốn ngừng dùng thì đặt "Tạm dừng". Địa điểm không tìm thấy trả 404.
- Mỗi lần tạo/sửa phát sự kiện thay đổi địa điểm để các module khác (đồ thị) đồng bộ.

## 3. Hướng dẫn sử dụng

### 3.1. Xem danh sách
1. Vào menu **Địa điểm & Công trình**.
2. Nếu hệ thống có nhiều công ty, chọn công ty ở ô chọn trên đầu trang.
3. Bảng có các cột: Tên Địa điểm / Công trình (kèm địa chỉ), Tọa độ GPS (5 chữ số thập phân), Bán kính Geofence (mét), Trạng thái, Thao tác. Phân trang 10 dòng, hiện "Tổng cộng N địa điểm/công trình".

### 3.2. Thêm địa điểm
1. Bấm **Thêm Địa điểm Mới**.
2. Nhập **Tên địa điểm / Công trình** (bắt buộc), **Địa chỉ cụ thể** (tùy chọn).
3. Nhập **Vĩ độ (Latitude)**, **Kinh độ (Longitude)** (ví dụ 10.776889 / 106.700806) và **Bán kính Geofence (mét)** (mặc định 100).
   Có bản đồ ngay trong hộp thoại: bấm lên bản đồ để chọn tọa độ, vòng xanh vẽ bán kính geofence. Bản đồ dùng ô nền OpenStreetMap nên cần kết nối internet.
4. Bấm OK. Thành công: "Đã tạo địa điểm <tên> thành công!".

### 3.3. Chỉnh sửa / tạm dừng địa điểm
1. Bấm **Chỉnh sửa** ở dòng cần sửa.
2. Đổi các trường cần thiết; ô **Trạng thái hoạt động** chọn "Đang hoạt động (ACTIVE)" hoặc "Tạm dừng (INACTIVE)".
3. Bấm OK. Thành công: "Đã cập nhật <tên> thành công!".

### Tour giới thiệu trang
Tour ngắn chỉ vào từng khu vực của trang: nút **Thêm Địa điểm Mới** (vùng định vị dùng cho chấm công GPS) và danh sách địa điểm. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Badge "Đang hoạt động" (xanh) | Địa điểm `ACTIVE` | — |
| Badge "Tạm dừng" (xám) | Địa điểm `INACTIVE` | Chỉnh sửa để bật lại |
| Tọa độ / bán kính hiện "—" | Chưa nhập | Chỉnh sửa và bổ sung |
| "Lỗi khi tạo địa điểm" / "Lỗi khi cập nhật địa điểm" | Server từ chối mà không kèm nội dung chi tiết | Kiểm tra lại giá trị, thử lại |
| Nội dung lỗi từ server (400/403/404) | Giá trị ngoài miền cho phép, thiếu quyền, hoặc địa điểm không còn | Làm theo thông báo |
| Nút xám | Thiếu `WORKSITE_WRITE` hoặc chưa có công ty | Nhờ ADMIN/HR |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tải danh sách công ty (ô chọn) | `GET /api/organizations/tenants` |
| Xem danh sách | `GET /api/organizations/worksites?tenantId=` |
| Thêm Địa điểm Mới | `POST /api/organizations/worksites` |
| Chỉnh sửa | `PUT /api/organizations/worksites/{id}` |

## 6. Giới hạn đã biết
- Không có xóa địa điểm, tìm kiếm, lọc theo trạng thái hay chọn tọa độ trên bản đồ; tọa độ phải nhập tay.
- Page không hiển thị lỗi tải danh sách (không có nút thử lại); lỗi tải chỉ thấy là bảng trống.
- Không xác minh được cách module chấm công dùng bán kính này so với cấu hình `attendance.default_radius_m` ở trang Cài đặt (xem [settings](./settings.md)): khi nào lấy bán kính của địa điểm, khi nào lấy bán kính mặc định.
- Không xác minh được hành vi chấm công/điều động đối với địa điểm "Tạm dừng".
- Ô chọn công ty chỉ hiện khi có hơn một công ty; chưa xét chế độ một/nhiều công ty của backend ở page này.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
