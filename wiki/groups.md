# Nhóm

| | |
|---|---|
| **Đường dẫn** | `/groups` |
| **Menu** | Đội nhóm › Nhóm |
| **Quyền cần có** | `GROUP_READ` (xem nhóm, mọi vai trò); `GROUP_CREATE` (tạo nhóm: ADMIN, HR, MANAGER); `GROUP_JOIN` (tham gia, rời nhóm, quản lý nhóm mình phụ trách) |
| **Mã nguồn** | `src/pages/GroupsPage.tsx`, `src/pages/GroupSuggestions.tsx`, `src/pages/GroupCalendarCard.tsx`, `src/api/groupApi.ts`, `src/api/socialApi.ts` |
| **Backend** | Module `groups` — `src/main/java/vn/crewlink/groups/README.md`; gợi ý nhóm ở module `graph` (mục 2h) |

## 1. Mục đích
Tổ chức nhân viên thành nhóm theo phòng ban, dự án hoặc sở thích. Nhân viên tìm và tham gia nhóm; chủ nhóm và quản trị nhóm duyệt người mới, phân vai trò và quản lý thành viên. Nhóm là nơi gắn lịch họp và lịch hoạt động (module Sự kiện).

## 2. Nghiệp vụ và quy tắc
- Mỗi nhóm có **loại** (Phòng ban, Dự án, Sở thích) và **chế độ**: **Công khai** (bấm là vào) hoặc **Riêng tư** (gửi yêu cầu, chờ duyệt). Loại nhóm không đổi được sau khi tạo.
- Vai trò trong nhóm: **Chủ nhóm**, **Quản trị nhóm**, **Thành viên**. Người tạo nhóm tự động là chủ nhóm. Vai trò trong nhóm khác với quyền hệ thống ở trang Tài khoản & phân quyền.
- Nhóm **luôn còn ít nhất một chủ nhóm**: chủ nhóm cuối cùng không rời nhóm được và không bị hạ vai trò; hệ thống báo "Nhóm phải còn ít nhất một chủ nhóm". Muốn rời, hãy nâng một thành viên khác lên chủ nhóm trước.
- **Chủ nhóm** và **Quản trị nhóm**: sửa thông tin nhóm, duyệt/từ chối yêu cầu tham gia, xóa thành viên. Quản trị nhóm không xóa được chủ nhóm.
- Chỉ **chủ nhóm** được đổi vai trò thành viên và xóa nhóm.
- Nhóm riêng tư chỉ cho **thành viên** xem danh sách thành viên.
- Mỗi người chỉ có một yêu cầu đang chờ duyệt cho mỗi nhóm. Sau khi gửi, nút đổi thành **Đang chờ chủ nhóm duyệt** và không bấm được nữa.
- **Chủ nhóm** và **Quản trị nhóm** có thể **thêm thẳng** nhân viên đang làm việc cùng công ty vào nhóm (vai trò Thành viên). Nếu người đó đang chờ duyệt thì yêu cầu được duyệt luôn.
- Xóa nhóm là xóa mềm: nhóm biến mất khỏi danh sách, lịch sử vai trò vẫn được giữ.
- **Khác với Đội của tôi** (`/team`): Nhóm do người dùng tự lập và quản lý thành viên; Đội không tạo thủ công mà tính từ cây tổ chức (trưởng đơn vị + nhân viên được điều động vào). Xem bài `team`, mục 3.0.
- **Cây nhóm**: một nhóm có thể thuộc một nhóm cha (ví dụ Khối Kỹ thuật › Phòng Phần mềm › Dự án A), tối đa **5 cấp**. Muốn gắn nhóm vào nhóm cha, bạn phải là chủ nhóm hoặc quản trị nhóm của **cả hai** nhóm. Không chuyển được nhóm vào chính nó hay nhóm con của nó. Nhóm còn nhóm con thì chưa xóa được.
- **Thông báo**: chủ nhóm/quản trị nhóm được báo khi có yêu cầu tham gia nhóm riêng tư; người gửi được báo khi được duyệt hoặc bị từ chối; người được thêm thẳng được báo "… đã thêm bạn vào nhóm …". Bấm thông báo sẽ mở đúng nhóm.
- **Lịch của nhóm**: thành viên nhóm thấy các buổi sự kiện của nhóm trong 30 ngày tới ngay trên trang Nhóm.
- **Gợi ý nhóm**: hệ thống gợi ý các nhóm **công khai** bạn chưa tham gia mà có người quen của bạn (cùng đơn vị, cùng nhóm khác, hay cùng tham dự sự kiện). Nhóm riêng tư không bao giờ được gợi ý. Khi chưa có ai quen, hệ thống gợi ý nhóm công khai đông thành viên.

