# Hồ sơ Nhân viên

| | |
|---|---|
| **Đường dẫn** | `/employees` |
| **Menu** | Nhân sự › Hồ sơ nhân viên |
| **Quyền cần có** | `EMPLOYEE_READ` để vào page (vai trò mặc định: ADMIN, HR, MANAGER, EMPLOYEE). Các phần con cần quyền riêng, xem mục 2. |
| **Mã nguồn** | `src/pages/EmployeesPage.tsx` + `BankAccountsPanel.tsx`, `DependentsPanel.tsx`, `EmergencyContactsPanel.tsx`, `SocialVisibilityPanel.tsx` |
| **Backend** | Module `employee` — `src/main/java/vn/crewlink/employee/README.md` (mục CO-05..09, "Hồ sơ và CCCD", "Scope và điều động"); `docs/api-reference.md` mục Employee |

## 1. Mục đích
Page là nơi HR tra cứu, tạo và sửa hồ sơ nhân viên, đồng thời quản lý các dữ liệu nhạy cảm đi kèm hồ sơ: CCCD/CMND, tài khoản ngân hàng nhận lương, người phụ thuộc (đăng ký giảm trừ gia cảnh), liên hệ khẩn cấp và các trường được phép hiển thị trên Social. Quản lý, nhân viên thường chỉ thấy những hồ sơ nằm trong phạm vi dữ liệu (scope) được cấp. Việc đổi phòng ban/vị trí/công trình không làm ở đây mà ở page [Điều động Công tác](./employee-reassign.md) (nút **Điều động** trên mỗi dòng dẫn sang đó).

## 2. Nghiệp vụ và quy tắc

### Quyền và phạm vi dữ liệu
- Mỗi chức năng có quyền riêng, giao diện ẩn nút/panel nếu thiếu quyền:
  - Nút **Thêm nhân viên**, **Sửa**, panel **Người phụ thuộc** (thêm/sửa/hủy), panel **Hiển thị trên Social**: cần `EMPLOYEE_WRITE` (ADMIN, HR). Riêng panel Hiển thị trên Social chỉ xuất hiện khi có `EMPLOYEE_WRITE`.
  - Panel **Liên hệ khẩn cấp**: xem cần `EMPLOYEE_EMERGENCY_CONTACT_READ` (ADMIN, HR, MANAGER); thêm/sửa/hủy cần `..._WRITE` (ADMIN, HR).
  - Panel **Tài khoản ngân hàng**: xem cần `EMPLOYEE_BANK_ACCOUNT_READ`, ghi cần `EMPLOYEE_BANK_ACCOUNT_WRITE` (mặc định chỉ ADMIN, HR). Quyền này độc lập với `EMPLOYEE_READ/WRITE`: có quyền hồ sơ thông thường không đồng nghĩa xem được số tài khoản.
  - Nút **Điều động**: cần `EMPLOYEE_ASSIGNMENT_WRITE` (ADMIN, HR, MANAGER).
- Backend kiểm tra thêm scope của từng nhân viên (SELF, ORG_UNIT và đơn vị con, WORK_SITE, COMPANY). Ngoài scope trả **403**; danh sách chỉ chứa hồ sơ trong scope. Người bị giới hạn scope có thể nhận 403 thay vì 404 để không lộ sự tồn tại của hồ sơ.
- Sau khi nâng cấp hệ thống, quyền mới (ngân hàng, liên hệ khẩn cấp, Social) chỉ có hiệu lực khi đã chạy `./crew upgrade`; nếu chưa, panel tương ứng sẽ không hiện hoặc báo 403.

### Hồ sơ
- **Mã nhân viên** là duy nhất trong một công ty và không sửa được sau khi tạo. Trùng mã: lỗi 400 "Mã nhân viên đã tồn tại: ...".
- Tạo hồ sơ mới cần quyền `EMPLOYEE_WRITE` ở phạm vi COMPANY của đúng công ty (vì hồ sơ chưa có điều động nên chưa thuộc đơn vị nào). Thiếu thì 403.
- Ngày sinh không được ở tương lai (ô chọn ngày chặn, backend cũng kiểm tra); email phải đúng định dạng; đường dẫn ảnh đại diện phải là URL hợp lệ.
- **Ngày vào làm** chỉ nhập khi tạo; form sửa không có ô này.
- **Trạng thái**: Đang làm việc (`ACTIVE`), Ngừng hoạt động (`INACTIVE`), Đã thôi việc (`TERMINATED`). Chỉ chọn được ở form sửa; form tạo mới không có ô này (giá trị ban đầu do backend gán, chưa xác minh cụ thể).
- Form sửa theo ngữ nghĩa PUT: trường tùy chọn để trống sẽ bị xóa (về null). Riêng CCCD có cơ chế riêng bên dưới.
- Mọi thay đổi hồ sơ được ghi nhật ký kiểm toán (chỉ tên trường đổi, không có giá trị PII). Nếu ghi nhật ký lỗi thì thay đổi bị hủy (rollback).

