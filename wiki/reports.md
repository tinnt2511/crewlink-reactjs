# Báo cáo

| | |
|---|---|
| **Đường dẫn** | `/reports` |
| **Menu** | Lương & báo cáo › Báo cáo |
| **Quyền cần có** | Tab Nhân sự: `EMPLOYEE_REPORT` (ADMIN, HR). Tab Chi phí lương và BHXH: `PAYROLL_REPORT` (ADMIN, HR). Vào page được nếu có một trong hai quyền; tab nào không đủ quyền thì không hiện. Phạm vi dữ liệu: toàn công ty (COMPANY). |
| **Mã nguồn** | `src/pages/ReportsPage.tsx` (`WorkforceTab`, `CostTab`, `BhxhTab`, `RunPicker` nằm cùng file) |
| **Backend** | Module `employee` (báo cáo nhân sự) và `payroll` (chi phí, BHXH) — `docs/api-reference.md` |

## 1. Mục đích
Cho HR và kế toán xem ba báo cáo quản trị và xuất Excel: biến động nhân sự (tuyển mới, nghỉ việc, cơ cấu), chi phí lương theo đơn vị/công trình, và BHXH theo nhân viên. Đây là báo cáo tổng hợp từ dữ liệu đã có, không sửa dữ liệu nào.

## 2. Nghiệp vụ và quy tắc
Chọn **công ty** ở đầu trang trước; mọi tab đều tính theo công ty đó.

### 2.1. Tab Nhân sự
- Chọn **khoảng ngày** (mặc định từ đầu năm đến hôm nay). Khoảng tối đa **36 tháng**, ngày kết thúc phải sau ngày bắt đầu, nếu không máy chủ trả 400.
- **Quân số** tại một ngày = số nhân viên đã vào làm và chưa nghỉ tại ngày đó. Ngày nghỉ là ngày đầu tiên không còn làm. Hồ sơ không có ngày vào làm thì lấy ngày tạo hồ sơ để không bị loại khỏi quân số.
- **Tuyển mới / Nghỉ việc** = số người có ngày vào làm / ngày nghỉ rơi trong khoảng đã chọn.
- **Tỷ lệ nghỉ việc** = số nghỉ việc ÷ quân số bình quân (trung bình đầu kỳ và cuối kỳ) × 100. Quân số bình quân bằng 0 thì tỷ lệ là 0.
- **Biến động theo tháng**: tuyển mới, nghỉ việc và quân số cuối từng tháng trong khoảng; tháng đầu và tháng cuối chỉ tính phần nằm trong khoảng.
- **Cơ cấu** tính tại ngày kết thúc: theo đơn vị (điều động hiệu lực tại ngày đó), theo cấp bậc, và theo thâm niên (dưới 1 năm, 1 đến dưới 3 năm, 3 đến dưới 5 năm, từ 5 năm).

### 2.2. Tab Chi phí lương
- Chọn một **kỳ lương** (kỳ nháp hoặc đã khóa). Kỳ nháp vẫn xem được nhưng có cảnh báo vì số liệu đổi khi tính lại.
- Chỉ tính phiếu lương **trạng thái OK**; phiếu lỗi không được cộng và được đếm riêng trong cảnh báo "phiếu lương lỗi không được tính vào báo cáo".
- Nhân viên được xếp vào đơn vị và công trình theo **điều động hiệu lực tại ngày cuối của kỳ**, cùng quy ước với bảng công, nên số liệu không đổi khi người đó chuyển đơn vị sau này. Người chưa có điều động hiện ở nhóm "Chưa có điều động"; người không gắn công trình ở nhóm "Không gắn công trình".
- **Tổng chi phí** = tổng thu nhập + BHXH doanh nghiệp đóng. Khấu trừ và thực lĩnh chỉ để đối chiếu.
- **BHXH doanh nghiệp** lấy từ dòng phiếu có mã thành phần khai báo trong cài đặt công ty `payroll.report.bhxh_employer_component` (mặc định `bhxh_doanh_nghiep`, khớp bộ mẫu lương chuẩn). Công ty đổi mã thành phần thì phải đổi cài đặt này, nếu không cột BHXH doanh nghiệp sẽ bằng 0.

### 2.3. Tab BHXH
- Chọn một kỳ lương như trên. Mỗi dòng là một nhân viên có khoản BHXH khác 0: **NLĐ đóng**, **Doanh nghiệp đóng** và **Tổng**.
- Các dòng được nhận diện qua cài đặt `payroll.report.bhxh_employee_component` (mặc định `bhxh_nguoi_lao_dong`) và `payroll.report.bhxh_employer_component`. Nếu kỳ lương không có hai thành phần này, trang hiện cảnh báo nhắc kiểm tra cài đặt.
- **Mức lương đóng** lấy từ biến lương cơ bản mà công thức BHXH đã dùng; công thức không dùng biến này thì ô để trống (hiện "—").
- Đây là **bảng đối chiếu nội bộ, chưa phải mẫu nộp cơ quan BHXH**. Hệ thống chưa lưu mã số BHXH, tỷ lệ tách BHXH/BHYT/BHTN và mức trần đóng.

### 2.4. Xuất Excel
Mỗi tab có nút **Xuất Excel**, bật sau khi báo cáo đã tải xong. File chứa đúng số liệu đang hiển thị. Chuỗi bắt đầu bằng `=`, `+`, `-`, `@` được thêm dấu nháy để Excel không chạy như công thức.

