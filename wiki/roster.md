# Lịch ca & đổi ca

| | |
|---|---|
| **Đường dẫn** | `/roster` |
| **Menu** | Chấm công & phép › Lịch ca & đổi ca |
| **Quyền cần có** | `ROSTER_READ` (xem lịch); `ROSTER_SWAP` (gửi và phản hồi đề nghị); `GRAPH_ROSTER_QUERY` (gợi ý người thay, chuỗi đổi ca, rủi ro kỹ năng) |
| **Mã nguồn** | `src/pages/RosterPage.tsx`, `src/api/rosterApi.ts` |
| **Backend** | Module `roster` và `graph` — `docs/api-reference.md` mục Roster và đổi ca vòng |

## 1. Mục đích
Xem lịch ô ca theo dây chuyền trong một tuần, tìm người thay khi có người vắng và đổi ca vòng giữa 2–4 người.

## 2. Nghiệp vụ và quy tắc
- Người thay phải đủ kỹ năng của dây chuyền, không trùng ca, đủ giờ nghỉ giữa ca và không vượt trần làm thêm của tháng; chỉ người đủ điều kiện được liệt kê.
- Đổi ca vòng cần **tất cả** người trong vòng, kể cả người gửi, đồng ý. Một người từ chối thì cả đề nghị bị từ chối.
- Đề nghị hết hạn sau 24 giờ nếu chưa đủ phản hồi; trạng thái hết hạn được cập nhật khi có người mở hoặc phản hồi.
- Khi mọi người đồng ý, hệ thống đổi thành viên các ô ca trong một lần.
- Đồ thị Neo4j lỗi thì chưa gửi được đề nghị (báo "chưa được xác minh").

### Các tab của page
Chọn công ty và **Tuần bắt đầu từ** trước; các tab theo thứ tự:
| Tab | Khi nào hiện | Ghi chú |
|---|---|---|
| **Lịch ô ca** | Luôn hiện | Gợi ý người thay trong hộp thoại ô ca cần `GRAPH_ROSTER_QUERY` |
| **Đổi ca vòng** | Luôn hiện; nhãn kèm số đề nghị đang **Chờ phản hồi** | Khối **Đề xuất sẵn từ đồ thị** cần `GRAPH_ROSTER_QUERY` (thiếu quyền: "Tài khoản chưa có quyền xem gợi ý đổi ca vòng."); gửi và phản hồi đề nghị cần `ROSTER_SWAP` |
| **Dự báo thiếu người** | Chỉ hiện khi có `GRAPH_ROSTER_QUERY`; nhãn kèm số ô ca thiếu | |
| **Rủi ro kỹ năng** | Luôn hiện | Nội dung cần `GRAPH_ROSTER_QUERY` (thiếu quyền: "Tài khoản chưa có quyền xem phân tích kỹ năng.") |
| **Kỹ năng & dây chuyền** | Luôn hiện | Khối cấu hình kỹ năng cần `ROSTER_CONFIGURE` |

## 3. Hướng dẫn sử dụng
### 3.1. Tìm người thay
1. Tab **Lịch ô ca**, bấm vào ô ca cần xem.
2. Chọn **người vắng** → danh sách người thay hiện theo thứ tự ưu tiên.

### 3.2. Gợi ý đào tạo chéo
Tab **Rủi ro kỹ năng**, khối **Gợi ý đào tạo chéo**: người đã đủ mọi kỹ năng còn lại của dây chuyền và chỉ thiếu đúng một cấp ở một kỹ năng; kỹ năng điểm đơn lẻ xếp trước.

### 3.3. Số người tối thiểu và dự báo thiếu người
- Khi tạo ô ca (hoặc trong hộp thoại thành viên ô ca) đặt **Số người tối thiểu** (cần `ROSTER_CONFIGURE`).
- Ô ca thiếu người hiện nhãn **Thiếu N** trên lịch; màu đỏ khi đã trừ người nghỉ phép hoặc ngừng làm, vàng khi chỉ do chưa xếp đủ.
- Tab **Dự báo thiếu người** (chỉ hiện khi tài khoản có `GRAPH_ROSTER_QUERY`) liệt kê các ô ca thiếu trong tuần: **Ngày**, **Ca**, **Dây chuyền**, **Cần / Đủ** kèm thẻ **Thiếu N**, và **Vắng** (tên kèm lý do nghỉ phép hoặc không còn làm việc). Chỉ tính ô ca đã đặt số người tối thiểu.

### 3.4. Đổi ca vòng
1. Tab **Đổi ca vòng**, khối **Đề xuất sẵn từ đồ thị** liệt kê các chuỗi gợi ý của tuần (cần `GRAPH_ROSTER_QUERY`; tài khoản không gắn hồ sơ nhân viên phải chọn người ở ô **Thao tác với tư cách**).
2. Bấm **Gửi đề nghị cho cả N** (bạn phải nằm trong vòng; cần `ROSTER_SWAP`). Khối **Đề nghị đã gửi** bên dưới liệt kê các đề nghị, nút **Chỉ việc của tôi** lọc theo người tham gia.
3. Mỗi người mở tab này và bấm **Đồng ý đổi ca** hoặc **Từ chối**. Người gửi có thể **Huỷ đề nghị**.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Tạo ô ca**, **Các tab**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Chờ phản hồi | Còn người chưa trả lời | Nhắc người đó; đề nghị tự hết hạn |
| Đã đổi ca | Tất cả đồng ý, ô ca đã đổi | Không cần làm gì |
| Hết hạn / Đã huỷ / Bị từ chối | Đề nghị đã đóng | Gửi đề nghị mới nếu cần |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Lịch ô ca | `GET /api/roster/tenants/{t}/slots?from&to` |
| Người thay | `GET /api/graph/tenants/{t}/roster/slots/{id}/replacements` |
| Gợi ý chuỗi | `GET /api/graph/tenants/{t}/roster/swap-cycles` |
| Gửi, trả lời, huỷ đề nghị | `/api/roster/tenants/{t}/swap-cycles/proposals...` |
| Dự báo thiếu người | `GET /api/graph/tenants/{t}/roster/shortages?from&to` |
| Số người tối thiểu | `PUT /api/roster/tenants/{t}/slots/{id}/min-members` |
| Rủi ro kỹ năng | `GET /api/graph/tenants/{t}/roster/skill-risks` |

## 6. Giới hạn đã biết
- Cấu hình (cần `ROSTER_CONFIGURE`): **+ Tạo ô ca**, đổi người được xếp trong hộp thoại ô ca, thêm kỹ năng, dây chuyền và đặt cấp kỹ năng của nhân viên. Hệ thống chưa cho đọc cấp kỹ năng hiện tại nên lưu cấp kỹ năng sẽ thay cả tập.
- Chưa sửa hoặc xóa kỹ năng, dây chuyền và ô ca đã tạo.
- Backend chưa gửi thông báo cho người được mời nên họ chỉ thấy đề nghị khi mở trang này; nút **Chỉ việc của tôi** lọc theo người tham gia (API `?employeeId=`).
- Backend không trả danh sách người bị loại và lý do, nên chỉ hiện người đủ điều kiện.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-23 | Tạo trang | |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
| 2026-12-09 | Thêm bảng các tab và điều kiện hiện: **Đổi ca vòng** luôn hiện, **Dự báo thiếu người** chỉ hiện khi có `GRAPH_ROSTER_QUERY`; bổ sung tab **Kỹ năng & dây chuyền** | |
