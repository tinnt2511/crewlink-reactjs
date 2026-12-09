# Chính sách

| | |
|---|---|
| **Đường dẫn** | `/policy` |
| **Menu** | Nhân sự › Chính sách |
| **Quyền cần có** | `POLICY_READ` (xem); `GRAPH_POLICY_QUERY` (tra cứu theo người) |
| **Mã nguồn** | `src/pages/PolicyPage.tsx`, `src/api/rosterApi.ts` |
| **Backend** | Module `policy` và `graph` — mục Policy trong README module |

## 1. Mục đích
Xem chính sách lương, làm thêm, phụ cấp, quỹ phép đang gán cho công ty, đơn vị, vị trí hoặc cá nhân, và tra chính sách nào đang áp dụng cho một người tại một ngày.

## 2. Nghiệp vụ và quy tắc
- Thứ tự ưu tiên: cá nhân, rồi vị trí, rồi đơn vị gần nhất đi lên cây tổ chức, rồi công ty.
- Hai lượt gán cùng loại không được chồng lấn trên cùng đối tượng.
- Tạo trùng tên trong cùng loại, hoặc gán chồng lấn khoảng ngày trên cùng đối tượng, bị từ chối (409); trang hiện thông báo tiếng Việt giải thích cách xử lý.
- Kết thúc lượt gán chỉ rút ngắn được hiệu lực, không kéo dài.
- Chính sách hiện **chưa** được bảng lương và quỹ phép sử dụng.

## 3. Hướng dẫn sử dụng
### 3.1. Tạo chính sách và gán (cần `POLICY_CONFIGURE`)
0. Dùng ô lọc **Tất cả loại** phía trên bảng để xem theo loại; bấm mũi tên đầu dòng để xem nội dung (giá trị) của chính sách.
1. Bấm **+ Tạo chính sách**, chọn **Loại**, nhập **Tên** và **Giá trị (JSON)** → **Tạo**.
2. Ở dòng chính sách, bấm **Gán**, chọn đối tượng (công ty, đơn vị, vị trí hoặc cá nhân) và khoảng ngày hiệu lực.
3. Bấm **Kết thúc** cạnh một lượt gán để rút ngắn hiệu lực (không kéo dài được).

### 3.2. Xem phủ chính sách (cần `GRAPH_POLICY_QUERY`)
Khối **Phủ chính sách** cho một loại và một ngày: số nhân viên đang làm việc chịu chính sách ở từng cấp (cá nhân, vị trí, đơn vị, công ty) và danh sách người **chưa có chính sách nào** (tối đa 200 người đầu).

### 3.3. Tra chính sách của một người
1. Chọn nhân viên, loại chính sách và ngày.
2. Bấm **Tra cứu**: chính sách thắng hiện **Đang áp dụng**, các chính sách còn lại bị thay bởi chính sách cụ thể hơn. Mỗi dòng ghi rõ nguồn gốc: cấp nào, đối tượng nào (tên đơn vị, vị trí, nhân viên) và khoảng hiệu lực.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Tạo chính sách**, **Chính sách và lượt gán**, **Tra chính sách của một người**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Không có chính sách áp dụng | Chưa gán chính sách loại này cho người đó | Nhờ HR gán |
| "Đối tượng này đã có chính sách cùng loại..." | Khoảng ngày gán bị chồng lấn | Đổi khoảng ngày hoặc kết thúc lượt gán cũ |
| "Đã có chính sách cùng loại với tên này" | Tên trùng trong cùng loại | Đặt tên khác |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách | `GET /api/policy/tenants/{t}/policies` |
| Tạo / Gán / Kết thúc | `POST .../policies`, `POST .../policies/{id}/assignments`, `PUT .../assignments/{aid}/end` |
| Tra cứu | `GET /api/graph/tenants/{t}/policies/resolve` |

## 6. Giới hạn đã biết
- Giá trị JSON của từng loại chính sách do công ty tự quy ước (backend chưa quy định cấu trúc) và chưa hiển thị trong bảng.
- Backend chưa có API sửa nội dung `value` (issue #89 đề cập) nên giao diện chưa sửa được; cần thêm endpoint rồi mới làm.
- Chưa sửa hoặc xóa chính sách, chỉ tạo mới, gán và kết thúc lượt gán.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-23 | Tạo trang | |
| 2026-10-25 | Lọc theo loại, xem nội dung, thông báo 409 dễ hiểu, nguồn gốc chi tiết khi tra cứu, dùng token màu (crewlink#89) | |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
