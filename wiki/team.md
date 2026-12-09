# Đội của tôi

| | |
|---|---|
| **Đường dẫn** | `/team` |
| **Menu** | Đội nhóm › Đội của tôi |
| **Quyền cần có** | `GRAPH_SCOPE_SELF` (xem đội của mình) hoặc `GRAPH_SCOPE_QUERY` (xem đội của quản lý bất kỳ, dành cho HR/quản trị) |
| **Mã nguồn** | `src/pages/TeamPage.tsx`, `src/api/graphApi.ts` |
| **Backend** | Module `graph` — `GET /api/graph/tenants/{t}/scope/me` và `/scope` |

## 1. Mục đích
Cho trưởng đơn vị thấy những nhân viên thuộc phạm vi quản lý của mình theo cây tổ chức và bất thường chấm công của họ, thay vì phải lọc từng trang.

## 2. Nghiệp vụ và quy tắc
- Phạm vi tính theo ngày: người quản lý trực tiếp và cả các đơn vị con, theo phân công hiệu lực trong khoảng ngày đã chọn.
- Tài khoản phải gắn với hồ sơ nhân viên mới có đội của chính mình.
- Cột **Bất thường** chỉ hiện với người có quyền xem bất thường chấm công của công ty (`ATTENDANCE_CONFIGURE` hoặc `ATTENDANCE_CLOSE`).

- **Đội không phải thực thể tạo riêng.** Không có nút "Tạo đội": đội của một người là các nhân viên đang được điều động vào đơn vị người đó làm trưởng, cùng mọi đơn vị con cháu của đơn vị ấy. Muốn thêm/bớt người trong đội thì sửa cơ cấu tổ chức hoặc điều động, không sửa ở trang này.
- **Khác với Nhóm** (`/groups`): Nhóm là tập người do người dùng tự lập, có chủ nhóm và quy trình xin vào; Đội do cây tổ chức quyết định. Một nhân viên chỉ thuộc đội của (các) trưởng đơn vị phía trên mình, nhưng có thể vào nhiều nhóm.

## 3. Hướng dẫn sử dụng
### 3.0. Thiết lập để có một đội (HR/quản trị)
1. **Tạo đơn vị** (phòng ban/tổ) ở **Cơ cấu Tổ chức**: bấm **Thêm Đơn vị**, chọn **Đơn vị cấp trên** nếu có (xem bài `org-structure`, mục 3.2).
2. **Đặt trưởng đơn vị**: chọn **Trưởng đơn vị** khi thêm đơn vị, hoặc với đơn vị đã có thì bấm **Tái cơ cấu** và đổi **Trưởng đơn vị mới** từ một ngày hiệu lực (mục 3.3 cùng bài). Người này là chủ của "Đội của tôi".
3. **Điều động nhân viên vào đơn vị** ở **Điều động Công tác** (bài `employee-reassign`). Nhân viên vào đơn vị con cũng thuộc đội của trưởng đơn vị cha.
4. Bảo đảm tài khoản của trưởng đơn vị đã **gắn hồ sơ nhân viên** và có quyền `GRAPH_SCOPE_SELF`.
5. Trưởng đơn vị mở **Đội của tôi** và chọn khoảng ngày chứa ngày hiệu lực ở các bước trên.

Muốn đội thay đổi: đổi trưởng đơn vị (bước 2) hoặc điều động người ra/vào (bước 3). Đội cập nhật theo đồ thị, có thể trễ vài giây do bộ nhớ đệm.

### 3.1. Xem đội
1. Chọn công ty và **Khoảng ngày**.
2. Danh sách hiện nhân viên trong phạm vi; bấm **Nhắn tin** để mở hội thoại với người đó.
3. HR có thêm ô **Xem đội của quản lý** để xem phạm vi của người khác.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Đội của tôi**, **Danh sách đội**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Chưa có nhân viên nào trong phạm vi | Bạn không phải trưởng đơn vị trong khoảng ngày này, hoặc đơn vị chưa có ai được điều động vào | Đổi khoảng ngày hoặc nhờ HR làm các bước ở 3.0 |
| Tài khoản chưa liên kết nhân viên | Không xác định được bạn là ai trong cây tổ chức | Nhờ HR gắn hồ sơ nhân viên |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Đội của mình | `GET /api/graph/tenants/{t}/scope/me?from&to` |
| Đội của quản lý khác | `GET /api/graph/tenants/{t}/scope?managerEmployeeId&from&to` |
| Bất thường | `GET /api/attendance/tenants/{t}/anomalies` |

## 6. Giới hạn đã biết
- Chỉ hiện danh sách và bất thường; chưa gắn vào trang Chấm công và Phép để lọc theo đội.
- Đồ thị Neo4j tạm ngưng thì không có dữ liệu.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-24 | Tạo trang | |
| 2026-10-25 | Thêm cách thiết lập đội (3.0) và phân biệt Đội với Nhóm | |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
