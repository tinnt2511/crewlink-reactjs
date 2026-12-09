# Phê duyệt & luồng xử lý

| | |
|---|---|
| **Đường dẫn** | `/workflow` |
| **Menu** | Chấm công & phép › Phê duyệt |
| **Quyền cần có** | `WORKFLOW_READ` để vào page (mặc định cả bốn role). Tab "Cấu hình luồng" cần `WORKFLOW_CONFIGURE` (ADMIN, HR); tab "Ủy quyền" cần `WORKFLOW_DELEGATE` (ADMIN, HR, MANAGER); nút duyệt cần `WORKFLOW_APPROVE` (ADMIN, HR, MANAGER) |
| **Mã nguồn** | `src/pages/WorkflowPage.tsx` |
| **Backend** | Module `workflow` (CO-18, CO-19, CO-20) — `src/main/java/vn/crewlink/workflow/README.md`, `docs/api-reference.md` mục "Workflow phê duyệt" |

## 1. Mục đích
Nơi cấu hình và vận hành các luồng duyệt nhiều cấp dùng chung cho các chứng từ khác: hiện là **Đơn nghỉ phép** (page Phép & đơn từ) và **Giải trình công** (page Chấm công). HR cấu hình luồng (ai duyệt, theo thứ tự nào); người duyệt xem yêu cầu đang chờ và quyết định Duyệt/Từ chối; người duyệt có thể ủy quyền tạm thời cho người khác; mọi quyết định được lưu lịch sử không sửa được.

## 2. Nghiệp vụ và quy tắc
- Page làm việc theo **Công ty** (chọn ở ô **Công ty đang thao tác** ở đầu thanh menu bên trái; gọi API bằng mã công ty `tenants.code`, ví dụ `CL-CORP`, nếu có).
- **Luồng duyệt** theo từng loại hồ sơ, có phiên bản. Tạo luồng sinh bản nháp (`DRAFT`) gồm 1–20 người duyệt cụ thể theo thứ tự, không lặp; mỗi người phải đang có quyền `WORKFLOW_APPROVE` trong công ty (sai → 400/409). Bản nháp phải bấm "Kích hoạt" mới có hiệu lực.
- Kích hoạt: hiệu lực từ **ngày hiện tại** (nút trên giao diện luôn dùng hôm nay); khi kích hoạt phiên bản mới thì bản đang mở được đóng vào ngày bắt đầu bản mới; hai phiên bản không được chồng hiệu lực. Không có sửa/xóa người duyệt sau khi tạo — muốn đổi thì tạo luồng mới (phiên bản mới).
- Yêu cầu đã gửi **giữ nguyên phiên bản luồng lúc gửi**, nên đổi luồng không làm đổi người duyệt của yêu cầu đang chạy.
- Chưa có luồng đang hiệu lực cho loại hồ sơ thì chứng từ (đơn phép, giải trình) không gửi được (409 từ module chứng từ).
- **Duyệt tuần tự**: chỉ người được gán ở cấp hiện tại (hoặc người được ủy quyền hợp lệ) mới quyết định được; **Từ chối kết thúc ngay** yêu cầu; duyệt cấp cuối → `APPROVED`. **Người gửi không được tự duyệt.** Mỗi cấp chỉ có một quyết định; một chứng từ chỉ có một yêu cầu đang chờ. Người không phải người duyệt hiện tại bấm quyết định bị từ chối (403/409).
- **Ủy quyền**: chỉ người có `WORKFLOW_DELEGATE` tự tạo/thu hồi ủy quyền **của chính mình**; người nhận phải có `WORKFLOW_APPROVE`; không tự ủy quyền cho mình, không tạo ủy quyền có hiệu lực trong quá khứ, không chồng khoảng ngày với ủy quyền còn hoạt động của cùng người (409). Khoảng hiệu lực `[Từ ngày, Đến ngày)`; bỏ trống "Đến ngày" = không thời hạn. Thu hồi không xóa lịch sử; quyết định duyệt thay vẫn ghi cả người ủy quyền, người bấm và mã ủy quyền.
- **Luồng duyệt theo cây tổ chức** (backend, `approverSource=ORG_TREE`): thay vì người duyệt cố định, người duyệt từng cấp (1–10 cấp) lấy từ chuỗi trưởng đơn vị của người nộp đơn và được chốt lúc nộp; trưởng đơn vị nghỉ thì việc chuyển cho người được ủy quyền; cấp không có tài khoản hợp lệ bị bỏ qua. Đơn chờ quá `escalateAfterHours` (mặc định 24 giờ) ở một cấp sẽ tự **leo thang** lên cấp kế tiếp (người nộp và người bị bỏ qua được báo). Nếu không xác định được chuỗi (Neo4j lỗi...), luồng có thể chạy theo danh sách cố định dự phòng (người nộp được báo) hoặc từ chối nộp đơn, tùy cấu hình luồng. Giao diện **chưa có form tạo luồng kiểu này** (xem mục 6); page chỉ hiển thị kết quả (người đang duyệt, nút Duyệt/Từ chối theo `canDecide`).
- **Lịch sử** là nhật ký chỉ ghi thêm (append-only): cấp, quyết định, ý kiến (và ở backend còn có người được giao, người thực bấm, thời điểm).
- Khi yêu cầu kết thúc, module chứng từ nhận sự kiện kết quả và tự đổi trạng thái chứng từ (đơn phép APPROVED/REJECTED, giải trình tương tự). Backend tự không kiểm tra chứng từ có thật hay người gửi có sở hữu nó — việc đó do module chứng từ đảm nhiệm.

