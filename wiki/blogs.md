# Blog nội bộ

| | |
|---|---|
| **Đường dẫn** | `/blogs` |
| **Menu** | Blog (mục ngoài cùng, ngay dưới Bảng tin) |
| **Quyền cần có** | `BLOG_READ` (đọc bài đã xuất bản); `BLOG_CREATE` (nút **Viết blog**); `BLOG_UPDATE_OWN` (sửa, gửi/rút duyệt, lưu trữ, tải ảnh bài của mình); `BLOG_DELETE_OWN` (xóa bài của mình); `BLOG_REVIEW` (hàng chờ, duyệt/từ chối; ADMIN, HR); `BLOG_PUBLISH` (tự xuất bản, sửa bài đã xuất bản; ADMIN, HR); `BLOG_MANAGE` (chuyên mục, xóa/lưu trữ mọi bài, gỡ bình luận; ADMIN); `CONTENT_INTERACT` (bình luận, cảm xúc) |
| **Mã nguồn** | `src/pages/BlogsPage.tsx`, `src/pages/BlogDetail.tsx`, `src/pages/BlogEditor.tsx`, `src/components/content/*`, `src/api/postApi.ts` |
| **Backend** | Module `post` — `src/main/java/vn/crewlink/post/README.md` (ADR-001 → ADR-010) |

## 1. Mục đích
Bài viết dài (chia sẻ kinh nghiệm, hướng dẫn, tin nội bộ) có tiêu đề, tóm tắt, ảnh bìa, chuyên mục, tag và quy trình duyệt trước khi xuất bản; người đọc bình luận và bày tỏ cảm xúc.

