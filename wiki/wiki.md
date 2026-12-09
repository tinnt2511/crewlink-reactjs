# Hướng dẫn

| | |
|---|---|
| **Đường dẫn** | `/wiki` |
| **Menu** | Hướng dẫn (mục cuối của menu bên trái, mọi tài khoản đã đăng nhập đều thấy) |
| **Quyền cần có** | Chỉ cần đăng nhập, không cần permission |
| **Mã nguồn** | `src/pages/WikiPage.tsx` |
| **Backend** | Không gọi backend; nội dung là các file `wiki/*.md` được đóng gói lúc build |

## 1. Mục đích
Cho mọi người dùng đọc ngay trong ứng dụng mô tả nghiệp vụ, rule và hướng dẫn sử dụng của từng page, thay vì mở file markdown trong repo.

## 2. Nghiệp vụ và quy tắc
- Nội dung lấy từ các file trong thư mục `wiki/` (trừ `_template.md`), đóng gói lúc build; sửa file wiki rồi build lại thì page mới cập nhật.
- Trang được chọn nằm ở tham số truy vấn `page` (ví dụ `?page=payroll`), nên có thể gửi đường dẫn trực tiếp tới một trang wiki.
- Tiêu đề trong danh sách là dòng `# ...` đầu tiên của mỗi file; **Mục lục** là `wiki/README.md`.
- Liên kết dạng `./ten-file.md` trong wiki mở trang wiki tương ứng; các liên kết khác mở ở tab mới.
- Ô tìm kiếm lọc theo cả tiêu đề lẫn toàn bộ nội dung.
- Page không kiểm tra quyền, nên wiki không được chứa thông tin bí mật.

## 3. Hướng dẫn sử dụng
### 3.1. Đọc một trang
1. Mở **Hướng dẫn** ở cuối menu bên trái.
2. Chọn trang ở danh sách bên trái; nội dung hiện ở bên phải.

### 3.2. Tìm trong hướng dẫn
1. Nhập từ khóa vào **Tìm trong hướng dẫn...**; danh sách chỉ còn các trang có từ khóa.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Tìm trong hướng dẫn**, **Đọc hướng dẫn**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Xoay tròn khi mở page | Đang nạp các file wiki | Chờ vài giây |
| "Không tìm thấy trang hướng dẫn" | Tham số `page` không khớp file nào | Chọn lại từ danh sách |
| Hộp lỗi kèm nút **Thử lại** | Nạp file wiki thất bại | Bấm **Thử lại** |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Đọc wiki | Không có (file tĩnh trong bản build) |

## 6. Giới hạn đã biết
- Chưa có mục lục theo nhóm; danh sách xếp theo tên tiếng Việt.
- Tìm kiếm chỉ lọc danh sách, chưa đánh dấu từ khóa trong nội dung.
- Chưa kiểm chứng trên bản build production (Docker/nginx).

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-17 | Tạo page đọc wiki ngay trong app | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Đổi tên hiển thị "Wiki" thành "Hướng dẫn" (menu, tiêu đề trang, ô tìm kiếm); đường dẫn `/wiki` giữ nguyên | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
