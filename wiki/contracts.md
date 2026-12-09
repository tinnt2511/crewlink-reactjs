# Hợp đồng & phụ lục

| | |
|---|---|
| **Đường dẫn** | `/contracts` |
| **Menu** | Nhân sự › Hợp đồng |
| **Quyền cần có** | `CONTRACT_READ` để vào page (mặc định: ADMIN, HR, EMPLOYEE). Tạo mẫu/hợp đồng và **Yêu cầu ký** cần `CONTRACT_WRITE` (ADMIN, HR). **Đồng bộ** ký số cần `SIGNATURE_REQUEST` (ADMIN, HR). |
| **Mã nguồn** | `src/pages/ContractsPage.tsx`, `src/components/OperationScope.tsx` (ô chọn công ty/nhân viên), `src/api/operationsApi.ts` (`contractApi`, `storageApi`) |
| **Backend** | Module `contract` (HR-08..10) và `signature` (CO-26) — README từng module; `docs/api-reference.md` |

## 1. Mục đích
HR tạo **mẫu hợp đồng**, sinh **hợp đồng/phụ lục** dạng tệp Word (DOCX) cho từng nhân viên, tải bản tạo ra, gửi yêu cầu **ký số** và theo dõi hợp đồng sắp hết hạn. Nhân viên (quyền `CONTRACT_READ` phạm vi cá nhân) chỉ xem được hợp đồng của chính mình.

## 2. Nghiệp vụ và quy tắc

### Mẫu
- Mẫu được **đánh phiên bản theo (công ty, Mã mẫu)**. Bấm **Lưu mẫu** với một mã đã tồn tại không sửa mẫu cũ mà tạo **phiên bản mới** (v1, v2...); hợp đồng đã tạo luôn gắn với đúng phiên bản đã dùng. Muốn "sửa" mẫu: lưu lại cùng mã với nội dung mới.
- **Mã mẫu** chỉ gồm chữ HOA, số và dấu gạch dưới, dài 2–80 ký tự (ví dụ `HDLD_CHINH_THUC`); sai thì lỗi 400. **Nội dung mẫu** tối đa 100.000 ký tự.
- Có thể tải tệp **DOCX hoặc PDF** để trích xuất văn bản vào ô **Nội dung mẫu** bằng nút **Chọn tệp DOCX hoặc PDF**. Tệp tối đa 10 MB; định dạng phải hợp lệ. Đây chỉ là trích xuất văn bản thuần, không giữ bố cục/trình bày; PDF scan không có lớp văn bản cần OCR trước. Nội dung sau trích xuất có thể chỉnh sửa và cần kiểm tra lại trước khi lưu.
- Nội dung là văn bản nhiều dòng, chỉ được dùng các biến: `${employeeName}`, `${employeeCode}`, `${tenantName}`, `${effectiveFrom}`, `${effectiveTo}`, `${today}`. Biến lạ làm **tạo hợp đồng thất bại** ("Biến mẫu chưa được thay thế", 400): lỗi này chỉ xuất hiện lúc tạo hợp đồng chứ không lúc lưu mẫu (chưa xác minh backend có kiểm tra sớm hơn hay không).

### Hợp đồng và phụ lục
- Hợp đồng gồm **Loại** (Hợp đồng/Phụ lục), **Hiệu lực** (`từ → đến` hoặc "Không thời hạn"), **Trạng thái**, **Tệp**.
- Trạng thái: `DRAFT` (bản nháp, mới sinh), `PENDING_SIGNATURE` (đã gửi yêu cầu ký, chờ nhà cung cấp), `SIGNED` (đã ký), `CANCELLED` (có trong dữ liệu nhưng page chưa có thao tác nào tạo ra trạng thái này).
- **Ngày hết hạn** để trống = không thời hạn; nếu có thì không được trước **Ngày hiệu lực**, nếu không lỗi 400 "Ngày hết hạn trước ngày bắt đầu".
- **Phụ lục** = hợp đồng có chọn **Hợp đồng gốc (nếu là phụ lục)**. Chỉ tạo được phụ lục khi hợp đồng gốc **đã ký (SIGNED)** và thuộc cùng nhân viên; ngược lại lỗi 409 "Phụ lục cần hợp đồng đã ký của cùng nhân viên". Ô chọn hợp đồng gốc chỉ liệt kê hợp đồng loại Hợp đồng (không liệt kê phụ lục) của nhân viên đang chọn, kể cả bản chưa ký, nên có thể chọn nhầm bản chưa ký và nhận lỗi 409.
- Nhân viên phải thuộc đúng công ty đang thao tác, nếu không 403 "Nhân viên thuộc tenant khác".
- Tệp DOCX sinh ra được lưu riêng tư; **Bản tạo** / **Bản ký** mở bằng đường dẫn tải có chữ ký, hết hạn sau 5 phút. Xem tệp cần thêm quyền đọc kho tệp (`STORAGE_READ`); tạo hợp đồng cần `STORAGE_WRITE`. Thiếu quyền sẽ hiện lỗi 403.
- Mọi thao tác tạo mẫu, tạo hợp đồng, yêu cầu ký, ký xong đều ghi nhật ký kiểm toán.

