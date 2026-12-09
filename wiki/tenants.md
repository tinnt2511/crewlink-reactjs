# Công ty & Pháp nhân

| | |
|---|---|
| **Đường dẫn** | `/organizations/tenants` |
| **Menu** | Tổ chức › Công ty & pháp nhân |
| **Quyền cần có** | Xem: `ORG_UNIT_READ`. Thêm công ty / Chỉnh sửa: `ORG_UNIT_WRITE` (vai trò mặc định: ADMIN, HR). Nút "Cấu hình" hiện với mọi người xem được page nhưng chỉ lưu được khi có `ORG_UNIT_WRITE` hoặc `EMPLOYEE_ASSIGNMENT_WRITE` |
| **Mã nguồn** | `src/pages/TenantsPage.tsx`, `src/components/TenantSettings.tsx` (ngăn kéo Cấu hình), `src/api/organizationApi.ts` |
| **Backend** | Module `organization` — `README.md` mục "Core issues #1, #2, #3"; `docs/api-reference.md` (`/api/organizations/tenants*`, `/api/settings/tenant`) |

## 1. Mục đích
Quản lý danh sách công ty / pháp nhân (tenant): mã, tên, mã số thuế, địa chỉ, người đại diện pháp luật. Mỗi công ty là gốc của cây tổ chức, nhân sự, địa điểm và cấu hình riêng. Từ page này cũng mở được cấu hình vận hành của từng công ty.

## 2. Nghiệp vụ và quy tắc
- **Mã công ty là định danh ổn định, duy nhất toàn hệ thống.** Tạo trùng mã: backend trả 400 "Mã tenant đã tồn tại: <mã>". Khi chỉnh sửa, ô "Mã công ty" bị khóa; backend cũng không đổi mã.
- **Chỉnh sửa chỉ đổi Tên công ty, Mã số thuế, Địa chỉ, Người đại diện pháp luật.** Giới hạn độ dài trên form: mã 50, tên 255, mã số thuế 30, địa chỉ 500, người đại diện 255.
- **Tạo công ty mới cần quyền COMPANY không giới hạn** (không bị gắn vào một công ty cụ thể). Người chỉ quản lý một công ty/phòng ban sẽ bị 403 khi tạo. Sửa công ty cần `ORG_UNIT_WRITE` với phạm vi bao phủ công ty đó.
- **Không có xóa công ty**: hệ thống không hard-delete và không cascade xóa dữ liệu nhân sự.
- **Cấu hình riêng của công ty không nằm trong thông tin pháp lý** mà là các key cài đặt (xem [settings](./settings.md)); bấm **Cấu hình** để mở ngăn kéo "Cấu hình: <tên công ty>" sửa chúng.
- Nút **Thêm công ty** và **Chỉnh sửa** chỉ hiện với người có `ORG_UNIT_WRITE`.
- Khi đang lưu, form bị khóa và không đóng được modal để tránh gửi trùng.
- Chế độ công ty của triển khai (`SINGLE` / `MULTIPLE`, cấu hình `CREWLINK_COMPANY_MODE` phía backend): page này luôn liệt kê toàn bộ công ty bất kể chế độ; chế độ chỉ ảnh hưởng công ty mặc định ở các page khác (xem [settings](./settings.md)).

## 3. Hướng dẫn sử dụng

### 3.1. Thêm công ty
1. Bấm **Thêm công ty**.
2. Nhập **Mã công ty** và **Tên công ty** (bắt buộc, không được chỉ có khoảng trắng).
3. Nhập tùy chọn **Mã số thuế**, **Địa chỉ**, **Người đại diện pháp luật**.
4. Bấm OK. Thành công: "Đã lưu thông tin công ty" và bảng được tải lại.

### 3.2. Chỉnh sửa thông tin pháp lý
1. Ở dòng cần sửa bấm **Chỉnh sửa**.
2. Sửa các trường (Mã công ty không sửa được), bấm OK.

### 3.3. Xem / sửa cấu hình công ty
1. Bấm **Cấu hình** ở dòng công ty.
2. Trong ngăn kéo, mỗi cài đặt là một thẻ; sửa giá trị rồi bấm **Lưu** ở chính thẻ đó. Thông báo "Đã lưu cấu hình".
3. Dòng chú thích dưới ô nhập cho biết "Cấu hình riêng công ty" hay "Giá trị mặc định". Chi tiết từng key xem [settings](./settings.md).

### Tour giới thiệu trang
Tour ngắn chỉ vào từng khu vực của trang: nút **Thêm công ty**, thông tin pháp lý (khi chỉ có một công ty) hoặc danh sách công ty. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Mã tenant đã tồn tại: …" (400) | Trùng mã công ty | Dùng mã khác |
| 403 khi bấm OK ở "Thêm công ty" | Thiếu quyền COMPANY không giới hạn | Nhờ ADMIN thực hiện |
| 404 "Không tìm thấy tenant" | Công ty đã không còn khi sửa | Tải lại trang |
| Khung lỗi kèm nút thử lại phía trên bảng | Không tải được danh sách | Bấm thử lại |
| Cột Mã số thuế / Địa chỉ / Người đại diện trống | Chưa nhập | Chỉnh sửa và bổ sung |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Xem danh sách | `GET /api/organizations/tenants` |
| Thêm công ty | `POST /api/organizations/tenants` |
| Chỉnh sửa | `PUT /api/organizations/tenants/{id}` |
| Cấu hình (mở ngăn kéo) | `GET /api/settings/tenant?tenantId=` |
| Cấu hình — Lưu | `PUT /api/settings/tenant` |

## 6. Giới hạn đã biết
- Không có xóa hoặc ngừng hoạt động công ty; không có tìm kiếm, phân trang.
- Không xác minh được: nếu một người chỉ có `ORG_UNIT_READ` bấm "Cấu hình" thì ngăn kéo hiện cài đặt nhưng form bị khóa (không lưu được).
- Backend yêu cầu GET danh sách công ty chỉ có `ORG_UNIT_READ`, chưa lọc theo công ty của người dùng (theo README backend: kiểm tra theo permission).
- Mã số thuế không được kiểm tra định dạng ở frontend; chỉ giới hạn độ dài.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
