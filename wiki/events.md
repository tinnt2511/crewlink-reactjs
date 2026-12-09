# Lịch sự kiện

| | |
|---|---|
| **Đường dẫn** | `/events` |
| **Menu** | Đội nhóm › Lịch sự kiện |
| **Quyền cần có** | `EVENT_READ` (xem lịch, trả lời tham dự, quản lý sự kiện của nhóm mình phụ trách — mọi vai trò); `EVENT_COMPANY_MANAGE` (sự kiện toàn công ty: ADMIN, HR) |
| **Mã nguồn** | `src/pages/EventsPage.tsx`, `src/pages/EventFormModal.tsx`, `src/pages/EventDetailDrawer.tsx`, `src/pages/EventSuggestions.tsx`, `src/pages/EventWeekView.tsx`, `src/pages/eventLayout.ts`, `src/pages/eventLabels.ts`, `src/api/eventApi.ts`, `src/api/socialApi.ts` |
| **Backend** | Module `events` — `src/main/java/vn/crewlink/events/README.md`; gợi ý ở module `graph` (mục 2h) |

## 1. Mục đích
Xem và lên lịch họp, hoạt động, đào tạo. Mỗi người thấy lịch của các nhóm mình tham gia, các sự kiện mình được mời và sự kiện toàn công ty; trả lời tham dự từng buổi và nhận nhắc lịch.

## 2. Nghiệp vụ và quy tắc
- **Ai tham gia** có 3 kiểu: **Cả nhóm** (mọi thành viên nhóm thấy và trả lời), **Chỉ người được mời** (chọn thành viên của nhóm), **Toàn công ty** (mọi nhân viên thấy; chỉ ADMIN/HR tạo). Không đổi được sau khi tạo.
- Sự kiện của nhóm chỉ **chủ nhóm** hoặc **quản trị nhóm** tạo, sửa, huỷ, dời buổi và điểm danh.
- Không tạo sự kiện bắt đầu trong quá khứ; một buổi không dài quá 31 ngày.
- **Lặp lại** hằng ngày / hằng tuần / hằng tháng, có thể cách nhau nhiều ngày/tuần/tháng, kết thúc **sau số buổi** (tối đa 500) hoặc **đến ngày** (tối đa 2 năm). Lặp theo tháng từ ngày 31 sẽ rơi vào ngày cuối tháng ở tháng ngắn hơn.
- Có thể **huỷ** hoặc **dời** riêng một buổi của chuỗi lặp; các buổi khác giữ nguyên. Đổi giờ hoặc cách lặp của cả chuỗi sẽ xoá các thay đổi riêng từng buổi và các trả lời từ hôm nay trở đi.
- Trả lời **Tham dự / Có thể / Không tham dự** theo từng buổi. Buổi có **giới hạn người** và đã đủ thì nút **Tham dự** bị khoá. Buổi đã kết thúc không trả lời được.
- Nhận **Tham dự** khi đã có buổi khác cũng **Tham dự** trùng giờ: vẫn lưu, hệ thống hiện cảnh báo "Trùng giờ với: …".
- **Nhắc lịch**: người trả lời Tham dự hoặc Có thể nhận thông báo trước giờ bắt đầu theo thời gian đã chọn.
- **Điểm danh** từ 30 phút trước giờ bắt đầu, chỉ người quản lý sự kiện. Điểm danh được cả **người có mặt mà chưa trả lời trước** (ghi nhận là Tham dự), miễn là người đó thuộc đối tượng của sự kiện.
- Sự kiện **kéo dài nhiều ngày** hiện ở mọi ngày nó đi qua; từ ngày thứ hai trở đi có dấu ↳.
- Nhóm bị xoá thì mọi sự kiện của nhóm bị huỷ. Rời nhóm thì các trả lời tham dự và lời mời từ lúc rời bị gỡ.
- **Gợi ý cho bạn**: các sự kiện trong 30 ngày tới mà bạn **xem được** nhưng chưa trả lời, sự kiện có nhiều người quen (cùng đơn vị, cùng nhóm, hay cùng tham dự) nhận tham dự xếp trước. Sự kiện bạn đã trả lời buổi gần nhất không được gợi ý.
- **Hay cùng tham dự với bạn**: những người cùng nhận tham dự nhiều sự kiện (chưa huỷ) với bạn nhất.

## 3. Hướng dẫn sử dụng
### 3.1. Xem lịch và trả lời tham dự
1. Chọn ngày trên lịch tháng; khung bên phải liệt kê sự kiện trong ngày.
2. Bấm **Tham dự**, **Có thể** hoặc **Không tham dự** ở sự kiện đó.
3. Chọn **Tuần** ở góc trên lịch để xem dạng lưới giờ thứ Hai → Chủ nhật; dùng **‹ Tuần trước**, **Hôm nay**, **Tuần sau ›** để chuyển tuần. Bấm vào một khối để mở chi tiết, bấm vào cột ngày để xem danh sách ngày đó bên phải.

