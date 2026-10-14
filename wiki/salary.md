# Lương & phụ cấp

| | |
|---|---|
| **Đường dẫn** | `/salary` |
| **Menu** | Hệ thống › Lương & phụ cấp |
| **Quyền cần có** | `SALARY_READ` để xem; `SALARY_WRITE` để thêm mức lương (mặc định cả hai: ADMIN, HR) |
| **Mã nguồn** | `src/pages/SalaryPage.tsx` |
| **Backend** | Module `salary` — `src/main/java/vn/crewlink/salary/README.md`, `docs/api-reference.md` |

## 1. Mục đích
Quản lý hồ sơ lương của từng nhân viên theo thời điểm hiệu lực: lương cơ bản và phụ cấp, kèm lý do thay đổi. Đây là nguồn lương đầu vào cho chạy lương (page [payroll](./payroll.md)), biến `luong_cb` và `phu_cap` lấy từ đây.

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
### 3.1. Xem lịch sử lương
1. Chọn **Công ty đang thao tác**.
2. Trong thẻ **Chọn nhân viên**, chọn người ở ô "Chọn nhân viên" (hiển thị "mã — họ tên", gõ để tìm).
3. Thẻ **Lịch sử effective-dated** hiện các cột **Từ ngày**, **Đến ngày**, **Lương cơ bản**, **Phụ cấp**, **Lý do**.

### 3.2. Thêm mức lương mới
1. Sau khi chọn nhân viên, ở thẻ **Thêm mức lương** nhập **Lương cơ bản**, **Phụ cấp** (bắt buộc, từ 0), **Tiền tệ** (VND mặc định, hoặc USD), **Ngày hiệu lực** (mặc định hôm nay), **Lý do** (tùy chọn).
2. Bấm **Lưu mức lương**. Thành công: "Đã cập nhật lịch sử lương" và bảng làm mới.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Ngày hiệu lực mới phải sau bản ghi hiện tại" | Ngày không sau bản ghi đang mở | Chọn ngày muộn hơn Từ ngày của dòng "Hiện tại" |
| "Không tìm thấy nhân viên trong công ty" | Nhân viên không thuộc công ty đã chọn | Chọn lại công ty |
| 403 | Thiếu quyền hoặc grant công ty | Liên hệ quản trị |
| Không thấy form thêm | Không có `SALARY_WRITE` | Nhờ ADMIN cấp quyền |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Xem lịch sử | `GET /api/salary/tenants/{tenantId}/employees/{employeeId}/history` |
| Lưu mức lương | `POST /api/salary/tenants/{tenantId}/employees/{employeeId}/history` |
| Danh sách nhân viên để chọn | `GET /api/employees?tenantId=` |

## 6. Giới hạn đã biết
- Không sửa hoặc xóa được bản ghi đã lưu; sai sót phải xử lý bằng cách thêm bản mới với ngày hiệu lực sau.
- Không thêm được bản ghi lùi ngày (trước bản đang mở), kể cả để truy sửa lương quá khứ.
- Không có mục "phụ cấp" tách thành nhiều loại: chỉ một số **Phụ cấp** tổng.
- Danh sách nhân viên có thể không đủ nếu tài khoản bị giới hạn phạm vi xem nhân viên; chưa xác minh.
- Chưa xác minh giới hạn số chữ số/giá trị tối đa của lương.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
