# Hồ sơ công ty

| | |
|---|---|
| **Đường dẫn** | `/documents` |
| **Menu** | Nhân sự › Hồ sơ công ty |
| **Quyền cần có** | `DOCUMENT_READ` (xem); `DOCUMENT_MANAGE` (thêm, tải tệp, kích hoạt, thay bản; xem được cả tài liệu mật) |
| **Mã nguồn** | `src/pages/CompanyDocumentsPage.tsx`, `src/api/documentApi.ts` |
| **Backend** | Module `document` — `src/main/java/vn/crewlink/document/README.md` |

## 1. Mục đích
Lưu hồ sơ quản trị của công ty (pháp lý, thành viên, hội đồng, ủy quyền, hợp đồng, tài chính, biểu mẫu...) theo nhóm, có phiên bản tệp, ngày hiệu lực và nhắc hạn, để biết hồ sơ nào còn hiệu lực và hồ sơ nào sắp hết hạn.

## 2. Nghiệp vụ và quy tắc
- Mỗi công ty có **nhóm hồ sơ** riêng. Công ty mới chưa có nhóm nào; bấm **Tạo bộ nhóm mặc định** để có 12 nhóm, rồi thêm nhóm riêng khi cần.
- Tài liệu qua các trạng thái: **Bản nháp** → **Đang hiệu lực** → **Hết hiệu lực** → **Lưu trữ**. Khi có bản thay thế, bản cũ chuyển **Đã bị thay thế** rồi vào **Lưu trữ**.
- Chỉ kích hoạt được bản nháp **có ít nhất một tệp và ngày bắt đầu hiệu lực**, và chưa quá hạn.
- Mỗi lần tải tệp lên tạo một **phiên bản** mới (v1, v2...); bảng hiển thị phiên bản mới nhất.
- Hằng ngày hệ thống tự chuyển tài liệu quá ngày kết thúc sang **Hết hiệu lực**, và sang **Lưu trữ** sau 30 ngày (cài đặt `document.archive.after_days`).
- **Nhắc hạn**: khi còn 60, 30 và 7 ngày, người phụ trách và người có `DOCUMENT_MANAGE` nhận thông báo, mỗi mốc một lần.
- Tệp lưu riêng tư. Nút mở tệp xin liên kết có chữ ký sống **5 phút**, mỗi lần xin đều được ghi nhật ký. Tài liệu **Mật** chỉ người có `DOCUMENT_MANAGE` thấy.

## 3. Hướng dẫn sử dụng
### 3.1. Thêm tài liệu (cần `DOCUMENT_MANAGE`)
1. Bấm **+ Thêm tài liệu**, chọn nhóm, nhập tên, loại và ngày hiệu lực → **Tạo bản nháp**.
2. Ở dòng tài liệu bấm **Tải tệp** để đính kèm.
3. Bấm **Kích hoạt**.

### 3.2. Thay bằng bản mới
Ở tài liệu đang hiệu lực bấm **Thay bản mới**, nhập tên và hiệu lực bản mới → tạo bản nháp, tải tệp, **Kích hoạt**. Bản cũ chỉ chuyển sang "Đã bị thay thế" khi bản mới được kích hoạt.

### 3.3. Tìm tài liệu sắp hết hạn
Tick **Sắp hết hạn (30 ngày)** và chọn nhóm hoặc trạng thái ở bên trái.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Hồ sơ công ty**, **Thêm và cập nhật**, **Danh sách tài liệu**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Cần tải lên ít nhất một tệp trước khi kích hoạt" | Bản nháp chưa có tệp | Bấm **Tải tệp** |
| "Cần ngày bắt đầu hiệu lực" | Chưa nhập ngày bắt đầu | Sửa tài liệu, nhập ngày |
| "Tài liệu đã quá hạn hiệu lực" | Ngày kết thúc đã qua | Tạo tài liệu mới hoặc sửa ngày |
| Không thấy tài liệu | Tài liệu mật hoặc thiếu quyền | Nhờ người có `DOCUMENT_MANAGE` |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Nhóm hồ sơ, tạo bộ mặc định | `GET/POST /api/documents/tenants/{t}/groups[/defaults]` |
| Danh sách, chi tiết, tạo, sửa | `/api/documents/tenants/{t}/documents[/{id}]` |
| Tải tệp, kích hoạt, thay bản | `/documents/{id}/files`, `/activate`, `/supersede` |
| Mở tệp | `GET /documents/{id}/files/{fileId}/url` |

## 6. Giới hạn đã biết
- Chưa có giao diện sửa tài liệu đã tạo, đổi tên nhóm hoặc chọn người phụ trách; nhắc hạn đang gửi cho người có `DOCUMENT_MANAGE` khi chưa đặt người phụ trách.
- Chưa có danh sách "hồ sơ cần có" của từng nhóm và chưa nối với ủy quyền phê duyệt.
- Mở tệp trực tiếp qua kho tệp không ghi nhật ký riêng của trang này.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-23 | Tạo trang | |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
