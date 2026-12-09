# Điều động Công tác

| | |
|---|---|
| **Đường dẫn** | `/employees/reassign` (có thể kèm tham số truy vấn employeeId để chọn sẵn nhân viên) |
| **Menu** | Nhân sự › Điều động |
| **Quyền cần có** | `EMPLOYEE_ASSIGNMENT_WRITE` (vai trò mặc định: ADMIN, HR, MANAGER). Thiếu quyền thì không vào được route. |
| **Mã nguồn** | `src/pages/EmployeeReassignPage.tsx`, `src/api/assignmentsApi.ts` |
| **Backend** | Module `employee` (package `internal.assignment`) — README mục "Scope và điều động"; `docs/api-reference.md` mục Employee |

## 1. Mục đích
Page dùng để bổ nhiệm, điều chuyển, sửa thông tin quyết định hoặc hủy lệnh điều động. Ai dùng: HR, quản lý được giao quyền điều động. Điều động được lưu như **một dòng thời gian (timeline)**: mọi thay đổi/hủy đều có audit và lệnh hủy vẫn còn trong history. Chọn nhân viên để xem lịch sử ngay tại panel bên phải.

## 2. Nghiệp vụ và quy tắc
- **Hiệu lực theo ngày, khoảng nửa mở**: mỗi lần công tác có hiệu lực trong `[Ngày bắt đầu, Ngày kết thúc)`. Ngày kết thúc của dòng cũ chính là **Ngày bắt đầu hiệu lực** của dòng mới, nên ngày điều động là ngày đầu tiên ở đơn vị mới.
- **Hiệu chỉnh có kiểm toán**: sửa thông tin đơn vị/vị trí/công trình/quản lý/hình thức/lý do ngay trên dòng history. Không sửa `effectiveFrom` để tránh làm xáo trộn khoảng liền kề; audit ghi actor và danh sách trường đổi.
- **Hủy không xóa**: cần xác nhận và nhập lý do. Lệnh chuyển trạng thái `CANCELED`, lưu thời điểm/người/lý do hủy và vẫn hiển thị trong history; lệnh hủy không còn được tính là assignment hiệu lực. Nếu có dòng ACTIVE liền trước, hệ thống khôi phục ngày kết thúc của dòng đó về ngày kết thúc của lệnh bị hủy.
- **Không ghi đè khi tạo**: điều động đóng dòng ACTIVE đang hiệu lực tại ngày chọn rồi tạo dòng mới. Dòng cũ đóng lại vẫn được giữ. Có thể đặt ngày hiệu lực trong tương lai.
- **Điều động có hiệu lực ngay khi bấm xác nhận**: hiện chưa có bước phê duyệt workflow (backend ghi chú "Sprint 0 chưa có Workflow Core"). Vì vậy kiểm tra kỹ trước khi bấm.
- **Kiêm nhiệm bị chặn**: một nhân viên tại một thời điểm chỉ được ở **một** dòng công tác, không chồng lấn (ràng buộc ở cơ sở dữ liệu). Cả hai hình thức **Chính thức** lẫn **Biệt phái / Tạm thời** cùng nằm trên một timeline nên biệt phái cũng thay thế dòng hiện tại chứ không chạy song song. Nếu thao tác tạo ra khoảng chồng lấn, backend trả **409** "Dữ liệu trùng hoặc đang được tham chiếu" và không lưu gì.
- **Biệt phái không tự quay về**: hệ thống không có ngày kết thúc cho biệt phái; muốn đưa nhân viên về đơn vị cũ phải tạo thêm một lệnh điều động mới (loại Chính thức) vào đúng ngày quay về.
- **Cùng một công ty**: đơn vị tiếp nhận và công trình phải thuộc cùng công ty với nhân viên, nếu không lỗi 400 "Đơn vị và địa điểm phải thuộc cùng công ty với nhân viên".
- **Vị trí phải thuộc đơn vị tiếp nhận**: chọn đơn vị rồi mới chọn được vị trí; sai thì lỗi 400 "Vị trí phải thuộc đơn vị điều động đến". Vị trí không tồn tại: 404.
- **Phạm vi quyền**: người điều động cần quyền điều động đối với nhân viên hiện tại **và** đối với nơi đến (COMPANY của công ty đó; hoặc ORG_UNIT chứa đơn vị đến; hoặc WORK_SITE đúng công trình đến). Thiếu: 403 "Ngoài phạm vi dữ liệu được cấp quyền". Nhân viên không tồn tại: 404.
- **Định biên không chặn**: vượt định biên (headcount) của vị trí không bị từ chối và cũng không có cảnh báo trên page này; xem số đang giữ ở page Vị trí & Cấp bậc.
- **Hệ quả sau điều động**: backend phát sự kiện `EmployeeAssignmentChanged`; mô-đun đồ thị (Neo4j) cập nhật các quan hệ làm việc tại, trực thuộc, báo cáo cho. Các module đọc "điều động hiệu lực tại ngày X" (chấm công, phép...) sẽ thấy đơn vị mới từ ngày hiệu lực.
- **Người quản lý trực tiếp** là tùy chọn và không được trùng với chính nhân viên (danh sách đã loại họ ra). Backend không kiểm tra người quản lý có cùng công ty hay không.
- **Loại hình** hiện chỉ có hai giá trị trên giao diện; backend nhận chuỗi tự do không rỗng nên không chặn giá trị khác nếu gọi API trực tiếp.

