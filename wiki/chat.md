# Tin nhắn

| | |
|---|---|
| **Đường dẫn** | `/chat` và `/chat/:conversationId` (mở thẳng một hội thoại; đường dẫn trong thông báo đẩy về tin nhắn trỏ vào đây) |
| **Menu** | Không nằm trong menu bên trái: nút biểu tượng **Tin nhắn** trên thanh trên cùng (cạnh chuông thông báo), kèm số tin chưa đọc |
| **Quyền cần có** | Không cần quyền riêng: mọi tài khoản đã đăng nhập đều dùng được. Nút **Tin nhắn mới** cũng dùng được cho mọi tài khoản (danh bạ chat riêng, không cần quyền xem nhân viên/IAM) |
| **Mã nguồn** | `src/pages/ChatPage.tsx`, `src/components/chat/*` (kết nối realtime chung: `ChatRealtimeProvider.tsx`), `src/hooks/useChatSocket.ts`, `src/hooks/useChatRealtime.ts`, `src/hooks/useChatConversations.ts`, `src/api/chatApi.ts` |
| **Backend** | Module `chat` — `src/main/java/vn/crewlink/chat/README.md` |

## 1. Mục đích
Nhắn tin 1-1 giữa hai tài khoản trong cùng công ty. Cột trái là danh sách hội thoại kèm số tin chưa đọc, cột phải là khung chat realtime: tải thêm tin cũ khi cuộn lên, tìm tin trong hội thoại, thu hồi tin, hiện "đang nhập..." và "Đã xem". Trên màn hình hẹp chỉ hiện một cột, có nút quay lại danh sách.