### Cảnh báo sắp hết hạn
- Mỗi ngày lúc **06:00 giờ Việt Nam**, hệ thống quét các hợp đồng **đã ký (SIGNED)** có ngày hết hạn trong khoảng từ hôm nay đến `hôm nay + N ngày`, rồi tạo một cảnh báo cho mỗi cặp (hợp đồng, ngày hết hạn). N là cài đặt công ty `contract.expiry.warning_days` (mặc định **30**, cho phép 0–3650; giá trị ngoài khoảng thì công ty đó bị bỏ qua).
- Hợp đồng chưa ký, hợp đồng không thời hạn thì không có cảnh báo. Cảnh báo chỉ hiện trong tab **Sắp hết hạn** (tab đầu tiên của page, luôn hiện với người vào được page vì page đã yêu cầu `CONTRACT_READ`; nhãn kèm số cảnh báo, ví dụ "Sắp hết hạn (3)"); hệ thống **không gửi email** hay thông báo đẩy (chưa cấu hình).
- Cảnh báo không tự biến mất khi hợp đồng được gia hạn; xử lý hợp đồng mới/phụ lục là việc của HR.

### Ký số
- Ký số **cần adapter nhà cung cấp CA** (chọn bằng biến môi trường `SIGNATURE_PROVIDER` và bean adapter tương ứng). Hiện **chưa có adapter CA sản xuất** vì chưa chốt nhà cung cấp. Khi chưa cấu hình: **Yêu cầu ký** trả **503** "Chưa cấu hình nhà cung cấp ký số", giao dịch bị hủy và **hợp đồng giữ nguyên trạng thái `DRAFT`**; hệ thống không bao giờ tạo chữ ký giả hay đánh dấu đã ký.
- Chỉ hợp đồng `DRAFT` mới gửi yêu cầu ký được; trạng thái khác: 409 "Hợp đồng không ở trạng thái bản nháp". Một tài liệu chỉ có một yêu cầu ký `PENDING` tại một thời điểm.
- Sau khi gửi thành công, hợp đồng chuyển `PENDING_SIGNATURE`. Nhà cung cấp ký xong thì bấm **Đồng bộ** để hệ thống hỏi kết quả; adapter phải xác minh chữ ký, kết quả phải là PDF hợp lệ (tối đa 20 MB), rồi hợp đồng sang `SIGNED` và xuất hiện **Bản ký**. **Đồng bộ** an toàn khi bấm nhiều lần (yêu cầu đã hoàn tất thì chỉ trả lại kết quả). Chưa xong thì không đổi gì.
- **Không có nút đánh dấu "đã ký" thủ công** — cố ý, vì giá trị pháp lý.
- Người ký chọn từ danh sách nhân viên theo **mã · họ tên** (gõ để tìm); hệ thống tự đổi sang tài khoản đăng nhập của nhân viên đó. Nhân viên chưa có tài khoản đang hoạt động thì báo "Chưa có tài khoản đăng nhập: <mã · họ tên>" và không gửi yêu cầu.

## 3. Hướng dẫn sử dụng

### 3.1. Chọn phạm vi làm việc
1. Ở **Công ty đang thao tác** (ô chọn ở đầu thanh menu bên trái, chỉ hiện khi hệ thống có hơn một công ty) chọn công ty (nếu chỉ có một công ty sẽ tự chọn; nếu tài khoản chưa có công ty khả dụng thì ô chọn bị khóa và hiện thông báo, cần liên hệ quản trị viên).
2. Ở **Nhân viên** chọn nhân viên (tài khoản của nhân viên thường tự chọn chính họ). Chưa chọn công ty: hiện "Chọn công ty để xem hợp đồng." Chưa chọn nhân viên: tab **Hợp đồng** hiện "Chọn nhân viên để xem hồ sơ."

