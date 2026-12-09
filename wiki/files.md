# Kho tệp

| | |
|---|---|
| **Đường dẫn** | `/files` |
| **Menu** | Hệ thống › Kho tệp |
| **Quyền cần có** | Một trong `STORAGE_READ`, `STORAGE_WRITE` để vào page. `STORAGE_READ`: ADMIN, HR, MANAGER, EMPLOYEE. `STORAGE_WRITE` (tải lên, gắn hồ sơ): ADMIN, HR |
| **Mã nguồn** | `src/pages/FilesPage.tsx` |
| **Backend** | Module `storage` — `src/main/java/vn/crewlink/storage/README.md` (gồm mục CO-25), `docs/api-reference.md` |

## 1. Mục đích
Tải tệp lên theo công ty, mở lại tệp bằng liên kết có chữ ký và thời hạn, và gắn một tệp riêng tư vào hồ sơ nghiệp vụ (ví dụ tài liệu của một hợp đồng). Là màn hình thao tác trực tiếp với kho tệp; các page khác (Hợp đồng, Nhân viên...) dùng cùng module storage cho tệp của chúng.

## 2. Nghiệp vụ và quy tắc
- Mọi tệp thuộc **một công ty** và được lưu tách theo công ty. Tải lên hay mở tệp chưa gắn hồ sơ đều cần grant COMPANY của đúng công ty, thiếu thì 403.
- Ba mức truy cập (**Quyền truy cập** khi tải lên):
  - **Liên kết bảo mật** (`PRIVATE_SIGNED`, mặc định): dùng cho hợp đồng, bảng lương, CCCD. Chỉ mở được qua liên kết có chữ ký và hết hạn; không xem trực tiếp được kể cả khi đã đăng nhập (403).
  - **Đã đăng nhập** (`PROTECTED`): chỉ người có `STORAGE_READ` (và phạm vi phù hợp) xem được.
  - **Công khai** (`PUBLIC_READ`): ai có đường dẫn cũng xem được, không cần đăng nhập. Chỉ dùng cho ảnh đại diện, logo... Tệp công khai **không gắn được vào hồ sơ**.
- **Danh mục** của tệp: `AVATAR`, `DOCUMENT` (mặc định), `CONTRACT`, `MEDIA_IMAGE`, `MEDIA_VIDEO`. Máy chủ kiểm tra nội dung thực của tệp (không tin đuôi tệp) và tự nén ảnh, tạo ảnh thu nhỏ.
- **Liên kết mở tệp có thời hạn**: nút **Mở tệp** xin liên kết có chữ ký sống **5 phút** rồi mở ở tab mới. Hết hạn hoặc chữ ký sai thì 403. Liên kết là "chìa khóa" bất kỳ ai cầm đều dùng được trong thời hạn, nên không chia sẻ ra ngoài. Backend cho phép TTL 1–60 phút; ngoài khoảng đó bị từ chối.
- **Gắn tệp vào hồ sơ** (phân quyền theo hồ sơ, CO-25): chỉ gắn **một lần**, chỉ tệp riêng tư (`PRIVATE_SIGNED`/`PROTECTED`), và chỉ khi module sở hữu hồ sơ đã đăng ký chính sách tệp và cho phép bạn ghi vào hồ sơ đó. Sau khi gắn, quyền đọc tệp do quyền của hồ sơ quyết định (ví dụ người có quyền đọc hợp đồng), và **không xóa được** tệp đã gắn.
- Hậu quả khi vi phạm: tệp khác công ty 403 "Tệp thuộc tenant khác"; gắn lần hai 409 "Tệp đã gắn hồ sơ"; gắn tệp công khai 409 "Tệp gắn hồ sơ phải là tệp riêng tư"; module chưa có chính sách 403 "Module chưa khai báo chính sách tệp"; không có quyền với hồ sơ 403 "Không được gắn tệp vào hồ sơ"; thông tin hồ sơ sai định dạng 400 "Thông tin hồ sơ không hợp lệ".
- Hai thẻ **Tải tệp lên** và **Gắn tệp vào hồ sơ** chỉ hiện khi có `STORAGE_WRITE`; thẻ **Mở tệp theo mã** hiện cho cả người chỉ có `STORAGE_READ`.

