# Phiếu lương của tôi

| | |
|---|---|
| **Đường dẫn** | `/payslips` |
| **Menu** | Hồ sơ & chấm công › Phiếu lương của tôi |
| **Quyền cần có** | `PAYSLIP_VIEW` (mặc định: ADMIN, HR, MANAGER, EMPLOYEE) |
| **Mã nguồn** | `src/pages/MyPayslipsPage.tsx` (dùng lại `PayslipLines` từ `PayrollPage.tsx`) |
| **Backend** | Module `payroll` — endpoint `/me/payslips` |

## 1. Mục đích
Cho mỗi nhân viên xem phiếu lương của chính mình theo năm, kèm giải thích từng dòng (thành phần, công thức, giá trị đầu vào, số tiền).

## 2. Nghiệp vụ và quy tắc
- **Chỉ hiện phiếu của kỳ đã duyệt và khóa.** Kỳ còn Nháp không bao giờ xuất hiện; nhân viên không thấy lương tạm tính. Giao diện ghi: "Chỉ hiển thị phiếu lương của các kỳ đã được duyệt và khóa." Backend lọc đúng như vậy (README module payroll).
- Chỉ thấy phiếu của **chính mình**: máy chủ lấy nhân viên từ tài khoản đăng nhập, không nhận mã nhân viên từ trình duyệt. Tài khoản không gắn với hồ sơ nhân viên thì không có phiếu để hiển thị.
- Dữ liệu lọc theo **Năm** (mặc định năm hiện tại) và theo công ty đã chọn.
- Quyền `PAYSLIP_VIEW` mặc định cấp cho mọi vai trò, kể cả ADMIN và HR; quyền này không cho xem phiếu người khác (cái đó thuộc page [payroll](./payroll.md) với `PAYROLL_READ`).
- Không có quyền thì page không hiện trong menu và vào trực tiếp `/payslips` bị chặn.

## 3. Hướng dẫn sử dụng
### 3.1. Xem phiếu lương
1. Mở **Phiếu lương của tôi**.
2. Ở **Công ty đang thao tác**, chọn công ty (nếu chỉ có một thì được chọn sẵn; nếu không có quyền xem danh sách công ty, nhập mã công ty do quản trị viên cấp).
3. Chọn **Năm**.
4. Mỗi kỳ là một dòng "Tháng M/YYYY — thực lĩnh N". Bấm để mở: bảng gồm **Thành phần** (kèm loại Thu nhập/Khấu trừ/Hiển thị), **Công thức (v)** kèm số phiên bản, **Giá trị đầu vào**, **Số tiền**.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Chưa có phiếu lương đã khóa" | Năm đó chưa có kỳ nào khóa, hoặc tài khoản chưa gắn hồ sơ nhân viên | Chờ kế toán khóa kỳ; liên hệ HR nếu nghi ngờ |
| Hộp lỗi (QueryError) | Gọi API thất bại, ví dụ 403 thiếu quyền | Thử lại hoặc liên hệ quản trị |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tải phiếu theo năm | `GET /api/payroll/tenants/{tenantId}/me/payslips?year=` |

## 6. Giới hạn đã biết
- Chỉ xem, không tải về hay in phiếu.
- Chỉ lọc theo năm, không có tìm kiếm theo tháng.
- Thực lĩnh trong tiêu đề từng kỳ định dạng theo vi-VN và không kèm đơn vị tiền tệ.
- Page không dùng công ty mặc định dùng chung giữa các page (tự giữ lựa chọn riêng), nên có thể phải chọn lại công ty khi chuyển page; chưa xác minh trên môi trường chạy.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