### 3.2. Tạo mẫu hợp đồng
1. Mở tab **Mẫu**.
2. Nhập **Mã mẫu**, **Tên mẫu**. Có thể bấm **Chọn tệp DOCX hoặc PDF** để trích xuất nội dung vào ô **Nội dung mẫu**, hoặc nhập/dán nội dung trực tiếp.
3. Kiểm tra và chỉnh sửa **Nội dung mẫu** (dùng các biến `${...}` ở mục 2), sau đó bấm **Lưu mẫu**.
4. Thành công: "Đã tạo phiên bản mẫu". Bảng bên dưới liệt kê **Mã**, **Tên**, **Phiên bản**.

### 3.3. Tạo hợp đồng hoặc phụ lục
1. Chọn nhân viên (mục 3.1), mở tab **Hợp đồng**.
2. Ở **Mẫu hợp đồng** chọn mẫu (hiện `mã · tên v<phiên bản>`), chọn **Ngày hiệu lực**, tùy chọn **Ngày hết hạn**.
3. Nếu là phụ lục, chọn **Hợp đồng gốc (nếu là phụ lục)** là một hợp đồng đã ký.
4. Bấm **Tạo hồ sơ** ("Đã tạo hợp đồng"). Dòng mới xuất hiện với trạng thái `DRAFT`; bấm **Bản tạo** để tải DOCX kiểm tra nội dung.

### 3.4. Yêu cầu ký và đồng bộ kết quả
1. Ở dòng hợp đồng `DRAFT` bấm **Yêu cầu ký**, chọn **Người ký** (nhân viên theo mã hoặc tên) rồi bấm **Gửi yêu cầu** ("Đã gửi yêu cầu ký"). Nếu báo 503 nghĩa là chưa cấu hình nhà cung cấp ký số (xem mục 2): liên hệ quản trị hệ thống; hợp đồng vẫn là `DRAFT`.
2. Khi đã có yêu cầu ký, cột **Ký số** đổi thành nút **Đồng bộ**. Bấm để lấy kết quả mới nhất ("Đã đồng bộ trạng thái ký"); nếu ký xong sẽ có thêm nút **Bản ký**.

### 3.5. Theo dõi hợp đồng sắp hết hạn
1. Sau khi chọn công ty, tab **Sắp hết hạn** là tab đầu tiên (nhãn kèm số cảnh báo nếu có). Tab không phụ thuộc ô **Nhân viên**: liệt kê cảnh báo của cả công ty.
2. Bảng có các cột **Nhân viên** (mã · họ tên), **Loại** (Hợp đồng/Phụ lục), **Ngày đến hạn** và **Còn lại**, sắp theo ngày đến hạn tăng dần. Cột **Còn lại** hiện số ngày, màu cam khi còn 14 ngày trở xuống; đã quá hạn thì hiện thẻ đỏ "Quá hạn N ngày". Không có cảnh báo nào: "Không có hợp đồng nào sắp hết hạn".
3. Chọn nhân viên đó ở ô **Nhân viên**, mở tab **Hợp đồng** để xử lý gia hạn/phụ lục.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Hợp đồng & phụ lục**, **Hợp đồng và Mẫu**, **Theo dõi hợp đồng**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| 503 "Chưa cấu hình nhà cung cấp ký số" | Chưa có adapter CA / `SIGNATURE_PROVIDER` | Liên hệ quản trị; hợp đồng vẫn `DRAFT` |
| 409 "Phụ lục cần hợp đồng đã ký của cùng nhân viên" | Hợp đồng gốc chưa `SIGNED` hoặc của người khác | Chọn hợp đồng đã ký |
| 409 "Hợp đồng không ở trạng thái bản nháp" | Đã gửi ký hoặc đã ký | Dùng **Đồng bộ** thay vì gửi lại |
| 400 "Ngày hết hạn trước ngày bắt đầu" | Sai thứ tự ngày | Sửa ngày |
| 400 "Biến mẫu chưa được thay thế" | Mẫu chứa biến không hỗ trợ | Lưu lại mẫu mới (phiên bản mới) với biến hợp lệ |
| 404 "Không tìm thấy mẫu hợp đồng" | Mẫu không thuộc công ty này | Chọn lại mẫu |
| 403 khi bấm **Bản tạo** / **Bản ký** | Thiếu `STORAGE_READ` hoặc không có quyền với tệp | Xin cấp quyền |
| Tab **Sắp hết hạn** trống | Không có hợp đồng đã ký nào trong ngưỡng cảnh báo, hoặc job 06:00 chưa chạy | Kiểm tra `contract.expiry.warning_days` và trạng thái hợp đồng |
| Trạng thái `PENDING_SIGNATURE` kéo dài | Chưa đồng bộ hoặc người ký chưa ký | Bấm **Đồng bộ** |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Xem danh sách mẫu | `GET /contracts/tenants/{tenantId}/templates` |
| Lưu mẫu | `POST /contracts/tenants/{tenantId}/templates` |
| Trích xuất nội dung từ tệp mẫu | `POST /contracts/tenants/{tenantId}/templates/parse` (multipart field `file`; DOCX/PDF tối đa 10 MB) |
| Xem hợp đồng của nhân viên | `GET /contracts/tenants/{tenantId}/documents?employeeId=` |
| Tạo hồ sơ | `POST /contracts/tenants/{tenantId}/documents` |
| Sắp hết hạn | `GET /contracts/tenants/{tenantId}/expiry-alerts` |
| Yêu cầu ký / Gửi yêu cầu | `POST /contracts/tenants/{tenantId}/documents/{id}/signature-requests` |
| Đồng bộ | `POST /signatures/tenants/{tenantId}/requests/{id}/poll` |
| Bản tạo / Bản ký | `GET /storage/files/{fileId}/signed-url?ttlMinutes=5` |