### CCCD / CMND (mã hóa)
- Chỉ nhận **9 hoặc 12 chữ số** (CMND cũ / CCCD). Sai định dạng: form báo "Nhập 9 hoặc 12 chữ số", backend trả 400.
- Lưu mã hóa AES-256-GCM; danh sách luôn trả CCCD rỗng, chỉ khi mở **Chi tiết** hệ thống mới giải mã và hiển thị trong ô mật khẩu (che dấu, bấm biểu tượng mắt để xem).
- Khi sửa: để trống ô **CCCD / CMND** = giữ số cũ; muốn xóa hãy tick **Xóa CCCD / CMND đã lưu** (khi đó ô nhập bị khóa).
- Hậu quả nếu máy chủ thiếu khóa `CREWLINK_EMPLOYEE_NATIONAL_ID_KEY`: lưu/đọc CCCD, số tài khoản, số giấy tờ người phụ thuộc đều thất bại và thao tác bị rollback, không bao giờ lưu plaintext. Mất khóa đồng nghĩa không giải mã lại được dữ liệu cũ nên khóa phải được sao lưu cùng DB.

### Tài khoản ngân hàng nhận lương
- Một nhân viên có thể có nhiều tài khoản, nhưng **tối đa một tài khoản chính** (cột **Nhận lương** hiện nhãn **Chính**). Tài khoản đầu tiên tự động là chính.
- **Đặt làm chính** chuyển cờ sang tài khoản khác (cờ cũ tự hạ). Cờ chính chỉ chọn được khi **Thêm** (ô "Đặt làm tài khoản nhận lương chính") hoặc qua nút **Đặt làm chính**, không qua form Sửa.
- **Không hủy được tài khoản chính khi còn tài khoản khác**: nút **Hủy** bị khóa kèm gợi ý "Chọn tài khoản khác làm chính trước khi hủy" (backend trả 409 nếu gọi thẳng). Chỉ còn một tài khoản thì được hủy; khi đó nhân viên chưa có tài khoản nhận lương.
- **Hủy** là hủy mềm, hồ sơ vẫn được giữ để đối soát chi lương nhưng biến mất khỏi giao diện.
- **Số tài khoản**: 4–34 ký tự chữ hoặc số, giữ nguyên số 0 đầu. Sai: "Nhập 4–34 ký tự chữ hoặc số". Danh sách chỉ hiện dạng che (`••••` + 4 số cuối); số đầy đủ chỉ thấy ở **Chi tiết**. Khi sửa, để trống ô số tài khoản = giữ số cũ.
- **Tên ngân hàng** và **Tên chủ tài khoản** bắt buộc (form tự điền tên nhân viên làm chủ tài khoản khi thêm mới). Hệ thống không đối chiếu tên ngân hàng/chủ tài khoản với ngân hàng thật.
- Cờ chính và thông tin tài khoản là trạng thái hiện tại, không lưu lịch sử phiên bản: sửa tài khoản sau khi đã chi lương không làm đổi chứng từ chi cũ (module lương cần chụp lại tài khoản tại thời điểm chi).

### Người phụ thuộc (đăng ký giảm trừ gia cảnh)
- Panel chỉ **lưu dữ liệu đăng ký**, không tự kết luận người đó có đủ điều kiện giảm trừ hay tính thuế, và không kiểm tra tuổi/quan hệ theo chính sách thuế.
- **Quan hệ**: Con, Vợ / chồng, Cha / mẹ, Khác. Bắt buộc: **Họ tên**, **Quan hệ**, **Ngày sinh** (không ở tương lai), **Đăng ký giảm trừ từ ngày**.
- **Đến ngày (không tính ngày này)**: khoảng giảm trừ theo quy ước `[từ ngày, đến ngày)`, tức ngày kết thúc đã **không còn** được giảm trừ. Để trống = chưa kết thúc (hiện "Chưa kết thúc"). Ngày kết thúc phải sau ngày bắt đầu, nếu không form báo "Ngày kết thúc phải sau ngày bắt đầu" (backend 400).
- **Số giấy tờ định danh** và **Mã số thuế người phụ thuộc** tùy chọn, được mã hóa; list không trả, chỉ xem ở **Chi tiết**. Sửa: để trống = giữ cũ; tick **Xóa số giấy tờ đã lưu** / **Xóa mã số thuế đã lưu** để xóa.
- Ô **Lọc theo ngày đăng ký giảm trừ** chỉ hiển thị những người đang trong khoảng giảm trừ tại ngày đã chọn; để trống = tất cả.
- **Hủy** chỉ hủy đăng ký (hủy mềm, giữ để đối soát).