## 2. Nghiệp vụ và quy tắc
- Chat không phân quyền theo role: ai đăng nhập được là thấy nút **Tin nhắn** và nhắn được. Ranh giới truy cập nằm ở dữ liệu: chỉ hai người trong hội thoại đọc và gửi được, chỉ nhắn được người cùng công ty.
- Mỗi cặp người dùng có đúng một hội thoại. Chỉ nhắn được cho tài khoản **đang hoạt động, cùng công ty**; tài khoản công ty khác báo "không tìm thấy" (404), tài khoản bị khoá báo 403.
- **Danh bạ (Tin nhắn mới)**: chỉ gồm đồng nghiệp **đang hoạt động, đã gắn hồ sơ nhân viên, cùng công ty** với bạn, không gồm chính bạn, sắp theo tên; mỗi người hiện tên kèm chức danh và phòng ban của điều động chính. Tìm theo tên không phân biệt hoa thường và dấu ("nguyen" ra "Nguyễn"), tối đa 100 ký tự; mỗi lần tải 20 người. Không hiện số điện thoại hay email.
- Danh sách hội thoại chỉ gồm hội thoại **đã có ít nhất một tin**, mới nhất ở trên. Hội thoại vừa mở bằng **Tin nhắn mới** chỉ hiện tạm trên máy đang dùng cho tới khi gửi tin đầu tiên.
- Tin nhắn là văn bản, không rỗng, tối đa **4000 ký tự** (ô soạn tin chặn ở 4000).
- **Ảnh và tệp**: mỗi tệp tối đa **10 MB**. Ảnh: jpg, jpeg, png, gif, webp (phải là ảnh thật; đổi đuôi tệp khác thành `.png` bị từ chối). Tệp: pdf, doc, docx, xls, xlsx, ppt, pptx, txt, csv, zip. Loại khác (HTML, SVG, exe…) bị từ chối. Chọn nhiều tệp (tối đa 10 tệp mỗi lần gửi) thì mỗi tệp thành một tin; chữ trong ô soạn tin là chú thích, đi kèm tệp cuối cùng. Chỉ hai người trong hội thoại xem/tải được; link xem có hạn 10 phút và tự lấy lại khi hết hạn. Thu hồi tin ảnh/tệp thì cả hai không xem được tệp nữa. Tài khoản chưa gắn hồ sơ nhân viên không gửi được tệp. Danh sách hội thoại, thông báo và push hiện "📷 Ảnh" / "📎 tên tệp" cho tin không có chữ.
- **Số chưa đọc**: tăng khi người kia gửi tin mà bạn không đang mở hội thoại đó (hoặc tab đang ẩn). Mở hội thoại khi tab đang hiển thị sẽ đánh dấu đã đọc tới tin mới nhất của người kia. Badge ở menu **Tin nhắn** là tổng số chưa đọc của mọi hội thoại.
- **Đã gửi / Đã xem**: hiện dưới tin gần nhất của bạn. "Đã xem" khi người kia đã đọc tới tin đó hoặc tin sau đó. Đã đọc chỉ tiến lên, không lùi.
- **Đang nhập...**: hiện ở đầu khung chat, trong khung tin và ở dòng xem trước của hội thoại khi người kia đang gõ. Tự tắt khi người kia gửi tin, xoá hết nội dung, ngừng gõ 4 giây, rời ô soạn tin, hoặc sau 6 giây không có tín hiệu.
- **Thu hồi**: chỉ người gửi, trong **24 giờ** kể từ lúc gửi. Nội dung bị xoá khỏi máy chủ với cả hai người và không khôi phục được; tin hiện "Tin nhắn đã bị thu hồi". Quá 24 giờ thì menu tin không còn mục **Thu hồi**.
- **Tìm kiếm**: ô "Tìm theo tên người" ở cột trái lọc hội thoại theo tên (trên máy). Nút kính lúp ở đầu khung chat tìm nội dung tin trong hội thoại đang mở (tối đa 100 ký tự, trả tối đa 50 tin gần nhất; `%` và `_` được tìm như ký tự thường). Tin đã thu hồi không xuất hiện trong kết quả.
- **Ẩn hội thoại**: hội thoại biến khỏi danh sách cho tới khi có tin mới, tin mới làm hội thoại tự hiện lại. Lịch sử tin không bị xoá.
- Realtime đi qua WebSocket (STOMP), mở một lần cho cả phiên đăng nhập (ở mọi trang, không chỉ trang Tin nhắn). Mất kết nối thì đầu khung chat báo "Mất kết nối realtime, đang thử lại…": gửi tin, đánh dấu đã đọc và thu hồi tự chuyển sang REST; "đang nhập..." tạm không gửi đi. Kết nối lại thì tự tải bù danh sách hội thoại và tin của hội thoại đang mở.
- Số chưa đọc trên nút **Tin nhắn** ở thanh trên cùng cập nhật realtime; ngoài ra hỏi lại mỗi 30 giây và khi quay lại tab để bù lúc mất kết nối.
- **Thông báo tin mới** (không hiện cho tin của chính mình và cho hội thoại đang mở khi tab đang hiển thị):
  - Tab CrewLink đang hiển thị: hiện thông báo góc dưới phải gồm tên người gửi và 120 ký tự đầu của tin. Nhiều tin liên tiếp của cùng hội thoại gộp vào một thông báo. Bấm vào để mở hội thoại.
  - Tab CrewLink đang ẩn, thu nhỏ hoặc **đã đóng hết tab** (trình duyệt vẫn chạy): hệ điều hành hiện thông báo đẩy Firebase do backend gửi (template `CHAT_MESSAGE`: tiêu đề là tên người gửi, nội dung 120 ký tự đầu). Bấm vào để quay lại tab (hoặc mở tab mới) và vào hội thoại. Cần đã bấm **Bật thông báo** và trình duyệt cho phép.
  - Sau khi cho phép, mỗi lần mở app trình duyệt tự đăng ký lại với tài khoản đang đăng nhập; lỗi thì hiện "Chưa bật được thông báo đẩy: …". Nếu chưa đăng ký được Firebase, tab ẩn vẫn hiện popup trình duyệt qua kết nối realtime (chỉ khi còn tab mở).
  - **Đăng xuất** gỡ trình duyệt này khỏi tài khoản: không còn nhận thông báo của tài khoản vừa thoát.
  - Thông báo đẩy khác (không phải tin nhắn, ví dụ phê duyệt) khi tab đang mở cũng hiện ở góc dưới phải và làm mới chuông.
  - Chỉ hoạt động khi đang mở CrewLink ở ít nhất một tab; đóng hết tab thì không nhận được (xem mục 6).
