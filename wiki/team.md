# Đội của tôi

| | |
|---|---|
| **Đường dẫn** | `/team` |
| **Menu** | Nhân sự & điều động › Đội của tôi |
| **Quyền cần có** | `GRAPH_SCOPE_SELF` (xem đội của mình) hoặc `GRAPH_SCOPE_QUERY` (xem đội của quản lý bất kỳ, dành cho HR/quản trị) |
| **Mã nguồn** | `src/pages/TeamPage.tsx`, `src/api/graphApi.ts` |
| **Backend** | Module `graph` — `GET /api/graph/tenants/{t}/scope/me` và `/scope` |

## 1. Mục đích
Cho trưởng đơn vị thấy những nhân viên thuộc phạm vi quản lý của mình theo cây tổ chức và bất thường chấm công của họ, thay vì phải lọc từng trang.

## 2. Nghiệp vụ và quy tắc
- Phạm vi tính theo ngày: người quản lý trực tiếp và cả các đơn vị con, theo phân công hiệu lực trong khoảng ngày đã chọn.
- Tài khoản phải gắn với hồ sơ nhân viên mới có đội của chính mình.
- Cột **Bất thường** chỉ hiện với người có quyền xem bất thường chấm công của công ty (`ATTENDANCE_CONFIGURE` hoặc `ATTENDANCE_CLOSE`).

## 3. Hướng dẫn sử dụng
### 3.1. Xem đội
1. Chọn công ty và **Khoảng ngày**.
2. Danh sách hiện nhân viên trong phạm vi; bấm **Nhắn tin** để mở hội thoại với người đó.
3. HR có thêm ô **Xem đội của quản lý** để xem phạm vi của người khác.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Chưa có nhân viên nào trong phạm vi | Bạn không phải trưởng đơn vị trong khoảng ngày này | Đổi khoảng ngày hoặc nhờ HR kiểm tra cơ cấu |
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
