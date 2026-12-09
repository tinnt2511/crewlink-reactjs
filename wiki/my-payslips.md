# Phiếu lương của tôi

| | |
|---|---|
| **Đường dẫn** | `/payslips` |
| **Menu** | Lương & báo cáo › Phiếu lương của tôi |
| **Quyền cần có** | `PAYSLIP_VIEW` (mặc định: ADMIN, HR, MANAGER, EMPLOYEE) |
| **Mã nguồn** | `src/pages/MyPayslipsPage.tsx` (dùng lại `PayslipLines` từ `PayrollPage.tsx`; ngăn "Vì sao?" ở `src/components/PayslipLineageDrawer.tsx`) |
| **Backend** | Module `payroll` — endpoint `/me/payslips` và `/employees/{employeeId}/payslips`; module `graph` — endpoint `/payslip-lines/{lineId}/lineage` |

## 1. Mục đích
Cho mỗi nhân viên xem phiếu lương của chính mình theo năm (người có quyền xem lương toàn công ty xem thêm được phiếu của nhân viên khác), kèm giải thích từng dòng (thành phần, công thức, giá trị đầu vào, số tiền) và nút **Vì sao?** cho biết số liệu đến từ đâu (công thức, bảng công đã chốt, log chấm công, đơn đã duyệt).

## 2. Nghiệp vụ và quy tắc
- **Chỉ hiện phiếu của kỳ đã duyệt và khóa.** Kỳ còn Nháp không bao giờ xuất hiện; nhân viên không thấy lương tạm tính. Giao diện ghi: "Chỉ hiển thị phiếu lương của các kỳ đã được duyệt và khóa." Backend lọc đúng như vậy (README module payroll).
- Mặc định **tự tải phiếu của chính mình** theo **công ty của nhân viên đang đăng nhập**, không cần chọn gì: máy chủ lấy nhân viên từ tài khoản đăng nhập. Tài khoản không gắn với hồ sơ nhân viên thì không có phiếu để hiển thị.
- Người có `PAYROLL_READ` (mặc định ADMIN, HR) thấy thêm bộ lọc **Nhân viên** (công ty lấy từ ô **Công ty đang thao tác** ở đầu thanh menu bên trái (chỉ hiện khi có hơn một công ty; nếu chỉ có một công ty thì tự dùng công ty đó)); để trống **Nhân viên** (hiện "Chính tôi (mặc định)") là xem phiếu của mình. Chọn nhân viên khác thì tiêu đề đổi thành **Phiếu lương nhân viên** và dữ liệu lấy từ phiếu của người đó. Đổi công ty thì ô **Nhân viên** về mặc định. Người không có `PAYROLL_READ` không thấy bộ lọc này.
- Phiếu của người khác cũng chỉ gồm các kỳ đã khóa; máy chủ kiểm tra `PAYROLL_READ` và quyền COMPANY của công ty được chọn (thiếu thì 403).
- Dữ liệu lọc theo **Năm** (mặc định năm hiện tại) và theo công ty đang chọn (mặc định là công ty của nhân viên đăng nhập).
- Quyền `PAYSLIP_VIEW` mặc định cấp cho mọi vai trò, kể cả ADMIN và HR; quyền này không cho xem phiếu người khác; xem phiếu người khác cần `PAYROLL_READ` (xem thêm page [payroll](./payroll.md)).
- **Vì sao?**: nút ở từng dòng phiếu, mở ngăn cây nguồn gốc của dòng đó. Xem dòng của **chính mình** cần `GRAPH_LINEAGE_SELF` (mặc định mọi vai trò); xem dòng của nhân viên khác cần `GRAPH_LINEAGE_QUERY` (ADMIN, HR). Không có quyền thì không hiện nút. Máy chủ chỉ cho xem nguồn gốc dòng lương của chính mình ở đường dẫn dành cho nhân viên (xem của người khác bị 403).
- Cây nguồn gốc chỉ có công thức đã dùng, bảng công tháng đã chốt, các ngày công, log chấm công (Vào/Ra, giờ, nguồn), đơn đã duyệt và lịch phân ca; **không hiển thị số tiền** (số tiền vẫn ở bảng phiếu).
- Không có quyền thì page không hiện trong menu và vào trực tiếp `/payslips` bị chặn.

## 3. Hướng dẫn sử dụng
### 3.1. Xem phiếu lương
1. Mở **Phiếu lương của tôi**.
2. Phiếu của bạn tự hiện theo công ty của bạn. Chọn **Năm** để đổi năm.
3. Nếu có quyền `PAYROLL_READ`: chọn **Nhân viên** (gõ mã hoặc tên để tìm) để xem phiếu người khác; xóa lựa chọn để quay lại phiếu của mình.
4. Mỗi kỳ là một dòng "Tháng M/YYYY — thực lĩnh N". Bấm để mở: bảng gồm **Thành phần** (kèm loại Thu nhập/Khấu trừ/Hiển thị), **Công thức (v)** kèm số phiên bản, **Giá trị đầu vào**, **Số tiền**.