- Thông báo này không đi vào chuông thông báo: template `CHAT_MESSAGE` của backend chỉ có kênh PUSH, còn chuông chỉ hiện thông báo kênh IN_APP.

## 3. Hướng dẫn sử dụng
### 3.1. Đọc và trả lời tin nhắn
1. Bấm nút **Tin nhắn** (biểu tượng bong bóng chat) trên thanh trên cùng (hoặc bấm thông báo đẩy về tin nhắn).
2. Chọn hội thoại ở cột trái; hội thoại có tin chưa đọc in đậm và có số đếm.
3. Gõ vào ô "Nhập tin nhắn", bấm **Enter** hoặc nút **Gửi**. **Shift+Enter** để xuống dòng.
4. Tin đang gửi hiện mờ với chữ "Đang gửi…". Nếu thất bại sẽ hiện "Gửi thất bại · **Gửi lại**".

### 3.2. Xem tin cũ
1. Cuộn lên đầu khung chat; mỗi lần chạm gần đỉnh sẽ tải thêm 30 tin cũ hơn, vị trí đang đọc được giữ nguyên.
2. Hết lịch sử thì hiện "Đầu cuộc hội thoại".

### 3.3. Tìm tin nhắn
1. Bấm nút kính lúp ở đầu khung chat, nhập từ khoá vào ô "Tìm tin nhắn" và bấm Enter.
2. Bấm một kết quả: khung chat cuộn tới tin đó và viền sáng tin trong giây lát. Nếu tin nằm quá sâu (hơn 20 trang tải thêm), trang báo "Tin nhắn nằm quá xa trong lịch sử, hãy cuộn lên để xem."

### 3.4. Thu hồi hoặc sao chép tin
1. Rê chuột vào tin, bấm nút **⋯** cạnh tin (trên màn hình cảm ứng nút luôn hiện).
2. Chọn **Sao chép** hoặc **Thu hồi** (chỉ có với tin của bạn trong 24 giờ), rồi xác nhận **Thu hồi**.

### 3.5. Bắt đầu hội thoại mới
1. Bấm biểu tượng bút cạnh tiêu đề **Tin nhắn**.
2. Gõ tên đồng nghiệp vào ô "Tìm đồng nghiệp theo tên" (có thể gõ không dấu). Danh sách tự lọc sau khi ngừng gõ; bấm **Xem thêm** để tải thêm người.
3. Bấm vào người muốn nhắn: hội thoại mở ra (đã nhắn trước đó thì mở lại hội thoại cũ).

### 3.6. Bật thông báo trình duyệt
1. Bấm **Bật thông báo đẩy** trong menu tài khoản (bấm vào tên ở góc phải thanh trên cùng), hoặc ở trang **Tin nhắn** dưới ô tìm kiếm.
2. Chọn **Cho phép** trong hộp thoại của trình duyệt. Khung nhắc tự biến mất khi đã cho phép.
3. Nếu lỡ chặn, trang hiện "Thông báo trình duyệt đang bị chặn…": bật lại trong cài đặt trang của trình duyệt (biểu tượng ổ khoá cạnh thanh địa chỉ).

### 3.7. Ẩn hội thoại
1. Ở đầu khung chat, bấm **⋯** › **Ẩn hội thoại**.

