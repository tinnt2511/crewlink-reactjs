# Phép & đơn từ

| | |
|---|---|
| **Đường dẫn** | `/leave` |
| **Menu** | Chấm công & phép › Phép & đơn từ |
| **Quyền cần có** | `LEAVE_READ` để vào page; `LEAVE_REQUEST` để gửi đơn (cả hai mặc định: ADMIN, HR, MANAGER, EMPLOYEE) |
| **Mã nguồn** | `src/pages/LeavePage.tsx` |
| **Backend** | Module `leave` — `src/main/java/vn/crewlink/leave/README.md`; module `workflow` cho luồng duyệt — `docs/api-reference.md` mục "Attendance và leave" |

## 1. Mục đích
Cho nhân viên xem quỹ phép năm của mình theo chính sách công ty, gửi các loại đơn (phép năm, nghỉ không lương, nghỉ chế độ, tăng ca, công tác, đi muộn, về sớm) và theo dõi trạng thái duyệt. HR/quản lý có `LEAVE_READ` ở phạm vi công ty có thể chọn nhân viên khác để xem quỹ phép và lịch sử đơn (nhưng không gửi thay).

## 2. Nghiệp vụ và quy tắc
- Phải có công ty (ô **Công ty đang thao tác** ở đầu thanh menu bên trái (chỉ hiện khi có hơn một công ty; nếu chỉ có một công ty thì tự dùng công ty đó)) và chọn **Nhân viên** (và **Năm**, mặc định năm hiện tại, 2020–2100) mới thấy dữ liệu; chưa chọn thì page hiện "Chọn công ty và nhân viên để xem phép.". Nhân viên thường chỉ xem được bản thân (phạm vi SELF); xem người khác cần phạm vi công ty.
- **Form "Gửi đơn mới" chỉ hiện khi** tài khoản có `LEAVE_REQUEST` **và** nhân viên đang chọn chính là mình. Không có chức năng gửi đơn thay người khác trên page này.
- Các **Loại đơn**: Phép năm, Nghỉ không lương, Nghỉ chế độ, Tăng ca, Công tác, Đi muộn, Về sớm. Trường **Số phút (đi muộn/về sớm)**: bắt buộc (1–1440) với Tăng ca, Đi muộn, Về sớm và **không được điền** với các loại còn lại; sai → 400 "Loại đơn, khoảng ngày hoặc số phút không hợp lệ".
- **Khoảng ngày** phải cùng một năm dương lịch, ngày bắt đầu ≤ ngày kết thúc, không sớm hơn 1 năm trước và không muộn hơn 2 năm sau hôm nay; ngày bắt đầu không trước ngày vào làm và nhân viên phải đang hoạt động (409 "Nhân viên không hoạt động tại ngày bắt đầu đơn"). Với Phép năm/Nghỉ không lương/Nghỉ chế độ, trùng ngày với đơn nghỉ khác chưa bị từ chối → 409 "Đã có đơn nghỉ trùng ngày".
- **Quỹ phép** (khối "Quỹ phép <năm>"): Phép cơ bản, Thâm niên, Chuyển kỳ, Đang chờ, Còn lại (đơn vị ngày). Chính sách là cài đặt cấp công ty (`leave.annual.days`, `leave.seniority.years_per_bonus`, `leave.carryover.max_days`, `leave.carryover.expiry_month`), **mặc định đều bằng 0** vì chính sách chưa chốt. Nếu Phép cơ bản bằng 0, page hiện cảnh báo vàng "Chính sách phép của công ty chưa được cấu hình hoặc số ngày phép cơ bản bằng 0." — cần quản trị cấu hình ở page Cài đặt.
- Thâm niên: số năm tròn tính từ ngày vào làm tại 1/1 của năm. Phép chuyển kỳ không chuyển tiếp nhiều năm và hết hạn sau tháng công ty cấu hình (nếu khác 0).
- Ngày nghỉ tính từ thứ Hai đến thứ Sáu; ngày lễ và ca đặc thù **chưa** được khấu trừ khỏi số ngày nghỉ.
- Số dư tính từ đơn đã duyệt và **giữ chỗ cho đơn đang chờ** (cột "Đang chờ"). Hệ thống khóa theo công ty/nhân viên/năm khi gửi nên không thể đăng ký vượt quỹ bằng cách gửi đồng thời; đơn Phép năm vượt quỹ bị từ chối 409 "Quỹ phép còn lại không đủ" (hoặc khi khoảng ngày không có ngày làm việc nào). Chỉ đơn Phép năm trừ quỹ; các loại khác không trừ phép năm.
- **Luồng duyệt**: đơn gửi xong được đưa vào luồng loại hồ sơ "Đơn nghỉ phép" (`LEAVE_REQUEST`) của page Phê duyệt (wiki `workflow`). Trạng thái cột "Trạng thái" cập nhật khi luồng kết thúc (duyệt/từ chối). **Công ty chưa kích hoạt luồng duyệt cho loại này thì không gửi được đơn (409).** Không có chức năng tự duyệt; người gửi không tự duyệt đơn của mình.
- Khi đơn được duyệt/từ chối, công ngày của các ngày liên quan được tính lại (nghỉ có lương `P`/`CĐ`/`CT`, `KL`; OT chỉ tính tới số phút trong đơn Tăng ca đã duyệt; đơn Đi muộn/Về sớm hoàn lại số phút tương ứng) — xem wiki `attendance`.
- Page không có nút hủy/sửa/rút đơn đã gửi.

