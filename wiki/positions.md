# Vị trí & Cấp bậc

| | |
|---|---|
| **Đường dẫn** | `/employees/positions` |
| **Menu** | Nhân sự › Vị trí & cấp bậc |
| **Quyền cần có** | Xem: `EMPLOYEE_READ`. Thêm / Sửa / Xóa: `EMPLOYEE_WRITE` (vai trò mặc định: ADMIN, HR). Danh sách đơn vị lấy thêm bằng `ORG_UNIT_READ` |
| **Mã nguồn** | `src/pages/PositionsPage.tsx` (gồm component con `Staffing`), `src/api/employeeApi.ts` |
| **Backend** | Module `employee` — `README.md` mục "Cấp bậc, vị trí và định biên"; `docs/api-reference.md` (`/api/employees/positions*`) |

## 1. Mục đích
Quản lý danh mục **vị trí** (chức danh gắn với một đơn vị tổ chức, có định biên), danh mục **cấp bậc** (ngạch/bậc dùng chung) và theo dõi **định biên**: một vị trí cần bao nhiêu người, đang có bao nhiêu, còn thiếu hay vượt. HR dùng khi lập kế hoạch nhân sự và trước khi điều động.

## 2. Nghiệp vụ và quy tắc
- **Vị trí gắn cố định với một đơn vị**: chọn "Đơn vị" khi tạo, không đổi được khi sửa (ô bị khóa). Sửa được Tên vị trí, Cấp bậc và Số lượng định biên.
- **Số lượng định biên là số nguyên >= 1** (mặc định 1). Giá trị < 1 bị form chặn và backend trả 400.
- **Cấp bậc có Mã (không đổi sau khi tạo), Tên cấp bậc và Thứ bậc (số nguyên >= 0).** Mã trùng: 400 "Mã cấp bậc đã tồn tại".
- **Danh mục cấp bậc dùng chung toàn hệ thống**, nên chỉ `EMPLOYEE_WRITE` với phạm vi COMPANY không giới hạn mới ghi được; người có phạm vi hẹp sẽ bị 403.
- **Xóa bị chặn khi còn tham chiếu**: vị trí đã từng có phân công (kể cả lịch sử) không xóa được; cấp bậc đang được vị trí sử dụng không xóa được. Backend trả 409 ("Dữ liệu trùng hoặc đang được tham chiếu"), không cascade, nhằm giữ lịch sử công tác.
- **Định biên được tính theo ngày**: "Đang giữ vị trí" là số nhân viên có phân công hiệu lực tại ngày chọn (`Hiệu lực từ <= ngày < Hiệu lực đến`). "Định biên hiện tại" luôn là con số đang cấu hình, không khôi phục lịch sử thay đổi định biên.
- **Còn trống = max(định biên - đang giữ, 0); Vượt định biên = max(đang giữ - định biên, 0).** Vượt định biên chỉ là cảnh báo hiển thị, hệ thống không chặn điều động và không gửi thông báo.
- Nút "Thêm vị trí" bị vô hiệu hóa nếu chưa có đơn vị tổ chức nào hoặc chưa có cấp bậc nào — cần tạo trước.

## 3. Hướng dẫn sử dụng

### 3.1. Thêm cấp bậc (làm trước khi thêm vị trí)
1. Vào tab **Danh mục cấp bậc**, bấm **Thêm cấp bậc**.
2. Nhập **Mã cấp bậc**, **Tên cấp bậc**, **Thứ bậc** (số, 0 trở lên), bấm OK. Thành công: "Đã lưu cấp bậc".
3. Bảng có cột Mã, Tên cấp bậc, Thứ bậc (bấm tiêu đề để sắp xếp), Thao tác **Sửa** / **Xóa**. Sửa không đổi được Mã.

### 3.2. Thêm / sửa vị trí
1. Ở tab **Vị trí & Định biên**, (tùy chọn) lọc bằng ô **Lọc đơn vị** ("Tất cả đơn vị" mặc định).
   Bảng có cột **Đang giữ** (số người có phân công hiệu lực hôm nay, kèm "trống N" hoặc nhãn cam "vượt N" khi vượt định biên), lấy từ API định biên hàng loạt.