### Liên hệ khẩn cấp
- Nhiều liên hệ, một liên hệ **chính** (nhãn **Chính** ở cột **Ưu tiên**); liên hệ đầu tiên tự là chính. Giống tài khoản ngân hàng: không hủy được liên hệ chính khi còn liên hệ khác (409), phải **Đặt làm chính** liên hệ khác trước.
- Bắt buộc **Họ tên người liên hệ**, **Quan hệ** (nhập tự do), **Số điện thoại** (6–30 ký tự gồm số, `+`, khoảng trắng, `()`, `-`); **Số điện thoại khác** và **Ghi chú** tùy chọn. Số điện thoại lưu dạng thường, không mã hóa.
- Dữ liệu này **không** bao giờ đi vào hồ sơ Social.

### Hiển thị trên Social
- Họ tên và ảnh đại diện luôn hiển thị trên Social. Ba trường **Số điện thoại**, **Email**, **Ngày sinh** mặc định **ẩn** (hồ sơ cũ và mới đều ẩn). Tick rồi bấm **Lưu hiển thị** để cho phép; có hiệu lực ngay ở lần đọc kế tiếp. Nút **Lưu hiển thị** chỉ bật khi có thay đổi.
- CCCD, địa chỉ, ngân hàng, người phụ thuộc, liên hệ khẩn cấp không bao giờ lộ qua Social, bất kể cài đặt.

## 3. Hướng dẫn sử dụng

### 3.1. Tìm và xem hồ sơ
1. Vào **Nhân sự & Điều động › Hồ sơ Nhân viên**.
2. Nhập vào ô **Tìm nhân viên** (tên, mã nhân viên hoặc số điện thoại) rồi Enter; chọn **Trạng thái** để lọc. Công ty được chọn ở ô **Công ty đang thao tác** trên sidebar (nhớ giữa các page), page không có ô lọc công ty riêng.
3. Bấm **Chi tiết** ở dòng cần xem: drawer **Hồ sơ nhân viên** hiện thông tin cơ bản, rồi các panel Người phụ thuộc, Liên hệ khẩn cấp, Tài khoản ngân hàng, Hiển thị trên Social và bảng **Lịch sử điều chuyển** (các cột Từ ngày, Đến ngày, Loại, Đơn vị, Lý do).

### 3.2. Thêm nhân viên
1. Bấm **Thêm nhân viên** (nút bị khóa nếu chưa tải được danh sách công ty).
2. Chọn **Công ty**, nhập **Mã nhân viên**, **Họ tên**, **Ngày vào làm** (mặc định hôm nay); điền các trường còn lại nếu có (**Ngày sinh**, **Số điện thoại**, **Email**, **Địa chỉ**, **Đường dẫn ảnh đại diện**, **CCCD / CMND**).
3. Bấm OK. Thành công hiện "Đã lưu hồ sơ nhân viên". Hồ sơ mới chưa thuộc đơn vị nào cho tới khi điều động (xem wiki `employee-reassign`).

### 3.3. Sửa hồ sơ / đổi trạng thái / xóa CCCD
1. Bấm **Sửa** ở dòng nhân viên (tiêu đề "Chỉnh sửa: <tên>").
2. Sửa các trường; đổi **Trạng thái** nếu cần. Để trống ô CCCD để giữ nguyên, hoặc tick **Xóa CCCD / CMND đã lưu**.
3. Bấm OK.

### 3.4. Thêm tài khoản ngân hàng
1. Mở **Chi tiết** nhân viên, kéo tới **Tài khoản ngân hàng**, bấm **Thêm**.
2. Nhập **Tên ngân hàng**, (tùy chọn) **Mã ngân hàng**, **Chi nhánh**, **Tên chủ tài khoản**, **Số tài khoản**; tick "Đặt làm tài khoản nhận lương chính" nếu cần.
3. Bấm OK ("Đã lưu tài khoản ngân hàng"). Đổi tài khoản chính sau này bằng **Đặt làm chính** rồi xác nhận.

### 3.5. Đăng ký người phụ thuộc
1. Ở panel **Người phụ thuộc** bấm **Thêm**.
2. Điền thông tin theo mục 2 (nhớ **Đăng ký giảm trừ từ ngày**; mặc định là ngày đầu tháng hiện tại). Khi người đó hết được giảm trừ, **Sửa** và đặt **Đến ngày**, đừng xóa bản ghi.

### 3.6. Cho phép hiển thị số điện thoại/email trên Social
1. Ở panel **Hiển thị trên Social** tick các trường muốn công khai.
2. Bấm **Lưu hiển thị**.