### 3.8. Gửi ảnh hoặc tệp
1. Bấm biểu tượng **📎** bên trái ô soạn tin và chọn một hoặc nhiều tệp, **hoặc** kéo-thả tệp vào khung chat, **hoặc** dán ảnh chụp màn hình (Ctrl/Cmd+V) vào ô soạn tin.
2. Tệp hiện ở khay phía trên ô soạn tin (ảnh có hình thu nhỏ); bấm **✕** để bỏ tệp. Tệp sai loại hoặc quá 10 MB bị báo lỗi ngay, không vào khay.
3. Gõ chú thích nếu muốn (ô soạn tin đổi thành "Thêm chú thích (không bắt buộc)…"), rồi bấm **Gửi** hoặc Enter.
4. Tin hiện ngay với "Đang gửi… 45%" và thanh tiến trình (ảnh xem trước luôn). Lỗi (ảnh giả, mất mạng) hiện thông báo và "Gửi thất bại · Gửi lại" (gửi lại cả chú thích).
5. Bấm vào ảnh để phóng to; với tệp, bấm nút tải để mở/tải về ở tab mới.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Tin nhắn**, **Gửi và quản lý tin**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Mất kết nối realtime, đang thử lại…" | WebSocket bị ngắt (mạng, backend khởi động lại, token hết hạn) | Vẫn nhắn được qua REST; trang tự kết nối lại sau 5 giây |
| "Gửi thất bại · Gửi lại" | Máy chủ từ chối hoặc 15 giây không có xác nhận | Bấm **Gửi lại** |
| "Tệp … vượt giới hạn 10 MB" / "Không hỗ trợ tệp …" | Kiểm ngay trên máy trước khi tải lên | Nén/chia nhỏ tệp hoặc đổi sang định dạng được phép |
| "Tệp không phải ảnh hợp lệ" | Đuôi ảnh nhưng nội dung không phải ảnh (máy chủ kiểm) | Gửi đúng tệp ảnh |
| "Không tải được ảnh" / "Không mở được tệp" | Không lấy được link xem (tin đã thu hồi, mất mạng) | Tải lại trang |
| "Không tìm thấy hội thoại" | Đường dẫn trỏ tới hội thoại không có trong danh sách (chưa có tin, đã ẩn, hoặc không phải của bạn) | Chọn hội thoại khác |
| Lỗi trong hộp **Tin nhắn mới** khi bấm vào một người | Tài khoản vừa bị khoá (403) hoặc không còn tồn tại/không cùng công ty (404) | Chọn người khác |
| Thông báo lỗi khi thu hồi | Quá 24 giờ hoặc không phải tin của bạn | — |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách hội thoại, badge sidebar | `GET /api/chat/conversations` |
| Tin nhắn mới | Danh bạ `GET /api/chat/contacts?q=&page=&size=20`, rồi `POST /api/chat/conversations` `{otherUserId}` |
| Mở hội thoại, cuộn lên tải thêm | `GET /api/chat/conversations/{id}/messages?before=&limit=30` |
| Tìm tin nhắn | `GET /api/chat/conversations/{id}/messages/search?q=` |
| Gửi tin | STOMP `/app/chat.send`; khi mất kết nối `POST /api/chat/conversations/{id}/messages` |
| Đánh dấu đã đọc | STOMP `/app/chat.read`; khi mất kết nối `POST /api/chat/conversations/{id}/read` |
| Đang nhập | STOMP `/app/chat.typing` |
| Thu hồi | STOMP `/app/chat.recall`; khi mất kết nối `POST /api/chat/messages/{messageId}/recall` |
| Ẩn hội thoại | `POST /api/chat/conversations/{id}/hide` |
| Gửi ảnh/tệp | `POST /api/chat/conversations/{id}/attachments` (multipart `file`, `caption?`, `clientMsgId`) — luôn qua REST, không qua WebSocket |
| Xem ảnh, tải tệp | `GET /api/chat/messages/{messageId}/attachment` → link có chữ ký 10 phút (`/api/storage/files/signed/...`) |
| Bật thông báo đẩy | `GET /api/notifications/push-config` (cấu hình Firebase web), rồi `POST /api/notifications/me/push-tokens` `{token, userAgent}` (backend lưu ở Firestore `fcm_tokens`); đăng xuất gọi `DELETE /api/notifications/me/push-tokens?token=` |
| Nhận realtime | WebSocket `/ws`, SUBSCRIBE `/user/queue/chat.messages`, `chat.recalled`, `chat.read`, `chat.typing`, `chat.errors` |