## 6. Giới hạn đã biết
- Ký số chưa dùng được trên môi trường chưa cài adapter CA; không có thao tác ký thủ công hay hủy yêu cầu ký.
- Page không có thao tác sửa, hủy (`CANCELLED`), xóa hợp đồng hay xem chi tiết một hợp đồng; hợp đồng sai chỉ có thể được thay bằng hợp đồng mới.
- Tab **Sắp hết hạn** chưa có liên kết nhảy thẳng tới hợp đồng (phải chọn nhân viên rồi mở tab **Hợp đồng**); tên nhân viên được tải thêm cho từng dòng nên có thể hiện "…" trong giây lát; không có email nhắc tự động.
- Ô **Hợp đồng gốc** hiện ngày hiệu lực và 8 ký tự đầu mã.
- Thời hạn cảnh báo (`contract.expiry.warning_days`) là cài đặt công ty; chưa xác minh nó có chỉnh được từ page Cài đặt hay chỉ qua API cài đặt.
- Không hỗ trợ mẫu có định dạng Word phức tạp: mẫu chỉ là văn bản nhiều dòng với các biến liệt kê.
- Trích xuất PDF không thực hiện OCR; tệp scan không có lớp văn bản sẽ báo lỗi hướng dẫn nhận dạng OCR trước khi tải lên.
- Chưa xác minh trường hợp nhân viên thường (chỉ `CONTRACT_READ`) mở tab **Sắp hết hạn**: backend yêu cầu phạm vi COMPANY nên có thể báo 403.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-17 | Yêu cầu ký: chọn người ký theo mã nhân viên thay vì nhập UUID tài khoản | — |
| 2026-10-17 | Hiển thị nhãn tiếng Việt thay cho mã trạng thái/loại thô (`src/constants/labels.ts`) | — |
| 2026-10-17 | Ô chọn công ty không còn ô nhập UUID dự phòng; Trạng thái hiện nhãn tiếng Việt | — |
| 2026-10-23 | Ô chọn công ty chuyển lên thanh trên cùng dùng chung cho mọi trang | |
| 2026-10-24 | Thêm tải DOCX/PDF để trích xuất văn bản mẫu, giới hạn 10 MB | — |
| 2026-10-26 | Cập nhật cho khớp giao diện: ô **Công ty đang thao tác** nằm ở đầu thanh menu bên trái | |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
| 2026-12-09 | Tab **Sắp hết hạn** vẫn còn (tab đầu tiên, luôn hiện với `CONTRACT_READ`): cập nhật 3.5 và mục 6 theo các cột hiện tại (Nhân viên, Loại, Ngày đến hạn, Còn lại) | |
