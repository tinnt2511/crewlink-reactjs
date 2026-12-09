# Quản trị blog

| | |
|---|---|
| **Đường dẫn** | `/blogs/review`, `/blogs/mine`, `/blogs/categories` |
| **Menu** | Quản trị blog › Hàng chờ duyệt / Blog của tôi / Chuyên mục |
| **Quyền cần có** | Hàng chờ duyệt: `BLOG_REVIEW` (ADMIN, HR); Blog của tôi: `BLOG_CREATE`; Chuyên mục: `BLOG_MANAGE` (ADMIN). Nhóm menu chỉ hiện các mục người dùng có quyền |
| **Mã nguồn** | `src/pages/BlogsPage.tsx` (`BlogReviewPage`, `MyBlogsPage`, `BlogCategoriesPage`), `src/pages/BlogDetail.tsx`, `src/pages/BlogEditor.tsx`, `src/api/postApi.ts` |
| **Backend** | Module `post` — `src/main/java/vn/crewlink/post/README.md` (ADR-001 → ADR-010) |

## 1. Mục đích
Các trang làm việc với blog ngoài việc đọc bài: tác giả theo dõi bài của mình qua từng trạng thái, người duyệt xử lý bài chờ duyệt, quản trị viên quản lý chuyên mục. Trang đọc bài đã xuất bản là [blogs.md](./blogs.md); vòng đời bài và quy tắc sửa/duyệt mô tả ở mục 2 của trang đó.

## 2. Nghiệp vụ và quy tắc
- **Blog của tôi**: liệt kê mọi bài của mình (Bản nháp, Chờ duyệt, Bị từ chối, Đã xuất bản, Đã lưu trữ), lọc theo trạng thái. Có nút **Viết blog** ở thanh trên cùng.
- **Hàng chờ duyệt**: bài **Chờ duyệt** mà người dùng được xem, gửi trước xếp trước. Cột **Phạm vi** cho biết bài sẽ là **Nội bộ công ty** hay **Công khai** khi xuất bản — duyệt bài Công khai là cho người ngoài đọc. Không tự duyệt bài của mình (nút hiện **Bài của bạn**); từ chối bắt buộc lý do.
- **Chuyên mục**: tên không trùng trong công ty; tắt thay vì xóa — blog cũ giữ chuyên mục, blog mới không chọn được. **Thứ tự hiển thị** quyết định thứ tự trên thanh chuyên mục của trang Blog: 10 chuyên mục đang dùng đầu tiên hiện thẳng, phần còn lại nằm trong nút **Chuyên mục khác**.
- Mở một bài ở các trang này dùng chung ngăn đọc bài với trang Blog, với các thao tác theo trạng thái (sửa, gửi/rút duyệt, xuất bản ngay, duyệt, từ chối, lưu trữ, xóa).

## 3. Hướng dẫn sử dụng
### 3.1. Theo dõi bài của mình
1. Mở **Quản trị blog › Blog của tôi**.
2. Chọn trạng thái ở thanh lọc (mặc định **Tất cả**).
3. Bấm một dòng để mở bài; tùy trạng thái có **Sửa bài**, **Gửi duyệt**, **Rút lại**, **Xuất bản ngay**, **Lưu trữ**, **Xóa**.

### 3.2. Duyệt bài
1. Mở **Quản trị blog › Hàng chờ duyệt**.
2. Bấm **Đọc & duyệt** ở bài cần xử lý.
3. Bấm **Duyệt & xuất bản** (nhận xét tùy chọn) hoặc **Từ chối** (bắt buộc lý do).

### 3.3. Quản lý chuyên mục
1. Mở **Quản trị blog › Chuyên mục**.
2. Bấm **Thêm chuyên mục** hoặc **Sửa** ở một dòng; nhập **Tên chuyên mục**, **Thứ tự hiển thị** (số nhỏ hiện trước).
3. Bỏ chọn **Đang dùng** để tắt chuyên mục; bấm **Lưu**.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, `/blogs/review`: **Hàng chờ duyệt**, **Danh sách bài chờ**; `/blogs/mine`: **Blog của tôi**, **Bài của bạn**; `/blogs/categories`: **Thêm chuyên mục**, **Danh sách chuyên mục**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Không thấy nhóm **Quản trị blog** | Tài khoản không có `BLOG_REVIEW`, `BLOG_CREATE` hay `BLOG_MANAGE` | Nhờ quản trị viên cấp quyền |
| Lỗi 403 khi duyệt | Đang duyệt bài của chính mình | Nhờ người duyệt khác |
| Báo lỗi trùng tên khi lưu chuyên mục | Tên chuyên mục đã có trong công ty | Đặt tên khác hoặc sửa chuyên mục cũ |
| "Không có bài nào chờ duyệt" | Hàng chờ trống | — |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Blog của tôi | `GET /api/blogs/tenants/{t}/blogs/mine?status&before&limit` |
| Hàng chờ duyệt | `GET /api/blogs/tenants/{t}/blogs/review-queue?after&limit` |
| Duyệt, từ chối | `POST /blogs/{id}/approve`, `POST /blogs/{id}/reject` |
| Chuyên mục | `GET/POST /api/blogs/tenants/{t}/categories`, `PUT /categories/{id}` |

## 6. Giới hạn đã biết
- Chưa có số đếm bài chờ duyệt trên menu.
- Chưa kéo thả để đổi thứ tự chuyên mục; sửa **Thứ tự hiển thị** từng chuyên mục.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-25 | Tạo trang: tách Hàng chờ duyệt, Blog của tôi, Chuyên mục khỏi trang Blog thành nhóm menu **Quản trị blog** | |
| 2026-10-26 | Cột **Phạm vi** của hàng chờ duyệt hiện Nội bộ công ty / Công khai | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