## 3. Hướng dẫn sử dụng
### 3.1. Xem báo cáo nhân sự
1. Vào **Lương & báo cáo › Báo cáo**, chọn công ty.
2. Ở tab **Nhân sự**, chọn khoảng ngày bằng ô chọn ngày.
3. Đọc các chỉ số quân số đầu kỳ, tuyển mới, nghỉ việc, quân số cuối kỳ, tỷ lệ nghỉ việc; xem bảng biến động theo tháng và ba bảng cơ cấu.
4. Bấm **Xuất Excel** để tải file `bao-cao-nhan-su-<từ>-<đến>.xlsx` (nhiều sheet: tổng quan, theo tháng, theo đơn vị, theo cấp bậc, theo thâm niên).

### 3.2. Xem chi phí lương
1. Chọn tab **Chi phí lương**, chọn kỳ ở ô **Chọn kỳ lương** (hiển thị `MM/YYYY · Đã khóa` hoặc `Nháp`).
2. Xem tổng nhân viên, tổng thu nhập, tổng chi phí doanh nghiệp, rồi hai bảng **Theo đơn vị** và **Theo công trình**.
3. Nếu thấy cảnh báo về phiếu lỗi, quay lại trang Bảng lương xử lý phiếu `ERROR` rồi tính lại kỳ.
4. Bấm **Xuất Excel** để tải `chi-phi-luong-<MM-YYYY>.xlsx`.

### 3.3. Xem BHXH
1. Chọn tab **BHXH** (nhãn kèm thẻ vàng **Đối chiếu nội bộ**; chỉ hiện khi tài khoản có `PAYROLL_REPORT`, cùng điều kiện với tab Chi phí lương), chọn kỳ lương.
2. Đọc bảng theo nhân viên; dòng cuối là **Tổng cộng**.
3. Bấm **Xuất Excel** để tải `bhxh-<MM-YYYY>.xlsx`.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Báo cáo**, **Hai báo cáo**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Thấy "Chọn công ty để xem báo cáo." | Chưa chọn công ty | Chọn công ty ở ô **Công ty đang thao tác** trên thanh menu bên trái |
| Tab Chi phí lương / BHXH không hiện | Tài khoản không có `PAYROLL_REPORT` | Nhờ quản trị viên cấp quyền |
| Tab Nhân sự không hiện | Tài khoản không có `EMPLOYEE_REPORT` | Nhờ quản trị viên cấp quyền |
| Cảnh báo "Kỳ lương còn ở trạng thái nháp" | Số liệu sẽ đổi khi tính lại kỳ | Khóa kỳ ở trang Bảng lương rồi xem lại |
| Cảnh báo "N phiếu lương lỗi không được tính" | Có phiếu `ERROR` bị loại khỏi báo cáo | Sửa nguyên nhân ở trang Bảng lương, tính lại kỳ |
| Cảnh báo kỳ lương không có thành phần BHXH | Mã thành phần trong cài đặt không khớp mã thật | Sửa `payroll.report.bhxh_*_component` hoặc thêm thành phần BHXH |
| Báo lỗi khi chọn khoảng ngày | Quá 36 tháng hoặc ngày kết thúc trước ngày bắt đầu | Chọn lại khoảng ngày |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tab Nhân sự | `GET /api/employees/tenants/{tenantId}/reports/workforce?from=&to=` |
| Xuất Excel nhân sự | `GET /api/employees/tenants/{tenantId}/reports/workforce/export?from=&to=` |
| Danh sách kỳ lương trong ô chọn | `GET /api/payroll/tenants/{tenantId}/runs` |
| Tab Chi phí lương | `GET /api/payroll/tenants/{tenantId}/runs/{runId}/reports/cost` (+ `/export`) |
| Tab BHXH | `GET /api/payroll/tenants/{tenantId}/runs/{runId}/reports/bhxh` (+ `/export`) |

## 6. Giới hạn đã biết
- Báo cáo BHXH chưa theo mẫu nộp cơ quan BHXH (xem 2.3).
- Chi phí lương chỉ có hai cách gom: đơn vị và công trình; chưa có so sánh giữa các kỳ hay biểu đồ.
- Báo cáo nhân sự không lọc theo đơn vị hoặc công trình và không có danh sách tên người tuyển mới/nghỉ việc, chỉ số lượng.
- Bảng đơn vị hiển thị tên đơn vị tại ngày kết thúc; đơn vị đã đổi tên giữa kỳ sẽ hiện tên mới nhất tại ngày đó.
- Chưa kiểm chứng trên trình duyệt với dữ liệu thật; số liệu được kiểm bằng test tích hợp phía backend (`PayrollReportIntegrationTest`).

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Thêm page Báo cáo: tab Nhân sự, Chi phí lương, BHXH và xuất Excel | [#8](https://github.com/SiteForceOS/crewlink-reactjs/pull/8) |
| 2026-10-26 | Cập nhật cho khớp giao diện: ô **Công ty đang thao tác** nằm ở đầu thanh menu bên trái | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
| 2026-12-09 | Sửa đường dẫn menu ở 3.1 thành **Lương & báo cáo › Báo cáo**; ghi rõ tab BHXH vẫn còn, chỉ hiện khi có `PAYROLL_REPORT` | |
