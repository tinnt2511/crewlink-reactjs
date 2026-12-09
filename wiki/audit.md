# Nhật ký thay đổi

| | |
|---|---|
| **Đường dẫn** | `/audit` |
| **Menu** | Hệ thống › Nhật ký thay đổi (tab **Theo hồ sơ**) |
| **Quyền cần có** | `AUDIT_READ` (mặc định: ADMIN, HR) |
| **Mã nguồn** | `src/pages/AuditPage.tsx`, danh sách loại hồ sơ ở `src/constants/documentTypes.ts` |
| **Backend** | Module `audit` (CO-27) — `src/main/java/vn/crewlink/audit/README.md`, `docs/api-reference.md` |

## 1. Mục đích
Tra cứu lịch sử thay đổi của **một hồ sơ cụ thể** (một nhân viên, một hợp đồng, một đơn nghỉ...): ai làm gì, lúc nào, đụng vào những trường nào. Muốn lọc theo thao tác và khoảng thời gian trên nhiều hồ sơ, dùng page [audit-search](./audit-search.md).

## 2. Nghiệp vụ và quy tắc
- Nhật ký được ghi **cùng giao dịch** với thay đổi gốc: ghi log lỗi thì thay đổi cũng bị hủy, nên không có thay đổi nào "lọt" mà thiếu log.
- Nhật ký **bất biến**: cơ sở dữ liệu cấm sửa và xóa bản ghi; không có chức năng sửa hay xóa nào.
- Mỗi bản ghi chỉ chứa **tên trường đã đổi**, không chứa giá trị trước/sau (không lộ số CCCD, lương...). Bản ghi cũ trước khi module audit ra đời không được bổ sung.
- Người thực hiện lấy từ tài khoản đăng nhập; thao tác do hệ thống làm thì để trống.
- Hồ sơ được tra bằng **Loại hồ sơ** và **Mã hồ sơ** (UUID kỹ thuật). Chọn sai loại hoặc sai mã thì kết quả rỗng.
- Cần `AUDIT_READ` và grant COMPANY của đúng công ty; thiếu thì 403 (không phải 401).
- Mã công ty bắt buộc phải được chọn; nút **Tra cứu** bị vô hiệu khi chưa chọn.

## 3. Hướng dẫn sử dụng
### 3.1. Tra cứu lịch sử một hồ sơ
1. Chọn **Công ty đang thao tác** (ô chọn ở đầu thanh menu bên trái, chỉ hiện khi hệ thống có hơn một công ty) (đổi công ty sẽ xóa kết quả đang xem).
2. Chọn **Loại hồ sơ** trong danh sách (gõ để tìm): Hồ sơ nhân viên, Mẫu hợp đồng, Hợp đồng lao động, Yêu cầu ký số, Ca làm việc, Lịch phân ca, Bản ghi chấm công, Giải trình chấm công, Bảng công tháng, Đơn nghỉ phép, Đăng ký webhook.
3. Dán **Mã hồ sơ** (UUID). Nếu không có mã này, dùng page Tra cứu nhật ký.
4. Bấm **Tra cứu**. Bảng hiện **Thời gian**, **Thao tác** (CREATED, UPDATED...), **Trường thay đổi**, **Người thực hiện** (mã người dùng).

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Nhật ký thay đổi**, **Hai cách tra**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Nhập loại và mã hồ sơ để xem nhật ký." | Chưa tra cứu | Điền và bấm Tra cứu |
| "Vui lòng nhập mã hồ sơ" | Bỏ trống mã | Nhập UUID |
| Bảng rỗng | Không có thay đổi được ghi, hoặc sai loại/mã/công ty | Kiểm tra lại ba giá trị |
| 403 | Thiếu `AUDIT_READ` hoặc grant công ty | Liên hệ quản trị |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tra cứu | `GET /api/audit/tenants/{tenantId}/records/{type}/{id}` |

## 6. Giới hạn đã biết
- Phải biết sẵn UUID hồ sơ; page không cho tìm hồ sơ theo tên/mã nhân viên.
- Danh sách "Loại hồ sơ" trên giao diện không có hết các loại backend ghi log (ví dụ lương `SALARY_RECORD`, kỳ lương `PAYROLL_RUN`); các loại này chưa tra được ở page này.
- Giao diện có khai báo các trường lọc **Thao tác**, **Từ**, **Đến** nhưng form hiện không có ô nhập các trường này nên chưa lọc được ở page này.
- "Người thực hiện" hiển thị mã người dùng, không phải tên.
- "Trường thay đổi" hiển thị theo dữ liệu thô của máy chủ (chưa kiểm chứng định dạng hiển thị).
- Chưa có phân trang hoặc xuất dữ liệu.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-17 | Hiển thị nhãn tiếng Việt thay cho mã trạng thái/loại thô (`src/constants/labels.ts`) | — |
| 2026-10-23 | Ô chọn công ty chuyển lên thanh trên cùng dùng chung cho mọi trang | |
| 2026-10-26 | Cập nhật cho khớp giao diện: ô **Công ty đang thao tác** nằm ở đầu thanh menu bên trái | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
