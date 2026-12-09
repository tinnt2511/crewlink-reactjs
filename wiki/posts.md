# Bảng tin

| | |
|---|---|
| **Đường dẫn** | `/posts` |
| **Menu** | Bảng tin (mục ngoài cùng của menu bên trái, ngay dưới Tổng quan) |
| **Quyền cần có** | `POST_READ` (xem); `POST_CREATE` (đăng); `POST_UPDATE_OWN` (sửa bài, gắn/gỡ tệp của mình); `POST_DELETE_OWN` (gỡ bài của mình); `POST_MODERATE` (ẩn, ghim, gỡ bài và bình luận của người khác; vai trò mặc định ADMIN, HR); `CONTENT_INTERACT` (bình luận, cảm xúc) |
| **Mã nguồn** | `src/pages/PostsPage.tsx`, `src/components/content/*` (cảm xúc, bình luận, tag, phạm vi, tệp), `src/api/postApi.ts` |
| **Backend** | Module `post` — `src/main/java/vn/crewlink/post/README.md` (ADR-001 → ADR-010) |

## 1. Mục đích
Nơi nhân viên đăng bài ngắn (thông báo, hình ảnh, tệp) cho cả công ty hoặc một phòng ban, nhắc tên đồng nghiệp, gắn tag, bình luận và bày tỏ cảm xúc. Bài đăng ngay, không qua duyệt; người kiểm duyệt ẩn bài vi phạm và ghim bài quan trọng.

## 2. Nghiệp vụ và quy tắc
- Nội dung 1–5000 ký tự, văn bản thuần (không định dạng HTML).
- **Ai xem được**: **Toàn công ty** (mặc định), **Phòng ban** (thành viên phòng ban đó và các đơn vị con; người đăng phải thuộc phòng ban đó, trừ người kiểm duyệt), **Chỉ mình tôi** (tác giả và người kiểm duyệt khi mở trực tiếp). Bảng tin không hiện bài "Chỉ mình tôi" của người khác, kể cả với người kiểm duyệt. Bài không được xem trả "không tìm thấy".
- **Nhắc tên**: gõ `@` rồi mã hoặc tên nhân viên để chọn; tối đa 20 người/bài, chỉ người đang hoạt động của cùng công ty. Nhân viên chưa có tài khoản đăng nhập thì không nhắc được (báo tên nhân viên đó). Gợi ý nhắc tên cần quyền xem danh sách nhân viên.
- **Tag**: tối đa 10/bài, mỗi tag ≤ 50 ký tự; tag chưa có được tạo mới. So khớp không dấu ("Ra mắt" ≡ "ra mat"). Ô **Tag** khi đăng/sửa bài: gõ chữ, danh sách tag có sẵn bắt đầu bằng chữ đó hiện ra để chọn; không có thì nhấn Enter để tạo mới.
- **Ảnh/tệp**: ảnh jpg, png, gif, webp hoặc pdf, doc(x), xls(x), ppt(x), txt, csv, zip; ≤ 10 MB mỗi tệp, tối đa 10 tệp/bài. Tệp lưu riêng tư, mở qua liên kết có chữ ký sống 10 phút. Khi đăng bài mới, tệp được tải lên sau khi bài đã tạo; tệp lỗi không làm mất bài.
- **Sửa**: chỉ tác giả; bài hiện "đã sửa". Sửa nội dung thì tag và người được nhắc cập nhật theo nội dung mới. Thêm/gỡ tệp trong hộp sửa có hiệu lực ngay.
- **Ghim** (`POST_MODERATE`): tối đa 5 bài/công ty, bài đang ẩn không ghim được. Bài ghim hiện ở đầu bảng tin chung.
- **Ẩn** (`POST_MODERATE`): bắt buộc lý do; bài rời bảng tin, bị bỏ ghim, không nhận bình luận/cảm xúc mới. Tác giả vẫn mở được và thấy lý do. **Bỏ ẩn** để hiện lại.
- **Gỡ bài**: tác giả hoặc người kiểm duyệt; xóa mềm, bài biến mất khỏi bảng tin.
- **Bình luận** một cấp, 1–2000 ký tự, cũ trước mới sau. Người viết sửa/xóa; người kiểm duyệt gỡ bình luận người khác.
- **Cảm xúc**: Thích, Yêu thích, Haha, Wow, Buồn, Phẫn nộ; mỗi người một cảm xúc/bài. Chọn cảm xúc khác thì đổi loại; bấm lại cảm xúc đang chọn để bỏ.

## 3. Hướng dẫn sử dụng
### 3.1. Đăng bài
1. Nhập nội dung ở ô soạn đầu trang; gõ `@` để nhắc đồng nghiệp.
2. (Tùy chọn) chọn **Tag**, **Ai xem được** (chọn **Phòng ban** thì chọn thêm phòng ban), bấm **Ảnh / tệp** để đính kèm.
3. Bấm **Đăng bài**.