## 3. Hướng dẫn sử dụng

### 3.1. Tạo và kích hoạt luồng (HR)
1. Chọn công ty ở thanh menu bên trái (nếu có nhiều công ty) → tab **Cấu hình luồng**.
2. Chọn **Loại hồ sơ** (`Đơn nghỉ phép` hoặc `Giải trình công`), chọn **Người duyệt (theo thứ tự chọn)** là các nhân viên theo mã hoặc tên, theo thứ tự cấp 1 → cấp N (nhân viên phải có tài khoản đăng nhập đang hoạt động) → **Tạo luồng**.
3. Ở bảng "Luồng duyệt", dòng có Trạng thái `DRAFT` bấm **Kích hoạt**. Cột "Người duyệt" hiển thị **mã · họ tên** nhân viên của từng người duyệt, nối bằng "→" (tài khoản chưa gắn nhân viên hiện "Tài khoản chưa gắn nhân viên").

### 3.2. Duyệt một yêu cầu
1. Tab **Yêu cầu**: mặc định hiện **Chờ tôi duyệt** (yêu cầu mà bạn là người duyệt cấp hiện tại, trực tiếp hoặc qua ủy quyền); **Đang chờ duyệt** là mọi yêu cầu chưa xong, **Tất cả** để xem hết (cột Loại, Người gửi, Bước, Trạng thái, Tạo lúc). Người duyệt bấm **Duyệt** ngay trên dòng (có xác nhận) hoặc **Từ chối** (bắt buộc nhập lý do); **Chi tiết** mở lịch sử phê duyệt.
- Tab **Điểm nghẽn** (cần `WORKFLOW_CONFIGURE` hoặc `GRAPH_APPROVER_QUERY`): gom đơn đang chờ theo người duyệt hiện tại, hiện đơn cũ nhất đã chờ bao lâu (cam từ 1 ngày, đỏ từ 3 ngày). Nút **Chuỗi người duyệt** cho thấy người duyệt thật theo cây tổ chức hôm nay; cấp có nhãn "Ủy quyền" là người duyệt thay.
2. Hộp "Lịch sử phê duyệt" hiện lịch sử các bước. Nếu yêu cầu `PENDING` và bạn có `WORKFLOW_APPROVE`: chọn **Quyết định** (`Duyệt`/`Từ chối`), nhập **Ý kiến** (tùy chọn) → **Xác nhận**.