### Tour giới thiệu trang
Tour ngắn chỉ vào từng khu vực của trang: nút **Thêm nhân viên**, ô tìm kiếm và lọc trạng thái, các nút **Chi tiết** / **Sửa** / **Điều động** trong bảng. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Mã nhân viên đã tồn tại: X" | Trùng mã trong cùng công ty | Dùng mã khác |
| "Nhập 9 hoặc 12 chữ số" | CCCD/CMND sai độ dài | Nhập đúng 9 hoặc 12 số |
| "Nhập 4–34 ký tự chữ hoặc số" | Số tài khoản sai định dạng | Bỏ dấu cách/ký tự lạ |
| Nút **Hủy** (tài khoản/liên hệ chính) bị mờ | Còn bản ghi khác nên không được bỏ bản ghi chính | **Đặt làm chính** bản ghi khác trước |
| "Dữ liệu trùng hoặc đang được tham chiếu" (409) | Vi phạm ràng buộc DB (ví dụ hai bản ghi chính) | Tải lại danh sách và thao tác lại |
| "Ngoài phạm vi dữ liệu được cấp quyền" (403) | Nhân viên nằm ngoài scope của bạn | Nhờ ADMIN cấp scope phù hợp |
| Không thấy panel Ngân hàng / Liên hệ khẩn cấp / Social | Thiếu quyền tương ứng (hoặc chưa chạy `./crew upgrade`) | Xin cấp quyền, xem mục 2 |
| Nút **Thêm nhân viên** mờ | Chưa tải được danh sách công ty (cần `ORG_UNIT_READ`) | Tải lại trang hoặc xin quyền xem công ty |
| Khung lỗi kèm nút thử lại | Gọi API thất bại | Bấm thử lại; nếu lặp lại, gửi mã trace trong thông báo cho dev |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách / tìm kiếm | `GET /employees?tenantId=&keyword=&status=` |
| Chi tiết | `GET /employees/{id}` |
| Thêm nhân viên | `POST /employees` |
| Sửa hồ sơ | `PUT /employees/{id}` |
| Lịch sử điều chuyển | `GET /employees/{id}/assignments` |
| Tài khoản ngân hàng (list, chi tiết, thêm, sửa, đặt chính, hủy) | `GET/POST /employees/{id}/bank-accounts`, `GET/PUT/DELETE .../bank-accounts/{accId}`, `PUT .../bank-accounts/{accId}/primary` |
| Người phụ thuộc | `GET/POST /employees/{id}/dependents` (`?atDate=`), `GET/PUT/DELETE .../dependents/{depId}` |
| Liên hệ khẩn cấp | `GET/POST /employees/{id}/emergency-contacts`, `PUT/DELETE .../emergency-contacts/{cId}`, `PUT .../{cId}/primary` |
| Hiển thị trên Social | `GET/PUT /employees/{id}/social-visibility` |
| Danh sách công ty cho form thêm nhân viên | `organizationApi.listTenants` (module organization) |

## 6. Giới hạn đã biết
- Bảng **Lịch sử điều chuyển** trong drawer hiện cột **Đơn vị** là mã UUID của đơn vị và cột **Loại** là mã thô (`PRIMARY`, `TEMPORARY_TRANSFER`), chưa quy ra tên.
- Danh sách chính không có cột đơn vị/vị trí hiện tại; API trả toàn bộ kết quả một lần (không phân trang phía server), bảng chia trang ngay trên trình duyệt.
- Page không có chức năng xóa nhân viên; thôi việc được thể hiện bằng trạng thái **Đã thôi việc**. Page cũng không quản lý vị trí/cấp bậc/định biên (xem page "Vị trí & Cấp bậc").
- **Đường dẫn ảnh đại diện** chỉ là ô nhập URL, giao diện không tải ảnh lên cũng không hiển thị ảnh. **Ngày vào làm** không có trong form sửa nên không đổi được qua page này.
- Panel **Người phụ thuộc** hiện không kiểm tra quyền xem ở phía giao diện (backend dùng `EMPLOYEE_READ` và scope); thiếu quyền sẽ hiện khung lỗi.
- Đổi khóa mã hóa `CREWLINK_EMPLOYEE_NATIONAL_ID_KEY` cần quy trình giải mã/mã hóa lại riêng (theo README backend); wiki không mô tả quy trình này.
- Báo cáo nhân sự (workforce) chưa có trên giao diện này.
- Hành vi chính xác khi lọc theo công ty mà người dùng không có quyền COMPANY chưa được kiểm chứng trên môi trường thật.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-25 | Bỏ ô lọc **Công ty** trong page vì trùng với ô **Công ty đang thao tác** trên sidebar | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