## 6. Giới hạn đã biết
- Tài khoản chưa gắn hồ sơ nhân viên không xuất hiện trong danh bạ nên không ai bắt đầu hội thoại với họ được.
- Hội thoại vừa mở mà chưa gửi tin sẽ mất khỏi danh sách khi tải lại trang (backend chỉ liệt kê hội thoại đã có tin và chưa có API lấy một hội thoại theo id).
- Thông báo đẩy cần: project Firebase có Firestore `(default)`, backend bật `CREWLINK_FIREBASE_ENABLED` và điền `CREWLINK_FIREBASE_WEB_*` (cấu hình Firebase cho trình duyệt; web lấy qua `GET /api/notifications/push-config`, frontend không giữ cấu hình Firebase). Thiếu một trong các điều kiện này thì nút **Bật thông báo** ở thanh trên cùng không hiện.
- Cần HTTPS hoặc `localhost`; Safari trên iPhone chỉ nhận khi đã thêm CrewLink vào màn hình chính; tắt hẳn trình duyệt thì không nhận. Tin nhắn không hiện trong chuông vì template `CHAT_MESSAGE` chỉ có kênh PUSH.
- Đã kiểm phía server (đăng ký/xoá token trả 204, tin chat ghi `SKIPPED_NO_TOKEN` khi chưa có token); chưa kiểm bấm thông báo thật trên trình duyệt.
- Không có trạng thái trực tuyến thật: dòng "Trực tuyến qua CrewLink" chỉ phản ánh kết nối realtime của chính bạn.
- Chưa bật/tắt thông báo theo hội thoại (backend chưa có API).
- Tìm kiếm trong hội thoại chỉ tìm theo chữ/chú thích, không theo tên tệp. Link xem trỏ thẳng tới backend (`crewlink.storage.local.base-url`), triển khai thật phải đặt đúng địa chỉ public của backend.
- Đã kiểm gửi/xem tệp bằng integration test backend; giao diện mới kiểm bằng `npm run build`, chưa kiểm bằng tay trên trình duyệt.
- Lỗi gửi qua WebSocket (`chat.errors`) không gắn với tin cụ thể nên chỉ hiện thông báo chung; tin đó chuyển "Gửi thất bại" sau 15 giây.
- Đã kiểm luồng gửi/nhận realtime, đang nhập, đã xem, số chưa đọc, phân trang, tìm kiếm và thu hồi với backend local qua proxy (bằng script, không qua trình duyệt). Chưa kiểm bằng tay trên trình duyệt phần giao diện: cuộn tải thêm, toast và popup hệ điều hành.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-16 | Tạo trang Tin nhắn: danh sách hội thoại có số chưa đọc, khung chat realtime (STOMP), tải tin cũ khi cuộn lên, tìm tin, thu hồi, đang nhập, đã xem, ẩn hội thoại, tin nhắn mới cho IAM_ADMIN; menu sidebar có badge | — |
| 2026-10-16 | Bỏ quyền `CHAT_USE` theo backend: mọi tài khoản đăng nhập đều thấy menu **Tin nhắn** và chat được | — |
| 2026-10-16 | Kết nối realtime chuyển lên layout (nhận tin ở mọi trang); thêm thông báo tin mới (toast khi tab đang hiển thị, popup hệ điều hành khi tab ẩn) và nút **Bật thông báo** | — |
| 2026-10-17 | Thông báo đẩy Firebase cho web: đăng ký FCM token với backend, service worker hiện thông báo khi tab ẩn/đóng, nút **Bật thông báo** trên thanh trên cùng, gỡ đăng ký khi đăng xuất | — |
| 2026-10-17 | Cấu hình Firebase web chuyển sang backend (`CREWLINK_FIREBASE_WEB_*`, `GET /api/notifications/push-config`); bỏ `.env` của frontend | — |
| 2026-10-19 | **Tin nhắn mới** dùng danh bạ chat (`GET /api/chat/contacts`): mọi tài khoản đều bắt đầu được hội thoại, tìm theo tên không dấu, hiện chức danh và phòng ban | — |
| 2026-10-19 | Gửi ảnh và tệp (≤ 10 MB): nút đính kèm, kéo-thả, dán ảnh vào khay chờ kèm chú thích, phần trăm tải lên; xem trước ảnh, tải tệp qua link có chữ ký; xem trước "📷 Ảnh" / "📎 tên tệp" trong danh sách và thông báo | — |
| 2026-10-26 | Cập nhật vị trí nút bật thông báo đẩy (menu tài khoản) cho khớp giao diện | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