### 3.2. Lọc bảng tin
Dùng **Tất cả bài / Bài của tôi**, ô **Lọc theo phòng ban**, ô **Lọc theo tag** (gõ chữ để tìm tag có sẵn rồi chọn), hoặc bấm một tag trên bài (ô Lọc theo tag hiện tag đó). Bấm dấu × trong ô **Lọc theo tag** để bỏ lọc. Bấm **Xem bài cũ hơn** để tải thêm.

### 3.3. Sửa, gỡ, ghim, ẩn bài
Bấm nút **⋯** ở góc bài: **Sửa bài**, **Ghim lên đầu bảng tin / Bỏ ghim**, **Ẩn bài (vi phạm) / Bỏ ẩn**, **Gỡ bài**. Mục hiện theo quyền và việc bạn có phải tác giả.

### 3.4. Bình luận và cảm xúc
Bấm **👍 Thích** để thích, rê chuột lên nút để chọn cảm xúc khác; bấm số cảm xúc để xem ai đã bày tỏ. Bấm **Bình luận (n)** để mở bình luận, gõ rồi Enter (Shift+Enter xuống dòng).

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Bảng tin**, **Soạn bài**, **Lọc và tương tác**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Thẻ **Đang ẩn** và khung lý do | Người kiểm duyệt đã ẩn bài | Sửa nội dung và liên hệ người kiểm duyệt để bỏ ẩn |
| "Chưa có tài khoản đăng nhập: …" | Nhân viên được nhắc chưa có tài khoản | Bỏ nhắc người đó hoặc nhờ quản trị tạo tài khoản |
| Lỗi 409 khi ghim | Đã đủ 5 bài ghim hoặc bài đang ẩn | Bỏ ghim bài cũ / bỏ ẩn trước |
| Lỗi 409 khi bình luận/cảm xúc | Bài đang ẩn | Không tương tác được với bài ẩn |
| "Đã đăng bài nhưng chưa gắn được n tệp" | Tệp sai loại, quá 10 MB hoặc vượt 10 tệp | Mở **Sửa bài** để thêm lại tệp hợp lệ |
| Lỗi 403 khi đăng bài phòng ban | Bạn không thuộc phòng ban đã chọn | Chọn phòng ban của mình hoặc **Toàn công ty** |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Bảng tin, lọc tag/tác giả/phòng ban | `GET /api/posts/tenants/{t}/posts?before&limit&tag&authorId&groupId` |
| Bài ghim | `GET /posts/pinned` |
| Đăng, sửa, gỡ bài | `POST /posts`, `PUT/DELETE /posts/{id}` |
| Tệp đính kèm | `POST /posts/{id}/media`, `DELETE /posts/{id}/media/{mediaId}`, `GET /posts/{id}/media/{mediaId}/url` |
| Ghim, ẩn | `PUT/DELETE /posts/{id}/pin`, `PUT/DELETE /posts/{id}/hide` |
| Bình luận | `GET/POST /posts/{id}/comments`, `PUT/DELETE /posts/{id}/comments/{commentId}` |
| Cảm xúc | `GET/PUT/DELETE /posts/{id}/reactions` |
| Gợi ý tag | `GET /api/posts/tenants/{t}/tags?q` |

## 6. Giới hạn đã biết
- Chưa có thông báo khi được nhắc tên, có bình luận mới (backend chưa phát domain event).
- Gợi ý nhắc tên chỉ hiện khi tài khoản có quyền xem danh sách nhân viên; không có quyền thì vẫn đăng bài được nhưng không nhắc tên được.
- Lọc theo phòng ban cần quyền xem cơ cấu tổ chức để có danh sách phòng ban.
- Bảng tin không tự cập nhật khi người khác đăng bài; tải lại trang hoặc đổi bộ lọc để thấy bài mới.
- Chưa có trang xem riêng một bài theo đường dẫn.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-25 | Tạo trang theo module `post` (nhánh `feat/post`) | |
| 2026-10-25 | Đưa mục **Bảng tin** ra ngoài cùng menu (bỏ nhóm Truyền thông nội bộ) | |
| 2026-10-27 | Ô **Tag**: gõ để tìm tag có sẵn (gọi API sau 300 ms), hiện trạng thái đang tìm/lỗi/không có kết quả | |
| 2026-10-27 | Thêm ô **Lọc theo tag** trên thanh lọc bảng tin: gõ để gọi API gợi ý tag và chọn (thay cho nhãn tag chỉ hiện khi bấm tag trên bài) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
| 2026-12-09 | Sửa vị trí trong menu: Bảng tin nằm ngay dưới Tổng quan (Tin nhắn đã chuyển lên thanh trên cùng) | |
