# Tra cứu nhật ký

| | |
|---|---|
| **Đường dẫn** | `/audit/search` |
| **Menu** | Hệ thống › Nhật ký thay đổi (tab **Theo thời gian**) |
| **Quyền cần có** | `AUDIT_READ` (mặc định: ADMIN, HR) |
| **Mã nguồn** | `src/pages/AuditSearchPage.tsx` |
| **Backend** | Module `audit` (CO-27) — `src/main/java/vn/crewlink/audit/README.md`, `docs/api-reference.md` |

## 1. Mục đích
Tìm trong nhật ký thay đổi của một công ty theo loại đối tượng, thao tác và khoảng thời gian, không cần biết mã hồ sơ. Dùng khi hỏi "hôm qua ai sửa lương?" hay "có hợp đồng nào bị xóa trong tuần này?". Tra cứu lịch sử một hồ sơ đã biết mã xem page [audit](./audit.md).

## 2. Nghiệp vụ và quy tắc
- Nguyên tắc nhật ký giống page Nhật ký thay đổi: ghi cùng giao dịch với thay đổi gốc, bất biến, chỉ lưu tên trường, không lưu giá trị.
- Cần `AUDIT_READ` và grant COMPANY đúng công ty (thiếu: 403). Phải chọn công ty trước, nút **Tìm kiếm** bị vô hiệu khi chưa chọn.
- Kết quả phân trang phía máy chủ, mặc định 50 bản ghi/trang, tối đa 200.
- Chỉ chạy tìm kiếm sau khi bấm **Tìm kiếm** ít nhất một lần; bỏ trống mọi bộ lọc vẫn tìm toàn bộ nhật ký công ty.
- Khoảng **Thời gian** gửi đi theo múi giờ của trình duyệt đổi sang UTC; ở bảng, giờ hiển thị theo định dạng vi-VN của trình duyệt.

## 3. Hướng dẫn sử dụng
### 3.1. Tìm kiếm
1. Chọn **Công ty đang thao tác** (ô chọn ở đầu thanh menu bên trái, chỉ hiện khi hệ thống có hơn một công ty).
2. Ở thẻ **Bộ lọc**: chọn **Loại** (`EMPLOYEE`, `SALARY_RECORD`, `CONTRACT`, `LEAVE_REQUEST`), **Thao tác** (`CREATED`, `UPDATED`, `DELETED`), **Thời gian** (chọn từ ngày giờ đến ngày giờ). Mỗi bộ lọc là tùy chọn.
3. Bấm **Tìm kiếm**. Bảng hiện **Thời gian**, **Loại**, **Thao tác**, **Người thực hiện** (mã người dùng).

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Tra cứu nhật ký**, **Hai cách tra**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Bảng trống ban đầu | Chưa bấm Tìm kiếm | Bấm Tìm kiếm |
| Bảng rỗng sau khi tìm | Không có bản ghi khớp bộ lọc | Nới bộ lọc |
| 403 | Thiếu quyền hoặc grant công ty | Liên hệ quản trị |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tìm kiếm | `GET /api/audit/tenants/{tenantId}/records` (tham số `type`, `action`, `from`, `to`, `page`, `size`) |

## 6. Giới hạn đã biết
- Danh sách **Loại** và **Thao tác** trên giao diện cố định: thiếu các loại như `PAYROLL_RUN` và các thao tác như `LOCKED`, `CALCULATED`, `EXPORTED` mà backend có ghi; backend cũng hỗ trợ lọc theo người thực hiện (`actorUserId`) nhưng page chưa có ô này.
- Bảng chỉ hiện các cột Thời gian, Loại, Thao tác, Người thực hiện: không có mã hồ sơ hay Trường thay đổi, nên chưa biết thay đổi chạm vào đối tượng nào; tra tiếp ở page Nhật ký thay đổi nếu có UUID.
- Phân trang: page luôn gọi trang đầu (`page=0`) và chưa gọi lại API khi bấm sang trang khác, nên chỉ xem được 50 bản ghi đầu. Tài liệu API ghi trường tổng là `totalElements` còn code backend trả `total` (page đọc `total`); chưa kiểm chứng trên môi trường chạy.
- Không xuất dữ liệu ra file.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-17 | Hiển thị nhãn tiếng Việt thay cho mã trạng thái/loại thô (`src/constants/labels.ts`) | — |
| 2026-10-23 | Ô chọn công ty chuyển lên thanh trên cùng dùng chung cho mọi trang | |
| 2026-10-26 | Cập nhật cho khớp giao diện: ô **Công ty đang thao tác** nằm ở đầu thanh menu bên trái | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