## 3. Hướng dẫn sử dụng
### 3.1. Tải tệp lên
1. Chọn **Công ty đang thao tác** (ô chọn ở đầu thanh menu bên trái, chỉ hiện khi hệ thống có hơn một công ty).
2. Ở thẻ **Tải tệp lên**, chọn **Tệp**, **Danh mục** và **Quyền truy cập** (mặc định Liên kết bảo mật).
3. Bấm **Tải lên** (bị vô hiệu khi chưa chọn công ty hoặc chưa chọn tệp). Thành công: "Đã tải tệp lên", hiện khung xanh "Đã lưu: tên tệp" với **mã tệp (UUID)** có nút sao chép; mã này cũng được điền sẵn vào hai thẻ bên dưới. **Hãy lưu lại mã tệp**: page không liệt kê được tệp.

### 3.2. Mở lại một tệp
1. Ở thẻ **Mở tệp theo mã**, nhập **UUID tệp** (ô "Mã tệp").
2. Bấm **Mở tệp**: tệp mở ở tab mới qua liên kết 5 phút.

### 3.3. Gắn tệp vào hồ sơ
1. Có mã tệp trong ô "Mã tệp" (vừa tải lên hoặc dán vào).
2. Ở thẻ **Gắn tệp vào hồ sơ**, chọn loại hồ sơ (hiện chỉ có **Hợp đồng**) và dán **UUID hồ sơ**.
3. Bấm **Gắn tệp**. Thành công: "Đã gắn tệp vào hồ sơ".

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Kho tệp**, **Ba thao tác**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Đã tải tệp lên" | Tải thành công | Lưu mã tệp |
| "Đã gắn tệp vào hồ sơ" | Gắn thành công | — |
| 403 khi **Mở tệp** | Không có quyền công ty/hồ sơ, hoặc tệp thuộc công ty khác | Chọn đúng công ty, liên hệ quản trị |
| 404 "File not found" | Mã tệp sai hoặc đã xóa | Kiểm tra mã |
| 409 "Tệp đã gắn hồ sơ" | Tệp đã được gắn trước đó | Tải tệp mới |
| 403 "Module chưa khai báo chính sách tệp" | Loại hồ sơ chưa hỗ trợ gắn tệp | Xem mục 6 |
| 400 "Thông tin hồ sơ không hợp lệ" | Loại hoặc mã hồ sơ sai định dạng | Xem mục 6 |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tải lên | `POST /api/storage/files/upload` (multipart: `file`, `tenantId`, `category`, `accessType`) |
| Mở tệp | `GET /api/storage/files/{fileId}/signed-url?ttlMinutes=5`, rồi mở `GET /api/storage/files/signed/{fileId}?expires=...&signature=...` |
| Gắn hồ sơ | `POST /api/storage/files/{fileId}/binding` |

## 6. Giới hạn đã biết
- Không có danh sách tệp, tìm kiếm, xem trước hay xóa tệp trên page (API xóa `DELETE /api/storage/files/{fileId}` có nhưng page không dùng); chỉ thao tác theo mã UUID. Giao diện tự ghi: "Kho tệp hiện tra cứu theo mã; API chưa cung cấp danh sách tệp."
- Danh mục **ID_CARD** (CCCD) có ở backend nhưng không có trong lựa chọn **Danh mục** của page.
- Thẻ **Gắn tệp vào hồ sơ** hiện chỉ có lựa chọn **Hợp đồng** (mã `CONTRACT`), vì backend nhận mã module viết hoa và mới chỉ có chính sách tệp cho hợp đồng. Các loại hồ sơ khác (nhân viên, phép, chấm công) chưa gắn tệp được cho tới khi module đó đăng ký chính sách tệp.
- Ô "Mở tệp" luôn xin liên kết có chữ ký (kể cả với tệp công khai/đã đăng nhập) và TTL cố định 5 phút, không chọn được.
- Chưa có chỉ báo giới hạn dung lượng hoặc loại tệp cho phép trên giao diện (chưa xác minh giới hạn ở backend).
- Trình duyệt có thể chặn cửa sổ bật lên khi mở tệp (thao tác mở diễn ra sau khi gọi API).

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-14 | Sửa thẻ "Gắn tệp vào hồ sơ": gửi mã module viết hoa, chỉ còn lựa chọn Hợp đồng | — |
| 2026-10-17 | Hiển thị nhãn tiếng Việt thay cho mã trạng thái/loại thô (`src/constants/labels.ts`) | — |
| 2026-10-23 | Ô chọn công ty chuyển lên thanh trên cùng dùng chung cho mọi trang | |
| 2026-10-26 | Cập nhật cho khớp giao diện: ô **Công ty đang thao tác** nằm ở đầu thanh menu bên trái | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