### 3.2. Tạo sự kiện (chủ nhóm, quản trị nhóm, ADMIN/HR)
1. Bấm **+ Tạo sự kiện** ở thanh trên cùng.
2. Nhập **Tiêu đề**, chọn **Loại**, **Ai tham gia**, **Nhóm tổ chức** (và **Người được mời** nếu chọn "Chỉ người được mời").
3. Chọn **Thời gian**, **Lặp lại** (nếu có), **Địa điểm**, **Link họp online**, **Giới hạn người tham dự**, **Nhắc lịch** → **Tạo sự kiện**.

### 3.2b. Gợi ý cho bạn
Ở cột bên phải, dưới danh sách trong ngày, khung **Gợi ý cho bạn** liệt kê tối đa 5 buổi kèm lý do. Bấm **Tham dự** để nhận luôn, hoặc **Xem trên lịch** để chuyển lịch tới ngày đó. Khung **Hay cùng tham dự với bạn** hiện tên và số sự kiện chung.

### 3.3. Xem chi tiết, sửa, huỷ, dời buổi, điểm danh
Bấm tên sự kiện để mở khung chi tiết: xem danh sách trả lời; người quản lý có **Sửa sự kiện**, **Dời buổi này**, **Huỷ buổi này**, **Huỷ sự kiện** và ô **Có mặt** để điểm danh.
- Người có mặt nhưng chưa trả lời: chọn tên ở ô **Người có mặt nhưng chưa trả lời** dưới bảng rồi bấm **Điểm danh có mặt**.
- **Xuất CSV** (góc phải bảng trả lời) tải danh sách gồm mã nhân viên, họ tên, trả lời và có mặt; mở bằng Excel.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Tạo sự kiện**, **Xem lịch**, **Chi tiết sự kiện**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Buổi này đã đủ N người tham dự" | Hết chỗ | Chọn Có thể hoặc nhờ người quản lý tăng giới hạn |
| "Trùng giờ với: …" | Bạn đã nhận tham dự buổi khác cùng giờ | Đổi trả lời ở một trong hai buổi nếu cần |
| "Chỉ chủ nhóm hoặc quản trị nhóm được tạo sự kiện của nhóm" | Không đủ vai trò trong nhóm | Nhờ chủ nhóm tạo hoặc cấp quyền quản trị nhóm |
| "Cần quyền quản lý sự kiện toàn công ty" | Tạo sự kiện toàn công ty khi không phải ADMIN/HR | Nhờ HR tạo |
| "Người này không thuộc đối tượng của sự kiện" | Điểm danh người ngoài nhóm / không được mời | Chỉ chọn người trong đối tượng |
| "Chỉ điểm danh được từ 30 phút trước giờ bắt đầu" | Điểm danh quá sớm | Đợi gần giờ bắt đầu |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Lịch tháng | `GET /api/events/tenants/{tenantId}/calendar?from=&to=` |
| Tạo / sửa / huỷ sự kiện | `POST .../events`, `PUT` / `DELETE .../events/{eventId}` |
| Chi tiết | `GET .../events/{eventId}` |
| Dời / huỷ một buổi | `PUT .../events/{eventId}/occurrences` |
| Trả lời tham dự | `PUT .../events/{eventId}/rsvp` |
| Danh sách trả lời / điểm danh | `GET .../events/{eventId}/attendees?occurrence=`, `PUT .../events/{eventId}/attendance` |
| Gợi ý sự kiện / người hay cùng tham dự | `GET /api/graph/tenants/{tenantId}/me/event-suggestions?limit=5`, `GET .../me/co-attendees?limit=8` |
| Nhóm mình quản lý (để tạo sự kiện) | `GET /api/groups/tenants/{tenantId}/groups/mine`, `GET .../groups/{groupId}/membership` |

## 6. Giới hạn đã biết
- Lịch tuần hiển thị theo giờ của trình duyệt; một ô ngày trên lịch tháng hiện tối đa 3 sự kiện (+N sự kiện).
- Điểm danh người chưa trả lời ở sự kiện toàn công ty cần quyền xem danh sách nhân viên (`EMPLOYEE_READ`) để có ô chọn.
- Gợi ý và "Hay cùng tham dự" cập nhật sau vài giây (đồng bộ đồ thị chạy nền). Neo4j không chạy thì gợi ý chỉ xếp theo giờ và khung người cùng tham dự để trống.
- "Hay cùng tham dự" tính theo số sự kiện (cả chuỗi lặp tính là một), gồm cả buổi sắp tới đã nhận tham dự.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-25 | Tạo trang Lịch sự kiện: lịch tháng, trả lời tham dự, lặp lại, dời/huỷ buổi, nhắc lịch, điểm danh | — |
| 2026-10-25 | Gợi ý sự kiện theo người quen và danh sách người hay cùng tham dự (Neo4j) | — |
| 2026-10-25 | Lịch tuần, sự kiện nhiều ngày, điểm danh người chưa trả lời, xuất CSV, mở ngày qua `?date=` | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