## 2. Nghiệp vụ và quy tắc
- Vòng đời: **Bản nháp** → (gửi duyệt) **Chờ duyệt** → (duyệt) **Đã xuất bản** → (lưu trữ) **Đã lưu trữ**. Bị từ chối thì sang **Bị từ chối**; sửa bài bị từ chối đưa bài về **Bản nháp**.
- Tác giả sửa được khi bài là **Bản nháp** hoặc **Bị từ chối**. **Chờ duyệt** khóa sửa: bấm **Rút lại** để về bản nháp. Bài **Đã xuất bản** chỉ sửa được khi có `BLOG_PUBLISH` (thay đổi hiện ngay, lưu thành phiên bản mới). **Đã lưu trữ** không sửa và không mở lại được.
- **Duyệt/Từ chối** (`BLOG_REVIEW`): chỉ bài **Chờ duyệt**, không tự duyệt bài của mình; từ chối bắt buộc lý do, tác giả thấy lý do ở đầu bài. Lượt duyệt ghi đúng phiên bản người duyệt đã đọc.
- **Xuất bản ngay** (`BLOG_PUBLISH`): bỏ qua bước duyệt, chỉ cho bài của chính mình.
- **Lưu trữ**: tác giả hoặc `BLOG_MANAGE`, chỉ từ **Đã xuất bản**. Bài rời danh sách, vẫn mở được, không nhận tương tác mới. **Xóa**: tác giả hoặc `BLOG_MANAGE` (xóa mềm).
- **Ai đọc được** (chỉ hai phạm vi): **Nội bộ công ty** — mọi nhân viên trong công ty; **Công khai** — thêm người ngoài có link đọc được, không cần đăng nhập (xem [public-blogs.md](./public-blogs.md)). Người ngoài chỉ thấy khi bài đã **xuất bản**; bản nháp, chờ duyệt, bị từ chối thì dù chọn Công khai vẫn không thấy. Mặc định là Nội bộ công ty. Bài đã xuất bản/lưu trữ thì mọi thành viên công ty đều thấy cả hai loại; blog không còn phạm vi Nhóm/Riêng tư (gửi lên → `400`). Bài cũ thuộc Nhóm/Riêng tư đã được backend chuyển về Nội bộ công ty, không tự thành Công khai. Đổi phạm vi là sửa bài (bài đã xuất bản cần `BLOG_PUBLISH`); chuyển Công khai → Nội bộ thì người ngoài mất quyền đọc ngay.
- **Sao chép link**: chỉ bài **Công khai** đã xuất bản có nút **Sao chép link** trong ngăn đọc bài, link dạng `https://<tên miền>/blog/{slug}` (slug không đổi sau lần xuất bản đầu nên link đã gửi không hỏng). Ghi chú cạnh nút: "Ai có link cũng xem được". Bài Nội bộ công ty không có nút và ghi chú này. Nút bị khóa khi bản triển khai chưa đặt `VITE_BLOG_TENANT_ID` hoặc bài thuộc công ty khác công ty đã cấu hình.
- Thẻ bài trong danh sách và ngăn đọc bài có nhãn **Công khai** / **Nội bộ công ty**.
- Sửa (kể cả đổi chế độ hiển thị) bài đã xuất bản mà thiếu `BLOG_PUBLISH` → báo "Bạn không có quyền sửa bài đã xuất bản". Bản nháp/bị từ chối chỉ tác giả và `BLOG_MANAGE`; bài chờ duyệt thêm người có `BLOG_REVIEW`. Tab **Lịch sử** (lượt duyệt, phiên bản) chỉ tác giả, người duyệt, người quản lý.
- **Đường dẫn (slug)** tự sinh từ tiêu đề (bỏ dấu), trùng thì thêm `-2`, `-3`… Chỉ đổi theo tiêu đề khi bài chưa từng xuất bản để liên kết đã chia sẻ không hỏng.
- **Nội dung** soạn bằng cú pháp đánh dấu gọn (xem nút **?** cạnh "Nội dung"): tiêu đề `#`, **đậm** `**…**`, *nghiêng* `*…*`, gạch chân `++…++`, gạch ngang `~~…~~`, mã `` `…` ``, liên kết `[chữ](https://…)` (chỉ http, https, mailto), danh sách `- `/`1. `, trích dẫn `> `, khối mã ```` ``` ````, kẻ ngang `---`. Server tự sinh HTML an toàn; nội dung ≤ 512 KB. Thời gian đọc = số từ / 200, tối thiểu 1 phút.
- **Ảnh**: chỉ jpg, png, gif, webp, ≤ 10 MB, tối đa 30 ảnh/blog. Ảnh gắn với blog nên phải **Lưu nháp** trước rồi mới tải ảnh. Ảnh bìa và ảnh chèn vào nội dung phải là ảnh của chính blog đó.
- **Lượt xem** tăng khi người khác tác giả mở bài đã xuất bản.
- Trang chỉ hiện bài **Đã xuất bản**. Bài của mình ở mọi trạng thái, hàng chờ duyệt và chuyên mục nằm ở nhóm menu **Quản trị blog** (xem [blog-admin.md](./blog-admin.md)).
- **Thanh chuyên mục**: chuyên mục đang dùng xếp theo **Thứ tự hiển thị** (trùng thứ tự thì theo tên); 10 mục đầu hiện thẳng, các mục còn lại chọn trong popup **Chuyên mục khác (n)**: mở popup gọi API lấy 20 chuyên mục kế tiếp, cuộn xuống cuối (hoặc bấm **Xem thêm**) để gọi lấy thêm 20 mục. Chuyên mục đã tắt không hiện.
- **Ô tìm kiếm** (một ô duy nhất, nằm trên thanh chuyên mục): chữ thường tìm theo tiêu đề/tóm tắt; từ bắt đầu bằng `#` lọc theo tag, ví dụ `an toàn #pccc`. Mỗi lần chỉ lọc được một tag (từ `#` đầu tiên).
- Bình luận và cảm xúc chỉ khi bài **Đã xuất bản**; quy tắc giống trang Bảng tin (xem [posts.md](./posts.md)), người gỡ bình luận người khác là `BLOG_MANAGE`.