### 3.2. Xem nguồn gốc một dòng lương ("Vì sao?")
1. Mở một kỳ trong danh sách, bấm **Vì sao?** ở dòng cần hỏi.
2. Ngăn bên phải hiện cây: **Công thức** (phiên bản), **Hồ sơ lương** hiệu lực cuối kỳ (cho lương cơ bản, phụ cấp), **Tham số pháp lý** đã áp dụng (tỷ lệ BHXH, biểu thuế, kèm ngày hiệu lực), **Bảng công tháng đã chốt**, các **Công ngày** và bên dưới là **Log chấm công**, **Đơn đã duyệt**, **Lịch phân ca** của ngày đó. Bấm mũi tên để mở/thu từng nhánh.
3. Dòng chỉ dùng lương cơ bản/phụ cấp/tỷ lệ pháp lý chỉ có nhánh công thức và nhánh hồ sơ lương/tham số pháp lý tương ứng. Ngày công có ghi "suy ra" nghĩa là nguồn được dựng lại từ dữ liệu hiện có vì tháng đó chốt trước khi hệ thống ghi nhận nguồn lúc tính công. Ngăn chỉ hiện khóa tham chiếu và ngày hiệu lực, không hiện số tiền của hồ sơ lương.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Phiếu lương**, **Đọc phiếu**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Chưa có phiếu lương đã khóa" | Năm đó chưa có kỳ nào khóa, hoặc tài khoản chưa gắn hồ sơ nhân viên | Chờ kế toán khóa kỳ; liên hệ HR nếu nghi ngờ |
| Hộp lỗi (QueryError) | Gọi API thất bại, ví dụ 403 thiếu quyền | Thử lại hoặc liên hệ quản trị |
| Ngăn Vì sao? báo "Chưa có dữ liệu truy vết cho dòng này" (thông báo xanh, có nút **Thử lại**) | Kỳ khóa trước khi có tính năng, đồ thị chưa kịp cập nhật (thường vài giây), hoặc dòng không có nhánh nào để hiển thị | Bấm **Thử lại** sau vài giây; kỳ cũ cần quản trị dựng lại dữ liệu truy vết |
| 403 khi bấm Vì sao? ở phiếu người khác | Thiếu `GRAPH_LINEAGE_QUERY` | Nhờ quản trị cấp quyền |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tải phiếu của mình theo năm | `GET /api/payroll/tenants/{tenantId}/me/payslips?year=` |
| Tải phiếu của nhân viên khác theo năm | `GET /api/payroll/tenants/{tenantId}/employees/{employeeId}/payslips?year=` |
| Vì sao? — dòng lương của chính mình | `GET /api/graph/tenants/{tenantId}/me/payslip-lines/{lineId}/lineage` |
| Vì sao? — dòng lương của nhân viên khác | `GET /api/graph/tenants/{tenantId}/payslip-lines/{lineId}/lineage` |

## 6. Giới hạn đã biết
- Chỉ xem, không tải về hay in phiếu.
- Chỉ lọc theo năm, không có tìm kiếm theo tháng.
- Thực lĩnh trong tiêu đề từng kỳ định dạng theo vi-VN và không kèm đơn vị tiền tệ.
- Danh sách nhân viên trong bộ lọc có thể không đủ nếu tài khoản bị giới hạn phạm vi xem nhân viên; chưa kiểm chứng.
- Chưa kiểm chứng với dữ liệu thật: endpoint xem phiếu người khác chưa có test tự động.

- Vì sao?: chưa có cho kỳ khóa trước khi có tính năng truy vết; liên kết ngày công → log/đơn được dựng lại từ bảng công đã chốt; đã kiểm trên trình duyệt với dữ liệu mẫu (xem trên màn hình hẹp: ngăn mở toàn màn hình, không tràn ngang); chưa đo thời gian phản hồi trên dữ liệu staging.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-17 | Mặc định tải phiếu theo công ty của người đăng nhập; người có `PAYROLL_READ` có thêm bộ lọc Công ty và Nhân viên; thêm endpoint `/employees/{employeeId}/payslips` | — |
| 2026-10-20 | Thêm nút **Vì sao?** ở từng dòng phiếu lương (cây nguồn gốc: công thức, bảng công đã chốt, ngày công, log, đơn) | [#22](https://github.com/SiteForceOS/crewlink-reactjs/pull/22) |
| 2026-10-25 | Ngăn **Vì sao?** thêm nhánh **Hồ sơ lương** và **Tham số pháp lý** (BHXH, thuế), đánh dấu ngày công "suy ra" | — |
| 2026-10-26 | Ngăn **Vì sao?** báo thân thiện (không hiện mã kỹ thuật) khi chưa có dữ liệu truy vết, kèm nút **Thử lại**; ghi nhận đã kiểm trên trình duyệt (#90) | |
| 2026-10-26 | Bỏ mô tả bộ lọc **Công ty** trong page (công ty chọn ở thanh menu bên trái) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