## 3. Hướng dẫn sử dụng

### 3.1. Điều động một nhân viên
1. Từ menu **Điều động Công tác** hoặc bấm **Điều động** ở dòng nhân viên trong page Hồ sơ Nhân viên (nhân viên được chọn sẵn qua `?employeeId=`).
2. Ở **Phiếu Thông Tin Điều Động**, chọn **Nhân viên cần điều động** (tìm theo tên, mã, số điện thoại). Thẻ tóm tắt hiện tên, mã, email, SĐT để bạn xác nhận đúng người.
3. Chọn **Đơn vị / Phòng ban tiếp nhận** (chỉ liệt kê đơn vị cùng công ty với nhân viên).
4. Chọn **Vị trí / Chức danh** (chỉ liệt kê vị trí của đơn vị vừa chọn; đổi nhân viên hoặc đơn vị sẽ xóa lựa chọn vị trí).
5. Tùy chọn: **Địa điểm / Công trình** (chỉ các công trình `ACTIVE` của công ty đó) và **Người quản lý trực tiếp**.
6. Chọn **Hình thức điều động**: **Chính thức** là bổ nhiệm/chuyển công tác chính thức; **Biệt phái / Tạm thời** là điều động tạm thời phục vụ dự án công trình.
7. Chọn **Ngày bắt đầu hiệu lực** (mặc định hôm nay) và nhập **Lý do / Quyết định điều động** (tối đa 500 ký tự, nên ghi số quyết định).
8. Bấm **Xác nhận & Ban hành Quyết định Điều động**. Thành công: thông báo "Điều động nhân sự thành công!" và khung **Biên Nhận & Trạng Thái Điều Động** hiện Nhân viên, Đơn vị tiếp nhận, Vị trí, Công trình, Quản lý trực tiếp, Loại hình, Ngày hiệu lực, Lý do.

