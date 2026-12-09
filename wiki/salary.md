# Lương & phụ cấp

| | |
|---|---|
| **Đường dẫn** | `/salary` |
| **Menu** | Lương & báo cáo › Mức lương |
| **Quyền cần có** | `SALARY_READ` để xem; `SALARY_WRITE` để thêm mức lương (mặc định cả hai: ADMIN, HR) |
| **Mã nguồn** | `src/pages/SalaryPage.tsx` |
| **Backend** | Module `salary` — `src/main/java/vn/crewlink/salary/README.md`, `docs/api-reference.md` |

## 1. Mục đích
Xem **toàn bộ nhân viên của công ty cùng mức lương đang hiệu lực** và quản lý hồ sơ lương của từng người theo thời điểm hiệu lực: lương cơ bản và phụ cấp, kèm lý do thay đổi. Đây là nguồn lương đầu vào cho chạy lương (page [payroll](./payroll.md)), biến `luong_cb` và `phu_cap` lấy từ đây.

## 2. Nghiệp vụ và quy tắc
- Mỗi nhân viên trong một công ty chỉ có **một bản ghi đang mở** (cột Đến ngày hiển thị "Hiện tại").
- Thêm mức lương mới sẽ **tự đóng bản ghi đang mở** tại **Ngày hiệu lực** của bản mới; bản cũ được giữ nguyên làm lịch sử, không có chức năng sửa hay xóa.
- **Ngày hiệu lực mới phải sau ngày hiệu lực của bản ghi hiện tại.** Nhập bằng hoặc trước thì máy chủ từ chối với thông báo "Ngày hiệu lực mới phải sau bản ghi hiện tại" (lỗi 400) và không lưu gì.
- Cơ sở dữ liệu có ràng buộc chống hai khoảng hiệu lực chồng lấn; nếu vẫn vi phạm sẽ báo lỗi xung đột.
- Nhân viên phải thuộc công ty đã chọn, không thì 404 "Không tìm thấy nhân viên trong công ty".
- Chạy lương lấy mức lương hiệu lực tại **ngày cuối kỳ**; nhân viên không có hồ sơ lương hiệu lực lúc đó bị bỏ qua khi tính lương. Vì vậy cần nhập lương trước khi chạy lương, và đặt đúng Ngày hiệu lực khi tăng/giảm lương giữa tháng.
- Mọi lần thêm được ghi vào nhật ký thay đổi (đối tượng `SALARY_RECORD`, chỉ ghi tên trường, không ghi số tiền). Xem ở page [audit-search](./audit-search.md).
- Chỉ người có `SALARY_WRITE` mới thấy form **Thêm mức lương**; người chỉ có `SALARY_READ` chỉ xem lịch sử. Phạm vi dữ liệu: cần grant COMPANY của đúng công ty, thiếu thì 403.

## 3. Hướng dẫn sử dụng
### 3.1. Xem danh sách nhân viên và mức lương hiện tại
1. Chọn **Công ty đang thao tác** (ô chọn ở đầu thanh menu bên trái, chỉ hiện khi hệ thống có hơn một công ty); bảng **Nhân viên và mức lương hiện tại** tự tải **tất cả nhân viên** của công ty.
2. Các cột: **Mã nhân viên**, **Họ tên**, **Lương cơ bản**, **Phụ cấp**, **Hiệu lực từ** (mức đang hiệu lực **hôm nay**). Nhân viên chưa có hồ sơ lương hiệu lực hiện dấu — và thẻ **Chưa có hồ sơ lương**.
3. Gõ vào **Tìm theo mã hoặc họ tên...** để lọc; chọn **Chưa có hồ sơ lương** ở ô bên cạnh để chỉ xem người cần nhập lương.

### 3.2. Xem lịch sử lương
1. Ở dòng nhân viên bấm **Lịch sử**; hộp thoại **Lương của <mã> — <họ tên>** mở ra.
2. Bảng trong hộp thoại hiện các cột **Từ ngày**, **Đến ngày**, **Lương cơ bản**, **Phụ cấp**, **Lý do**.

### 3.3. Thêm mức lương mới
1. Trong hộp thoại **Lịch sử** (chỉ người có `SALARY_WRITE` thấy biểu mẫu), nhập **Lương cơ bản**, **Phụ cấp** (bắt buộc, từ 0), **Tiền tệ** (VND mặc định, hoặc USD), **Ngày hiệu lực** (mặc định hôm nay), **Lý do** (tùy chọn).
2. Bấm **Lưu mức lương**. Thành công: "Đã cập nhật lịch sử lương"; lịch sử và bảng danh sách cùng làm mới.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Mức lương**, **Tìm và lọc**, **Nhân viên và mức lương hiện tại**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Ngày hiệu lực mới phải sau bản ghi hiện tại" | Ngày không sau bản ghi đang mở | Chọn ngày muộn hơn Từ ngày của dòng "Hiện tại" |
| "Không tìm thấy nhân viên trong công ty" | Nhân viên không thuộc công ty đã chọn | Chọn lại công ty |
| 403 | Thiếu quyền hoặc grant công ty | Liên hệ quản trị |
| Một dòng hiện "Chưa có hồ sơ lương" | Nhân viên chưa có mức lương hiệu lực hôm nay (chưa nhập, hoặc mức đầu tiên có ngày hiệu lực trong tương lai) | Bấm **Lịch sử** rồi thêm mức lương |
| Không thấy form thêm | Không có `SALARY_WRITE` | Nhờ ADMIN cấp quyền |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Mức lương hiện tại của cả công ty | `GET /api/salary/tenants/{tenantId}/current` |
| Xem lịch sử | `GET /api/salary/tenants/{tenantId}/employees/{employeeId}/history` |
| Lưu mức lương | `POST /api/salary/tenants/{tenantId}/employees/{employeeId}/history` |
| Danh sách nhân viên | `GET /api/employees?tenantId=` |

## 6. Giới hạn đã biết
- Không sửa hoặc xóa được bản ghi đã lưu; sai sót phải xử lý bằng cách thêm bản mới với ngày hiệu lực sau.
- Không thêm được bản ghi lùi ngày (trước bản đang mở), kể cả để truy sửa lương quá khứ.
- Không có mục "phụ cấp" tách thành nhiều loại: chỉ một số **Phụ cấp** tổng.
- Bảng tải toàn bộ nhân viên và mức lương của công ty một lần, chưa phân trang phía máy chủ (chưa kiểm chứng với số lượng lớn).
- Danh sách nhân viên có thể không đủ nếu tài khoản bị giới hạn phạm vi xem nhân viên; chưa xác minh.
- Chưa xác minh giới hạn số chữ số/giá trị tối đa của lương.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-17 | Page mặc định tải toàn bộ nhân viên kèm mức lương hiện tại; lịch sử và thêm mức lương chuyển vào hộp thoại; thêm endpoint `/current` | — |
| 2026-10-23 | Ô chọn công ty chuyển lên thanh trên cùng dùng chung cho mọi trang | |
| 2026-10-26 | Cập nhật cho khớp giao diện: ô **Công ty đang thao tác** nằm ở đầu thanh menu bên trái | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