## 3. Hướng dẫn sử dụng
### 3.1. Tạo nhóm (cần `GROUP_CREATE`)
1. Bấm **+ Tạo nhóm** ở thanh trên cùng.
2. Nhập **Tên nhóm**, **Mô tả**, chọn **Loại nhóm**, **Ai được vào nhóm** và (tùy chọn) **Thuộc nhóm**.
3. Bấm **Tạo nhóm**. Bạn trở thành chủ nhóm.

### 3.2. Tham gia nhóm
1. Chọn nhóm ở **Danh sách nhóm** (gõ tên vào ô **Tìm theo tên nhóm** để lọc).
2. Bấm **Tham gia nhóm** (nhóm công khai) hoặc **Gửi yêu cầu tham gia** (nhóm riêng tư).

### 3.2b. Nhóm được gợi ý
Khi chưa chọn nhóm nào, khung **Gợi ý nhóm cho bạn** ở bên phải liệt kê tối đa 5 nhóm kèm lý do (ví dụ "Trần Bình và 2 người quen khác đang ở nhóm này (cùng nhóm)"). Bấm **Xem** để mở nhóm hoặc **Tham gia** để vào ngay.

### 3.2c. Xem cây nhóm và chuyển nhóm
1. Chọn **Cây nhóm** ở đầu **Danh sách nhóm** để xem các nhóm theo cấp cha–con (số trong ngoặc là số thành viên).
2. Khi mở một nhóm, dòng đường dẫn phía trên mô tả cho biết nhóm thuộc nhóm nào; **Nhóm con** liệt kê các nhóm trực thuộc (bấm để mở).
3. Chủ nhóm/quản trị nhóm bấm **Chuyển nhóm**, chọn nhóm cha mới hoặc **Không thuộc nhóm nào (đưa lên gốc)** rồi bấm **Chuyển**. Nhóm con đi theo.

### 3.2d. Xem lịch của nhóm
Mở một nhóm bạn đang tham gia: khung **Lịch của nhóm (30 ngày tới)** liệt kê các buổi kèm trả lời của bạn. Bấm tên buổi để mở trang **Lịch sự kiện** ở đúng ngày đó.

### 3.3. Duyệt yêu cầu tham gia (chủ nhóm, quản trị nhóm)
Mở nhóm, ở khung **Yêu cầu tham gia** bấm **Duyệt** hoặc **Từ chối**.

### 3.4. Thêm thành viên (chủ nhóm, quản trị nhóm)
1. Mở nhóm, ở khung **Thành viên** bấm **+ Thêm thành viên**.
2. Gõ mã hoặc tên nhân viên, chọn người cần thêm, bấm **Thêm vào nhóm**.

### 3.5. Đổi vai trò, xóa thành viên
- Chủ nhóm chọn vai trò mới ở cột **Vai trò** của khung **Thành viên**.
- Chủ nhóm/quản trị nhóm bấm **Xóa khỏi nhóm** ở dòng thành viên.