2. Bấm **Thêm vị trí**; chọn **Đơn vị**, nhập **Tên vị trí**, chọn **Cấp bậc**, nhập **Số lượng định biên**. Nếu đang lọc một đơn vị thì Đơn vị được điền sẵn.
3. Bấm OK. Thành công: "Đã lưu vị trí". Để sửa, bấm **Sửa** ở dòng vị trí.

### 3.3. Xem định biên
1. Ở dòng vị trí bấm **Định biên** (mọi người có `EMPLOYEE_READ` thấy nút này).
2. Ngăn kéo hiện theo tên vị trí; chọn **Ngày thống kê định biên** (mặc định hôm nay).
3. Đọc: Định biên hiện tại, Đang giữ vị trí, Vị trí còn trống, Vượt định biên (hiển thị cảnh báo vàng khi > 0).

### 3.4. Xóa
1. Bấm **Xóa** ở dòng; xác nhận trong hộp "Xóa vị trí này?" hoặc "Xóa cấp bậc này?". Thành công: "Đã xóa". Nếu bị chặn, thông báo lỗi 409 hiện ở góc màn hình.

### Tour giới thiệu trang
Tour ngắn chỉ vào từng khu vực của trang: thứ tự tạo cấp bậc trước vị trí sau, ô lọc đơn vị, bảng vị trí với cột **Định biên** và **Đang giữ**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Dữ liệu trùng hoặc đang được tham chiếu" (409) | Xóa vị trí đã có phân công, hoặc cấp bậc đang dùng | Giữ lại; nếu thừa, giảm Số lượng định biên |
| "Mã cấp bậc đã tồn tại" (400) | Trùng mã cấp bậc | Dùng mã khác |
| 403 khi lưu cấp bậc | Thiếu phạm vi COMPANY không giới hạn | Nhờ ADMIN |
| Nút "Thêm vị trí" xám | Chưa có đơn vị hoặc cấp bậc, hoặc thiếu `EMPLOYEE_WRITE` | Tạo đơn vị ([org-structure](./org-structure.md)) / cấp bậc trước |
| Cột Đơn vị / Cấp bậc hiện "—" | Không tra được tên (thiếu `ORG_UNIT_READ` hoặc dữ liệu chưa tải) | Tải lại / xin quyền |
| Vượt định biên > 0 | Số người nhiều hơn định biên | Chỉ để cảnh báo; điều chỉnh định biên hoặc điều động |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách vị trí / lọc đơn vị | `GET /api/employees/positions?orgUnitId=` |
| Danh sách đơn vị (ô lọc) | `GET /api/organizations/units` |
| Thêm vị trí | `POST /api/employees/positions` |
| Sửa vị trí | `PUT /api/employees/positions/{id}` |
| Xóa vị trí | `DELETE /api/employees/positions/{id}` |
| Định biên | `GET /api/employees/positions/{id}/staffing?atDate=` |
| Danh mục cấp bậc | `GET /api/employees/positions/job-levels` |
| Thêm / Sửa / Xóa cấp bậc | `POST` / `PUT` / `DELETE /api/employees/positions/job-levels[/{id}]` |

## 6. Giới hạn đã biết
- Danh sách vị trí không phân trang, không tìm kiếm theo tên; không hiển thị số người đang giữ ngay ở bảng (phải mở ngăn kéo "Định biên" từng vị trí).
- Ô "Lọc đơn vị" và cột Đơn vị dùng danh sách đơn vị hiện hành hôm nay; đơn vị chưa hiệu lực có thể không hiện tên.
- Không có lịch sử thay đổi định biên; số liệu theo ngày chỉ đổi phần "Đang giữ vị trí".
- Không xác minh được cách giá trị Thứ bậc ảnh hưởng đến nghiệp vụ khác (lương, điều động) — page chỉ lưu và sắp xếp.
- Không xác minh được hành vi khi hạ định biên xuống dưới số người đang giữ (theo README backend: chỉ báo "Vượt định biên", không chặn).

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
