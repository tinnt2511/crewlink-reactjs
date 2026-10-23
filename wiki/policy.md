# Chính sách

| | |
|---|---|
| **Đường dẫn** | `/policy` |
| **Menu** | Nhân sự & điều động › Chính sách |
| **Quyền cần có** | `POLICY_READ` (xem); `GRAPH_POLICY_QUERY` (tra cứu theo người) |
| **Mã nguồn** | `src/pages/PolicyPage.tsx`, `src/api/rosterApi.ts` |
| **Backend** | Module `policy` và `graph` — mục Policy trong README module |

## 1. Mục đích
Xem chính sách lương, làm thêm, phụ cấp, quỹ phép đang gán cho công ty, đơn vị, vị trí hoặc cá nhân, và tra chính sách nào đang áp dụng cho một người tại một ngày.

## 2. Nghiệp vụ và quy tắc
- Thứ tự ưu tiên: cá nhân, rồi vị trí, rồi đơn vị gần nhất đi lên cây tổ chức, rồi công ty.
- Hai lượt gán cùng loại không được chồng lấn trên cùng đối tượng.
- Chính sách hiện **chưa** được bảng lương và quỹ phép sử dụng.

## 3. Hướng dẫn sử dụng
### 3.1. Tạo chính sách và gán (cần `POLICY_CONFIGURE`)
1. Bấm **+ Tạo chính sách**, chọn **Loại**, nhập **Tên** và **Giá trị (JSON)** → **Tạo**.
2. Ở dòng chính sách, bấm **Gán**, chọn đối tượng (công ty, đơn vị, vị trí hoặc cá nhân) và khoảng ngày hiệu lực.
3. Bấm **Kết thúc** cạnh một lượt gán để rút ngắn hiệu lực (không kéo dài được).

### 3.2. Xem phủ chính sách (cần `GRAPH_POLICY_QUERY`)
Khối **Phủ chính sách** cho một loại và một ngày: số nhân viên đang làm việc chịu chính sách ở từng cấp (cá nhân, vị trí, đơn vị, công ty) và danh sách người **chưa có chính sách nào** (tối đa 200 người đầu).

### 3.3. Tra chính sách của một người
1. Chọn nhân viên, loại chính sách và ngày.
2. Bấm **Tra cứu**: chính sách thắng hiện **Đang áp dụng**, các chính sách còn lại bị thay bởi chính sách cụ thể hơn.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Không có chính sách áp dụng | Chưa gán chính sách loại này cho người đó | Nhờ HR gán |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách | `GET /api/policy/tenants/{t}/policies` |
| Tra cứu | `GET /api/graph/tenants/{t}/policies/resolve` |

## 6. Giới hạn đã biết
- Giá trị JSON của từng loại chính sách do công ty tự quy ước (backend chưa quy định cấu trúc) và chưa hiển thị trong bảng.
- Chưa sửa hoặc xóa chính sách, chỉ tạo mới, gán và kết thúc lượt gán.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-23 | Tạo trang | |