## 3. Hướng dẫn sử dụng
### 3.1. Viết và gửi duyệt
1. Bấm **Viết blog** ở thanh trên cùng.
2. Nhập **Tiêu đề**, **Tóm tắt**, **Nội dung**; chọn **Ai đọc được** (Nội bộ công ty hoặc Công khai). Tab **Xem trước** hiển thị kết quả.
   - **Chuyên mục**: gõ vài chữ (không cần dấu, ví dụ `muc`), danh sách chuyên mục đang dùng có tên chứa chữ đó hiện ra để chọn; bỏ trống thì hiện mọi chuyên mục theo thứ tự hiển thị.
   - **Tag**: gõ chữ, danh sách tag có sẵn bắt đầu bằng chữ đó (không dấu) hiện ra để chọn; không có thì nhấn Enter hoặc dấu phẩy để tạo tag mới. Tối đa 10 tag.
3. Bấm **Lưu nháp**. Sau đó **Tải ảnh lên**, chọn **Ảnh bìa**, bấm **Chèn vào nội dung** để đặt ảnh tại vị trí con trỏ.
4. Bấm **Lưu & gửi duyệt** (hoặc **Lưu & xuất bản** nếu có `BLOG_PUBLISH`). Theo dõi bài ở **Quản trị blog › Blog của tôi**.

### 3.2. Đọc và tìm blog
1. Mở menu **Blog**: trang hiện mọi bài đã xuất bản, mới nhất trước.
2. Gõ từ khóa vào ô tìm kiếm phía trên, thêm `#tag` nếu muốn lọc theo tag, rồi nhấn Enter hoặc nút tìm.
3. Bấm một chuyên mục trên thanh chuyên mục để lọc; bấm **Chuyên mục khác (n)** để mở popup chọn chuyên mục ngoài 10 mục đầu (cuộn để xem thêm). Bấm lại chuyên mục đang chọn hoặc **Tất cả** để bỏ lọc.
4. Bấm thẻ bài để đọc, bình luận, bày tỏ cảm xúc.


### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Viết blog**, **Tìm blog**, **Đọc bài**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Không thấy nút **Sao chép link** | Bài là Nội bộ công ty, hoặc chưa xuất bản | Sửa bài chọn **Công khai** và xuất bản |
| Nút **Sao chép link** bị khóa | Chưa cấu hình `VITE_BLOG_TENANT_ID`, hoặc bài thuộc công ty khác | Nhờ quản trị cấu hình bản triển khai |
| Lỗi 409 khi sửa | Bài đang chờ duyệt hoặc đã lưu trữ | **Rút lại** trước khi sửa; bài lưu trữ không sửa được |
| Lỗi 403 khi sửa bài đã xuất bản | Thiếu `BLOG_PUBLISH` | Nhờ người có quyền xuất bản |
| Lỗi 403 khi duyệt | Đang duyệt bài của chính mình | Nhờ người duyệt khác |
| "Nội dung có khối không hỗ trợ" / "Liên kết chỉ chấp nhận http, https hoặc mailto" | Nội dung sai cú pháp được phép | Sửa liên kết hoặc định dạng |
| Lỗi 400 về ảnh | Ảnh bìa/ảnh chèn không thuộc blog này | Tải ảnh lên chính blog rồi chọn lại |
| Lỗi 400 về chuyên mục | Chuyên mục đã tắt | Chọn chuyên mục khác |
| Thẻ **Bị từ chối** kèm lý do | Người duyệt trả bài | Sửa theo lý do rồi gửi duyệt lại |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Bài đã xuất bản, tìm, lọc | `GET /api/blogs/tenants/{t}/blogs?before&limit&q&categoryId&tag` |
| Blog của tôi | `GET /blogs/mine?status` |
| Hàng chờ duyệt | `GET /blogs/review-queue?after` |
| Xem bài | `GET /blogs/{id}` |
| Viết, sửa, xóa | `POST /blogs`, `PUT/DELETE /blogs/{id}` |
| Gửi/rút duyệt, xuất bản, duyệt, từ chối, lưu trữ | `POST /blogs/{id}/submit`, `/withdraw`, `/publish`, `/approve`, `/reject`, `/archive` |
| Lịch sử | `GET /blogs/{id}/revisions`, `/reviews` |
| Ảnh | `POST /blogs/{id}/media`, `GET /blogs/{id}/media/{mediaId}/url` |
| Bình luận, cảm xúc | `/blogs/{id}/comments[/{commentId}]`, `/blogs/{id}/reactions` |
| Chuyên mục | `GET/POST /categories`, `PUT /categories/{id}` |