### 3.3. Ủy quyền
1. Tab **Ủy quyền**: chọn **Người được ủy quyền** (nhân viên theo mã hoặc tên), **Từ ngày** (không được ở quá khứ), **Đến ngày** (tùy chọn), **Lý do** → **Ủy quyền**.
2. Muốn dừng sớm: bấm **Thu hồi** ở dòng tương ứng.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Phê duyệt & luồng xử lý**, **Các tab**, **Danh sách**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Luồng `DRAFT` | Mới tạo, chưa có hiệu lực | Bấm **Kích hoạt** |
| Yêu cầu `PENDING` | Đang chờ người duyệt ở cột "Bước" | Người duyệt quyết định |
| Yêu cầu `APPROVED` / `REJECTED` | Đã kết thúc | Không đổi được; gửi lại chứng từ mới nếu cần |
| Không duyệt được | Bạn không phải người duyệt hiện tại / không có ủy quyền hợp lệ / bạn là người gửi | Nhờ đúng người hoặc tạo ủy quyền |
| Ủy quyền lỗi 409 | Chồng ngày với ủy quyền đang hoạt động | Thu hồi cái cũ hoặc đổi khoảng ngày |
| Không thấy tab Cấu hình luồng / Ủy quyền | Thiếu `WORKFLOW_CONFIGURE` / `WORKFLOW_DELEGATE` | Nhờ quản trị cấp quyền |

## 5. API liên quan
| Hành động trên giao diện | Endpoint (tiền tố `/api/workflow/tenants/{tenantRef}`) |
|---|---|
| Danh sách yêu cầu | `GET /requests` |
| Xem lịch sử | `GET /requests/{id}/history` |
| Duyệt / Từ chối | `POST /requests/{id}/decisions` |
| Danh sách / tạo luồng | `GET/POST /flows` |
| Kích hoạt luồng | `PUT /flows/{id}/activate` |
| Danh sách / tạo ủy quyền | `GET/POST /delegations` |
| Thu hồi ủy quyền | `DELETE /delegations/{id}` |

## 6. Giới hạn đã biết
- Người duyệt và người được ủy quyền chọn theo mã nhân viên (hệ thống tự đổi sang tài khoản; nhân viên chưa có tài khoản bị từ chối kèm thông báo); bảng hiển thị UUID/8 ký tự đầu, cột "Hồ sơ" chỉ hiện 8 ký tự đầu mã chứng từ.
- Form **Cấu hình luồng** chỉ tạo luồng người duyệt cố định; luồng theo cây tổ chức phải cấu hình qua API.
- Hộp tạo luồng chỉ cho hai loại hồ sơ (Đơn nghỉ phép, Giải trình công) dù bảng nhãn có thêm loại khác. Backend chưa có module nào khác nghe sự kiện kết quả (không xác minh được ở thời điểm viết).
- Page không có nút gửi yêu cầu duyệt thủ công (`WORKFLOW_SUBMIT`) — yêu cầu được sinh từ page Phép & đơn từ và Chấm công.
- Tab "Yêu cầu" liệt kê toàn bộ yêu cầu của công ty trả về cho tài khoản (lọc được **Chờ tôi duyệt** / **Đang chờ duyệt** / **Tất cả**); ủy quyền chỉ hiển thị ủy quyền của chính mình. Người duyệt nhận thông báo "việc cần duyệt" qua chuông (và email/đẩy theo cấu hình kênh của công ty) khi đơn đến cấp của họ; thông báo hiện chưa đi kèm lối tắt mở thẳng đơn trên page này.
- Không có chỉnh sửa người duyệt của luồng sau khi tạo (chỉ tạo phiên bản mới); nút Kích hoạt luôn lấy ngày hôm nay.
- Chưa kiểm chứng từng thông báo lỗi chi tiết với backend chạy thật.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-17 | Chọn người duyệt và người được ủy quyền theo mã nhân viên thay vì nhập UUID tài khoản | — |
| 2026-10-17 | Hiển thị nhãn tiếng Việt thay cho mã trạng thái/loại thô (`src/constants/labels.ts`) | — |
| 2026-10-17 | Cột "Người duyệt" hiện mã · họ tên nhân viên thay vì UUID tài khoản | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-10-26 | Bỏ mô tả bộ lọc **Công ty** trong page (công ty chọn ở thanh menu bên trái) | |
| 2026-10-26 | Cập nhật theo backend: luồng duyệt theo cây tổ chức và leo thang, thông báo việc cần duyệt cho người duyệt; bỏ ghi chú lỗi thời về lọc "chờ tôi duyệt" | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