**Phạm vi dữ liệu**: xem quỹ phép và danh sách đơn của một nhân viên được phép với phạm vi toàn công ty (COMPANY), chính mình (SELF) hoặc nhân viên thuộc cây đơn vị mình quản lý trong năm được hỏi. Không xác định được cây quản lý (Neo4j lỗi) thì trả 503.

## 3. Hướng dẫn sử dụng

### 3.1. Xem quỹ phép
1. Vào **Phép & đơn từ**, chọn công ty ở thanh menu bên trái nếu có nhiều công ty; **Nhân viên** mặc định là chính bạn nếu tài khoản có hồ sơ nhân viên.
2. Chọn **Năm**. Xem các số Phép cơ bản, Thâm niên, Chuyển kỳ, Đang chờ, Còn lại.

### 3.2. Gửi đơn
1. Đảm bảo **Nhân viên** là chính bạn.
2. Ở "Gửi đơn mới": chọn **Loại đơn**, chọn **Khoảng ngày**, nhập **Số phút (đi muộn/về sớm)** nếu loại đơn cần, nhập **Lý do**.
3. Bấm **Gửi duyệt**; thông báo "Đã gửi đơn chờ duyệt" nghĩa là đơn vào luồng duyệt.
4. Theo dõi ở bảng "Lịch sử đơn" (Loại, Bắt đầu, Kết thúc, Lý do, Trạng thái) và quỹ phép (số "Đang chờ" tăng).

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Phép năm & đơn từ**, **Gửi đơn**, **Lịch sử đơn**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Trạng thái `PENDING` | Đơn đang chờ người duyệt trong luồng | Chờ hoặc nhắc người duyệt (page Phê duyệt) |
| Trạng thái `APPROVED` / `REJECTED` | Luồng đã kết thúc (giá trị hiển thị nguyên văn từ backend) | Nếu bị từ chối, gửi đơn mới |
| Cảnh báo vàng về chính sách phép | Phép cơ bản = 0 | Cấu hình chính sách phép của công ty |
| Không thấy form "Gửi đơn mới" | Thiếu `LEAVE_REQUEST` hoặc đang xem nhân viên khác | Chọn lại chính mình |
| Gửi đơn lỗi 409 | "Quỹ phép còn lại không đủ", "Đã có đơn nghỉ trùng ngày", nhân viên không hoạt động, hoặc công ty chưa cấu hình luồng duyệt `LEAVE_REQUEST` | Giảm số ngày / đổi ngày / nhờ quản trị cấu hình luồng |
| Gửi đơn lỗi 400 | Dữ liệu sai (thiếu/thừa số phút, khoảng ngày vắt qua năm hoặc ngoài giới hạn) | Sửa theo nội dung lỗi |
| 503 "Chưa xác định được phạm vi nhân viên bạn quản lý..." | Dịch vụ sơ đồ tổ chức (Neo4j) tạm thời không khả dụng nên hệ thống không xác định được phạm vi xem; hệ thống từ chối thay vì cấp quyền rộng hơn | Thử lại sau; báo quản trị nếu kéo dài |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Xem quỹ phép | `GET /api/leave/tenants/{tenantId}/employees/{employeeId}/balance?year=` |
| Xem lịch sử đơn | `GET /api/leave/tenants/{tenantId}/employees/{employeeId}/requests?year=` |
| Gửi duyệt | `POST /api/leave/tenants/{tenantId}/requests` |

## 6. Giới hạn đã biết
- Chưa hủy/sửa/rút đơn đã gửi; chưa có nút duyệt ngay trên page (duyệt ở page Phê duyệt).
- Nghỉ nửa ngày chưa được mô hình hóa; ngày lễ và ca đặc thù chưa được trừ khỏi số ngày nghỉ; số ngày của đơn do backend tính theo thứ Hai–Thứ Sáu.
- Cột Trạng thái hiển thị mã trạng thái thô của backend, chưa Việt hóa.
- Chính sách phép mặc định bằng 0 cho tới khi công ty cấu hình; page chưa có màn hình cấu hình chính sách riêng (không xác minh được vị trí cấu hình trên giao diện ở thời điểm viết).
- Chưa kiểm chứng từng thông báo lỗi chi tiết với backend chạy thật.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-17 | Hiển thị nhãn tiếng Việt thay cho mã trạng thái/loại thô (`src/constants/labels.ts`) | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-10-26 | Bỏ mô tả bộ lọc **Công ty** trong page (công ty chọn ở thanh menu bên trái) | |
| 2026-10-26 | Thêm quy tắc phạm vi dữ liệu theo cây tổ chức và thông báo 503 | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