## 6. Giới hạn đã biết
- Tìm chuyên mục: FE gửi `q` lên `GET /categories` nhưng backend chưa lọc theo `q` (trả cả danh sách), nên FE tự lọc theo tên không dấu. Tìm tag so khớp **tiền tố** (backend), không tìm được chữ ở giữa tên tag.
- `GET /categories` chưa phân trang: popup **Chuyên mục khác** gọi API mỗi lần cuộn nhưng server trả cả danh sách, frontend tự cắt 20 mục (`blogApi.activeCategoryPage`). Khi backend có `offset/limit` chỉ cần sửa hàm đó.
- Trình soạn dùng cú pháp đánh dấu gọn thay cho trình soạn WYSIWYG (TipTap); nội dung vẫn lưu dạng JSON ProseMirror nên đổi sang TipTap sau không cần đổi dữ liệu. Ảnh nằm giữa dòng chữ (do trình soạn khác tạo) không hiện trong ô soạn.
- Chưa gỡ được ảnh đã tải lên blog (backend chưa có API gỡ ảnh blog).
- Chưa có trang đọc bài theo đường dẫn slug (`/blogs/by-slug/{slug}` đã có ở backend).
- Chưa xem được nội dung từng phiên bản cũ, chỉ có danh sách phiên bản.
- Chưa có lên lịch xuất bản và lưu bài (bookmark) — ngoài phạm vi ADR.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-25 | Tạo trang theo module `post` (nhánh `feat/post`) | |
| 2026-10-25 | Tách tab Blog của tôi, Hàng chờ duyệt, Chuyên mục sang nhóm menu **Quản trị blog**; trang Blog chỉ hiện bài đã xuất bản, thêm thanh 10 chuyên mục đầu và nút **Chuyên mục khác** | |
| 2026-10-25 | Đưa ô tìm kiếm/Tag lên trên thanh chuyên mục; popup **Chuyên mục khác** hiện 20 mục, cuộn để nạp thêm | |
| 2026-10-26 | Gộp ô tìm tiêu đề và ô Tag thành một (`#tag` để lọc tag); popup **Chuyên mục khác** gọi API theo từng trang 20 mục khi cuộn | |
| 2026-10-26 | Phạm vi blog chỉ còn **Nội bộ công ty** / **Công khai** theo backend (bỏ Nhóm/Riêng tư, bỏ `groupId`); thêm nút **Sao chép liên kết công khai** và nhãn Công khai trên thẻ bài | |
| 2026-10-26 | Nút **Sao chép link** (`/blog/{slug}`) cho mọi bài đã xuất bản kèm ghi chú ai xem được; nhãn Công khai/Nội bộ trên mọi thẻ bài; thông báo 403 khi sửa bài đã xuất bản | |
| 2026-10-27 | Nút **Sao chép link** và ghi chú "Ai có link cũng xem được" chỉ hiện với bài Công khai đã xuất bản | |
| 2026-10-27 | Ô **Chuyên mục** và **Tag** khi viết blog: gõ để gọi API tìm và hiện danh sách kết quả liên quan để chọn (chờ 300 ms sau lần gõ cuối, có trạng thái đang tìm/lỗi/không có kết quả) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
