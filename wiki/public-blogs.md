# Trang blog chia sẻ (/blog)

| | |
|---|---|
| **Đường dẫn** | `/blog`, `/blog/:slug` |
| **Menu** | Không có trong menu — mở bằng link chia sẻ (nút **Sao chép link** trong ngăn đọc blog) |
| **Quyền cần có** | Không cần đăng nhập để đọc bài Công khai; bài Nội bộ cần đăng nhập và thuộc công ty (`BLOG_READ`); bình luận, cảm xúc cần `CONTENT_INTERACT` |
| **Mã nguồn** | `src/pages/PublicBlogPages.tsx`, `publicBlogApi`/`blogApi.bySlug` trong `src/api/postApi.ts`, `BLOG_TENANT_ID` trong `src/config/features.ts`, `BlogCover`/`BlogHtml` (`publicView`) trong `src/components/content/ContentMedia.tsx` |
| **Backend** | Module `post` — `PublicBlogController`, `BlogController` (`/blogs/by-slug/{slug}`), mục "Blog công khai" trong `docs/api-reference.md` |

## 1. Mục đích
Trang đích của link chia sẻ blog. Người ngoài công ty có link bài **Công khai** đọc được mà không cần tài khoản; nhân viên đã đăng nhập mở được cả bài **Nội bộ công ty**, kèm bình luận và cảm xúc.

## 2. Nghiệp vụ và quy tắc
- **Công ty của trang**: mỗi bản triển khai là một công ty nên link không chứa id công ty; FE lấy từ biến môi trường `VITE_BLOG_TENANT_ID` lúc build. Chưa đặt biến thì trang báo "Trang blog chưa được cấu hình".
- **Chọn API theo đăng nhập**: đã đăng nhập → API nội bộ `GET /api/blogs/tenants/{t}/blogs/by-slug/{slug}` (có token; token hết hạn thì tự refresh). Chưa đăng nhập, hoặc API nội bộ vẫn trả `401`/`403` (refresh hỏng, không thuộc công ty) → API công khai, **không gắn** `Authorization` (token hỏng gửi kèm làm backend trả `401` dù API công khai). Interceptor của `httpClient` bỏ qua mọi path `/public/`.
- **Không tìm thấy**: API công khai trả `404` cho cả bài không tồn tại lẫn bài nội bộ, bản nháp, chờ duyệt (backend cố ý không phân biệt). Người chưa đăng nhập thấy "Bài viết không tồn tại hoặc cần đăng nhập để xem" kèm nút **Đăng nhập**; đăng nhập xong quay lại đúng link.
- Người ngoài chỉ đọc được bài Công khai **đã xuất bản**, hoặc đã lưu trữ (để link đã gửi không hỏng).
- **Lượt xem**: mỗi lần gọi API chi tiết tăng một lượt xem; trang chỉ gọi một lần mỗi lần mở (không tự tải lại khi quay lại cửa sổ).
- **Ảnh**: ảnh bìa và ảnh trong bài lấy link ký qua API nội bộ hoặc công khai tương ứng; link hết hạn sau 10 phút, ảnh tải lỗi (trang mở lâu) thì tự xin link mới một lần.
- **Người chưa đăng nhập**: chỉ đọc. Không có ô bình luận, nút cảm xúc; hiện số cảm xúc theo loại, tổng cảm xúc, số bình luận, lượt xem và nút **Đăng nhập để bình luận**. Chưa có API công khai cho danh sách bình luận và người thả cảm xúc.
- **Người đã đăng nhập**: thấy nhãn Công khai/Nội bộ, bình luận và bày tỏ cảm xúc như trang Blog nội bộ; nút **Vào ứng dụng** ở đầu trang.
- **Danh sách `/blog`**: chỉ bài Công khai đã xuất bản, mới nhất trước — giống nhau với mọi người xem. Nhân viên xem cả bài nội bộ ở trang **Blog** trong ứng dụng.

## 3. Hướng dẫn sử dụng
### 3.1. Chia sẻ một blog
1. Khi viết blog, chọn **Ai đọc được** = **Công khai**. Bài **Nội bộ công ty** không có nút sao chép link.
2. Sau khi bài xuất bản, mở bài trong trang **Blog**, bấm **Sao chép link** (chỉ bài Công khai có nút này).
3. Gửi link cho người cần đọc.

### 3.2. Đọc bài qua link
1. Mở link `/blog/{slug}`.
2. Bài nội bộ mà chưa đăng nhập: bấm **Đăng nhập**, đăng nhập xong trang tự quay lại bài.
3. Bấm **Tất cả bài viết** để xem danh sách bài công khai; gõ từ khóa (thêm `#tag` để lọc tag) rồi nhấn Enter.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Bài viết không tồn tại hoặc cần đăng nhập để xem" | Bài không có, chưa xuất bản, hoặc là bài Nội bộ | Đăng nhập bằng tài khoản công ty |
| "Không tìm thấy bài viết" (đã đăng nhập) | Bài đã xóa hoặc chưa xuất bản | Hỏi tác giả |
| "Trang blog chưa được cấu hình" | Bản triển khai thiếu `VITE_BLOG_TENANT_ID` | Quản trị đặt biến rồi build lại |
| Lỗi khi **Xem bài cũ hơn** | `before` không còn là bài công khai (`400`) | Bấm **Tải lại** |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Đọc bài (đã đăng nhập) | `GET /api/blogs/tenants/{t}/blogs/by-slug/{slug}` (có `Authorization`) |
| Đọc bài (chưa đăng nhập) | `GET /api/public/blogs/tenants/{t}/blogs/by-slug/{slug}` (không `Authorization`) |
| Ảnh | `GET /api/blogs/tenants/{t}/blogs/{id}/media/{mediaId}/url` hoặc `GET /api/public/blogs/tenants/{t}/blogs/{id}/media/{mediaId}/url` |
| Danh sách công khai | `GET /api/public/blogs/tenants/{t}/blogs?before&limit&q&tag` |
| Bình luận, cảm xúc (đã đăng nhập) | `/api/blogs/tenants/{t}/blogs/{id}/comments`, `/reactions` |

## 6. Giới hạn đã biết
- Dán link vào Facebook/Zalo chưa hiện ảnh, tiêu đề: cần thẻ `og:title`, `og:description`, `og:image` trong HTML trả về (render phía server); ứng dụng SPA hiện tại không làm được.
- Danh sách `/blog` chưa lọc theo chuyên mục: API chuyên mục cần đăng nhập, chưa có bản công khai.
- Một bản triển khai chỉ chia sẻ được blog của một công ty (`VITE_BLOG_TENANT_ID`).

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-26 | Tạo trang đọc blog công khai theo API `/api/public/blogs` của backend | |
| 2026-10-26 | Đổi sang link `/blog/{slug}` (id công ty lấy từ `VITE_BLOG_TENANT_ID`); chọn API nội bộ/công khai theo đăng nhập; người ngoài chỉ đọc + nút đăng nhập quay lại link; tự xin lại link ảnh hết hạn | |
| 2026-10-27 | Chỉ bài Công khai đã xuất bản có nút **Sao chép link** | |