### 3.6. Rời nhóm, sửa và xóa nhóm
Dùng các nút **Rời nhóm**, **Sửa nhóm**, **Xóa nhóm** dưới tên nhóm (nút hiện theo vai trò của bạn).

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Tạo nhóm**, **Danh sách nhóm**, **Quản lý nhóm**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Nhóm phải còn ít nhất một chủ nhóm" | Bạn là chủ nhóm duy nhất | Nâng người khác lên chủ nhóm rồi thao tác lại |
| Nút **Đang chờ chủ nhóm duyệt** bị mờ | Đã gửi yêu cầu, chưa được duyệt | Chờ chủ nhóm duyệt hoặc nhờ họ thêm trực tiếp |
| "Nhân viên đã là thành viên của nhóm" | Thêm người đã có trong nhóm | Không cần thêm lại |
| Khung Thành viên báo "Nhóm riêng tư" | Bạn chưa là thành viên | Gửi yêu cầu tham gia |
| "Cây nhóm tối đa 5 cấp" | Gắn thêm sẽ vượt 5 cấp | Chọn nhóm cha ở cấp cao hơn hoặc rút bớt cấp |
| "Không thể chuyển nhóm vào chính nó hoặc nhóm con của nó" | Chọn nhóm cha nằm bên dưới nhóm đang chuyển | Chọn nhóm khác |
| "Nhóm còn N nhóm con: hãy chuyển hoặc xoá nhóm con trước" | Xóa nhóm đang có nhóm con | Chuyển các nhóm con đi hoặc xóa chúng trước |
| "Cần vai trò [OWNER, ADMIN] trong nhóm" khi tạo/chuyển | Bạn không quản lý nhóm cha đã chọn | Nhờ chủ nhóm cha thực hiện |
| "Tài khoản chưa liên kết nhân viên trong tenant" | Tài khoản chưa gắn hồ sơ nhân viên của công ty đang chọn | Nhờ HR liên kết tài khoản với hồ sơ nhân viên |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách nhóm / tìm kiếm | `GET /api/groups/tenants/{tenantId}/groups?q=` |
| Nhóm của tôi | `GET /api/groups/tenants/{tenantId}/groups/mine` |
| Tạo nhóm | `POST /api/groups/tenants/{tenantId}/groups` |
| Sửa / xóa nhóm | `PUT` / `DELETE /api/groups/tenants/{tenantId}/groups/{groupId}` |
| Tham gia / gửi yêu cầu | `POST /api/groups/tenants/{tenantId}/groups/{groupId}/join` |
| Yêu cầu đang chờ / duyệt | `GET .../{groupId}/requests`, `PUT .../{groupId}/requests/{requestId}` |
| Vai trò của tôi và yêu cầu đang chờ | `GET .../{groupId}/membership` |
| Cây nhóm | `GET /api/groups/tenants/{tenantId}/groups/tree` |
| Chuyển nhóm | `PUT .../{groupId}/parent` |
| Gợi ý nhóm | `GET /api/graph/tenants/{tenantId}/me/group-suggestions?limit=5` |
| Lịch của nhóm | `GET /api/events/tenants/{tenantId}/groups/{groupId}/calendar?from=&to=` |
| Thành viên / thêm / đổi vai trò / xóa | `GET` / `POST .../{groupId}/members`, `PUT .../members/{employeeId}/role`, `DELETE .../members/{employeeId}` |

## 6. Giới hạn đã biết
- Người gửi yêu cầu chỉ hiện "mã · họ tên" khi tài khoản duyệt có quyền xem danh sách nhân viên; nếu không thì hiện "Nhân viên".
- Ô chọn nhân viên ở **+ Thêm thành viên** chỉ có danh sách khi tài khoản có quyền xem hồ sơ nhân viên (`EMPLOYEE_READ`).
- Chưa có thông báo khi bị xóa khỏi nhóm hoặc khi vai trò thay đổi.
- Gợi ý nhóm cập nhật sau vài giây khi có người vào/rời nhóm (đồng bộ đồ thị chạy nền). Neo4j không chạy thì chỉ còn gợi ý nhóm đông thành viên.
- Ô chọn nhóm cha chỉ liệt kê nhóm bạn đang quản lý; danh sách này tải sau danh sách nhóm vài giây.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-25 | Tạo trang Nhóm: danh sách, tham gia, duyệt yêu cầu, vai trò, sửa/xóa nhóm | — |
| 2026-10-25 | Khóa nút tham gia khi đang chờ duyệt; chủ nhóm/quản trị nhóm thêm thành viên trực tiếp | — |
| 2026-10-25 | Ghi chú phân biệt Nhóm với Đội | — |
| 2026-10-25 | Thông báo yêu cầu/duyệt/thêm vào nhóm; lịch của nhóm trên trang Nhóm; mở nhóm qua `?group=` | — |
| 2026-10-25 | Cây nhóm cha–con, chuyển nhóm; gợi ý nhóm theo người quen (Neo4j) | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