### 3.2. Sửa hoặc hủy lệnh trong lịch sử
1. Chọn nhân viên, tùy chọn khoảng **Từ ngày – Đến ngày** để lọc, rồi tìm dòng cần xử lý ở panel **Lịch sử điều động**. Bỏ trống khoảng ngày để xem toàn bộ lịch sử.
2. Bấm **Sửa** để cập nhật thông tin quyết định; ngày hiệu lực hiển thị nhưng không chỉnh sửa được.
3. Bấm **Hủy**, nhập lý do hủy và xác nhận. Lệnh được đánh dấu **Đã hủy**, không bị xóa; lịch sử tự tải lại.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Điều động công tác**, **Phiếu thông tin điều động**, **Lịch sử điều động**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Khung cảnh báo "Cảnh báo quyền hạn" | Tài khoản không có `EMPLOYEE_ASSIGNMENT_WRITE` (route đã chặn nên hiếm gặp; đây là cảnh báo dự phòng trong page); máy chủ có thể từ chối | Xin cấp quyền |
| "Vui lòng chọn nhân viên / đơn vị tổ chức / Chọn vị trí thuộc đơn vị đến / chọn hình thức / chọn ngày hiệu lực" | Thiếu trường bắt buộc | Điền đủ |
| "Vị trí phải thuộc đơn vị điều động đến" (400) | Vị trí không thuộc đơn vị đã chọn | Chọn lại vị trí sau khi chọn đơn vị |
| "Đơn vị và địa điểm phải thuộc cùng công ty với nhân viên" (400) | Đơn vị/công trình khác công ty | Chọn lại đúng công ty |
| "Dữ liệu trùng hoặc đang được tham chiếu" (409) | Thời gian hiệu lực chồng lấn với dòng công tác khác của nhân viên | Kiểm tra lịch sử điều chuyển, chọn ngày hiệu lực hợp lý |
| "Ngoài phạm vi dữ liệu được cấp quyền" (403) | Không được điều động nhân viên này hoặc tới nơi đó | Nhờ ADMIN cấp scope |
| Không thể sửa lệnh điều động đã hủy / lệnh đã được hủy (409) | Lệnh đã ở trạng thái CANCELED | Chọn một dòng ACTIVE khác |
| "Điều động thất bại" | Lỗi không có chi tiết từ máy chủ | Thử lại, báo dev kèm mã trace |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Xác nhận & Ban hành Quyết định Điều động | `POST /employees/{employeeId}/assignments` (body: orgUnitId, positionId, workSiteId, managerId, assignmentType, effectiveFrom, reason) |
| Sửa thông tin lệnh | `PUT /employees/{employeeId}/assignments/{assignmentId}` (body không có effectiveFrom) |
| Hủy lệnh (reason bắt buộc) | `POST /employees/{employeeId}/assignments/{assignmentId}/cancel` |
| Nạp danh sách nhân viên / đơn vị / công trình / vị trí cho các ô chọn | `GET /employees`, `GET /organizations/units`, `GET /organizations/worksites`, `GET /employees/positions` |
| Xem/lọc lịch sử | `GET /employees/{employeeId}/assignments?from=&to=` (hai ngày tùy chọn, định dạng `YYYY-MM-DD`) |

## 6. Giới hạn đã biết
- Không cho sửa ngày hiệu lực; nếu cần đổi mốc ngày, tạo quyết định mới phù hợp và/hoặc hủy quyết định cũ với lý do.
- Không có bước phê duyệt; điều động có hiệu lực ngay ở backend.
- Chưa xác minh: hành vi khi chọn **Ngày bắt đầu hiệu lực** sớm hơn hoặc bằng ngày bắt đầu của dòng hiện tại (dòng cũ bị đóng với ngày kết thúc không lớn hơn ngày bắt đầu; kết quả phụ thuộc ràng buộc DB và có thể là lỗi 409/400). Cũng chưa xác minh trường hợp nhân viên đã có sẵn một dòng tương lai đã đóng.
- Giao diện lấy toàn bộ nhân viên, đơn vị, công trình, vị trí về trình duyệt rồi lọc cục bộ; chưa có tìm kiếm phía server cho dữ liệu lớn. Các ô chọn nhân viên không lọc theo công ty đang thao tác.
- Biên nhận hiển thị câu cố định "Thông tin điều động đã được cập nhật cho cơ cấu tổ chức và phân quyền"; câu này không phản ánh trạng thái xử lý thực tế của sự kiện ở backend (không có theo dõi kết quả projector).
- Ô **Người quản lý trực tiếp** cho chọn mọi nhân viên (kể cả khác công ty hoặc đã thôi việc).
- Cảnh báo vượt định biên không có trên page này.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-24 | Thêm history tại panel, lọc ngày, hiệu chỉnh có audit và hủy mềm có lý do | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
