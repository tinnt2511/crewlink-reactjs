# Phiếu lương của tôi

| | |
|---|---|
| **Đường dẫn** | `/payslips` |
| **Menu** | Hồ sơ & chấm công › Phiếu lương của tôi |
| **Quyền cần có** | `PAYSLIP_VIEW` (mặc định: ADMIN, HR, MANAGER, EMPLOYEE) |
| **Mã nguồn** | `src/pages/MyPayslipsPage.tsx` (dùng lại `PayslipLines` từ `PayrollPage.tsx`) |
| **Backend** | Module `payroll` — endpoint `/me/payslips` và `/employees/{employeeId}/payslips` |

## 1. Mục đích
Cho mỗi nhân viên xem phiếu lương của chính mình theo năm (người có quyền xem lương toàn công ty xem thêm được phiếu của nhân viên khác), kèm giải thích từng dòng (thành phần, công thức, giá trị đầu vào, số tiền).

## 2. Nghiệp vụ và quy tắc
- **Chỉ hiện phiếu của kỳ đã duyệt và khóa.** Kỳ còn Nháp không bao giờ xuất hiện; nhân viên không thấy lương tạm tính. Giao diện ghi: "Chỉ hiển thị phiếu lương của các kỳ đã được duyệt và khóa." Backend lọc đúng như vậy (README module payroll).
- Mặc định **tự tải phiếu của chính mình** theo **công ty của nhân viên đang đăng nhập**, không cần chọn gì: máy chủ lấy nhân viên từ tài khoản đăng nhập. Tài khoản không gắn với hồ sơ nhân viên thì không có phiếu để hiển thị.
- Người có `PAYROLL_READ` (mặc định ADMIN, HR) thấy thêm hai bộ lọc **Công ty** và **Nhân viên**; để trống **Nhân viên** (hiện "Chính tôi (mặc định)") là xem phiếu của mình. Chọn nhân viên khác thì tiêu đề đổi thành **Phiếu lương nhân viên** và dữ liệu lấy từ phiếu của người đó. Đổi công ty thì ô **Nhân viên** về mặc định. Người không có `PAYROLL_READ` không thấy hai bộ lọc này.
- Phiếu của người khác cũng chỉ gồm các kỳ đã khóa; máy chủ kiểm tra `PAYROLL_READ` và quyền COMPANY của công ty được chọn (thiếu thì 403).
- Dữ liệu lọc theo **Năm** (mặc định năm hiện tại) và theo công ty đang chọn (mặc định là công ty của nhân viên đăng nhập).
- Quyền `PAYSLIP_VIEW` mặc định cấp cho mọi vai trò, kể cả ADMIN và HR; quyền này không cho xem phiếu người khác; xem phiếu người khác cần `PAYROLL_READ` (xem thêm page [payroll](./payroll.md)).
- Không có quyền thì page không hiện trong menu và vào trực tiếp `/payslips` bị chặn.

## 3. Hướng dẫn sử dụng
### 3.1. Xem phiếu lương
1. Mở **Phiếu lương của tôi**.
2. Phiếu của bạn tự hiện theo công ty của bạn. Chọn **Năm** để đổi năm.
3. Nếu có quyền `PAYROLL_READ`: chọn **Công ty** và **Nhân viên** (gõ mã hoặc tên để tìm) để xem phiếu người khác; xóa lựa chọn để quay lại phiếu của mình.
4. Mỗi kỳ là một dòng "Tháng M/YYYY — thực lĩnh N". Bấm để mở: bảng gồm **Thành phần** (kèm loại Thu nhập/Khấu trừ/Hiển thị), **Công thức (v)** kèm số phiên bản, **Giá trị đầu vào**, **Số tiền**.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Chưa có phiếu lương đã khóa" | Năm đó chưa có kỳ nào khóa, hoặc tài khoản chưa gắn hồ sơ nhân viên | Chờ kế toán khóa kỳ; liên hệ HR nếu nghi ngờ |
| Hộp lỗi (QueryError) | Gọi API thất bại, ví dụ 403 thiếu quyền | Thử lại hoặc liên hệ quản trị |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tải phiếu của mình theo năm | `GET /api/payroll/tenants/{tenantId}/me/payslips?year=` |
| Tải phiếu của nhân viên khác theo năm | `GET /api/payroll/tenants/{tenantId}/employees/{employeeId}/payslips?year=` |

## 6. Giới hạn đã biết
- Chỉ xem, không tải về hay in phiếu.
- Chỉ lọc theo năm, không có tìm kiếm theo tháng.
- Thực lĩnh trong tiêu đề từng kỳ định dạng theo vi-VN và không kèm đơn vị tiền tệ.
- Danh sách nhân viên trong bộ lọc có thể không đủ nếu tài khoản bị giới hạn phạm vi xem nhân viên; chưa kiểm chứng.
- Chưa kiểm chứng với dữ liệu thật: endpoint xem phiếu người khác chưa có test tự động.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-17 | Mặc định tải phiếu theo công ty của người đăng nhập; người có `PAYROLL_READ` có thêm bộ lọc Công ty và Nhân viên; thêm endpoint `/employees/{employeeId}/payslips` | — |
