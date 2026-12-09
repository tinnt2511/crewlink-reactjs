# Chấm công & lịch ca

| | |
|---|---|
| **Đường dẫn** | `/attendance` |
| **Menu** | Chấm công & phép › Chấm công |
| **Quyền cần có** | `ATTENDANCE_READ` để vào page (mặc định: ADMIN, HR, MANAGER, EMPLOYEE). Từng tab/nút cần thêm quyền riêng, xem mục 2 |
| **Mã nguồn** | `src/pages/AttendancePage.tsx` (+ `FraudSuspectTab.tsx`, `ManualPunchTab.tsx`, `SiteChannelsTab.tsx`, `QrPunchForm.tsx`; tab Công ngày, Duyệt công, Chốt công là component nội bộ của file page) |
| **Backend** | Module `attendance` — `src/main/java/vn/crewlink/attendance/README.md`, `docs/api-reference.md` mục "Attendance và leave" |

> **Đang tắt tạm thời (chưa có thiết bị đầu vào):** form **Chấm công QR** (quét bằng camera) ở tab Điểm danh và phần **Kiosk QR** ở tab "Wifi chấm công" bị ẩn. Trước mắt chấm công được nhập tay ở tab **Nhập tay chấm công** (HR, quyền `ATTENDANCE_ADJUST`). Bật lại bằng cờ build `VITE_FEATURE_QR_SCAN=true` / `VITE_FEATURE_KIOSK_QR=true` (xem `src/config/features.ts`). Các mục mô tả QR/kiosk bên dưới chỉ áp dụng khi cờ được bật.

## 1. Mục đích
Page gom toàn bộ nghiệp vụ thời gian làm việc của một công ty: định nghĩa ca và phân ca, ghi nhận lượt chấm công (web, QR kiosk), HR nhập/sửa/hủy log tay, xem công ngày do hệ thống tự tính, xử lý bất thường, giải trình quên chấm, xác nhận bảng công theo đơn vị (tổ trưởng → quản lý), khiếu nại công và cuối cùng là HR chốt bảng công tháng để chuyển sang tính lương. Nhân viên dùng để chấm công, giải trình và khiếu nại; tổ trưởng/quản lý dùng để xác nhận; HR dùng để cấu hình, điều chỉnh và chốt.

Công ty lấy từ ô **Công ty đang thao tác** ở đầu thanh menu bên trái (chỉ hiện khi có hơn một công ty; nếu chỉ có một công ty thì tự dùng công ty đó); chưa có công ty nào được chọn thì page chỉ hiện thông báo "Chọn công ty để xem dữ liệu chấm công.". Các tab được gom thành ba cụm theo việc: **Của tôi** (Điểm danh, Lịch ca, Giải trình), **Quản lý** (Duyệt công, Công ngày, Chốt công) và **Cấu hình** (Mẫu ca, Wifi/Kiosk, Nhập tay chấm công); chỉ hiện cụm có ít nhất một tab được phép, còn hai tab **Tín hiệu bất thường** và **Nghi vấn chấm hộ** (cần `ATTENDANCE_AUDIT`) nằm ngoài các cụm. Thanh lọc ở đầu page áp dụng cho nhiều tab: **Nhân viên**, **Từ ngày**, **Đến ngày** (mặc định từ mùng 1 tháng hiện tại đến hôm nay).

## 2. Nghiệp vụ và quy tắc

### 2.1. Ca, lịch ca (tab "Mẫu ca", "Lịch ca")
- Cấu hình ca/lịch cần `ATTENDANCE_CONFIGURE` (ADMIN, HR); không có quyền thì form ẩn, chỉ xem. Mỗi nhân viên chỉ có một ca trong một ngày (unique theo nhân viên + ngày); phân trùng ngày bị từ chối 409.
- Mẫu ca có **Loại** `Cố định` hoặc `Luân phiên`. Lịch cố định nhận một mẫu; lịch luân phiên nhận chu kỳ nhiều mẫu. Mỗi lần phân ca sinh tối đa 31 ngày.
- **Nghỉ giữa ca (phút)** 0–240 và **Cho phép muộn/sớm (phút)** 0–120 (mặc định 0). Giờ nghỉ được đặt cố định ở giữa ca. Vào/ra trong ngưỡng cho phép coi là đúng giờ; vượt ngưỡng thì tính toàn bộ số phút muộn/sớm (không chỉ phần vượt).
- Công trình của lịch lấy từ điều động hiệu lực đúng ngày đó, không do người dùng nhập.

### 2.2. Chấm công (tab "Điểm danh")
- Nút **Chấm công** (chấm trên web) hiện khi tài khoản có `ATTENDANCE_PUNCH` **và** gắn với một nhân viên, hoặc có `ATTENDANCE_ADJUST` (để chấm hộ). Chấm công trên web **không kiểm tra khoảng cách tới công trình**, không cần cho phép định vị của trình duyệt; công trình tự lấy theo điều động đang hiệu lực của nhân viên. Thời điểm do server lấy; người thao tác luôn được ghi vào cột **Người chấm**. Ô "Chấm công bằng mã QR của kiosk" vẫn chỉ hiện khi bật cờ QR và tài khoản có `ATTENDANCE_PUNCH`.
- **Chấm hộ**: người có `ATTENDANCE_ADJUST` trong phạm vi công ty chọn nhân viên ở ô **Chấm công cho** (để trống là chấm cho chính mình). Dòng chấm hộ hiện tên người thao tác ở cột **Người chấm**; chấm cho nhân viên thuộc công ty khác hoặc thiếu quyền thì bị từ chối (403).
- GPS (kênh dành cho ứng dụng di động, không dùng trên web): công trình phải là nơi nhân viên đang được điều động, đang ACTIVE, và vị trí phải nằm trong bán kính geofence. Công trình chưa cấu hình geofence → 409; ngoài phạm vi → 403.
- QR: dán/quét mã `v1.…` đang hiển thị trên kiosk. Mã đổi mỗi 30 giây, server nhận mã của cửa sổ hiện tại và liền trước (tối đa khoảng 60 giây) — quá hạn thì phải quét lại. Nút "Quét bằng camera" chỉ hiện nếu trình duyệt hỗ trợ Barcode Detection API (Chrome/Android); nếu không thì dán mã. QR không gắn với người quét: ai chụp màn hình gửi người khác trong vòng 60 giây vẫn dùng được, nhưng vẫn phải khớp công trình điều động của người chấm.
- Chấm bằng Wifi (BSSID) chỉ có ở ứng dụng điện thoại (API có, giao diện web không có vì trình duyệt không đọc được BSSID).
- Mọi nguồn: mã sự kiện idempotent (gửi lại không tạo log trùng), chỉ nhận log trong 7 ngày quá khứ và tối đa 5 phút tương lai, không ghi vào tháng đã chốt.
- Bảng "Lượt chấm công" cần chọn **Nhân viên**; hiện thời gian, chiều (Vào/Ra), nguồn (Chấm trên web, Mã QR, Wifi, Máy chấm công, Nhập tay…), tên công trình và **Người chấm** (Tự chấm, tên người chấm hộ, hoặc Thiết bị / hệ thống).

### 2.3. Công ngày và bất thường (tab "Công ngày")
- **Công ngày là dữ liệu dẫn xuất**, không có chỗ sửa trực tiếp: tự tính từ ca + log + đơn nghỉ/OT đã duyệt + ngày lễ. Muốn đổi kết quả phải sửa nguyên nhân (log tay, giải trình, lịch ca, đơn) rồi tính lại. Hệ thống tự tính lại ngày D−1..D+1 khi có log mới, khi đơn nghỉ được duyệt/từ chối, khi duyệt giải trình hoặc tạo lịch.
- Nút "Tính lại khoảng đã chọn" (`ATTENDANCE_CONFIGURE`): tính lại tối đa 62 ngày; ngày thuộc tháng đã chốt bị bỏ qua và được báo "bỏ qua N ngày đã chốt". Dùng khi đổi ngày lễ trong danh mục (hệ thống không tự tính lại).
- Ký hiệu cột **Công**: `X` ≥ 90% giờ ca (1 công); `X/2` ≥ 50% (0,5 công); `V` thấp hơn (kèm bất thường "Thiếu giờ làm"); nghỉ đã duyệt `P` (phép năm), `CĐ` (chế độ), `CT` (công tác) tính 1 công nếu là ngày làm việc theo lịch; `KL` không lương; `L` ngày lễ; `OFF` nghỉ tuần.
- Gán log vào ngày: cửa sổ từ 4 giờ trước giờ bắt đầu ca đến 6 giờ sau giờ kết thúc ca; ca qua đêm tính về ngày bắt đầu. Log ngoài mọi cửa sổ không được tính — cần HR nhập log tay hoặc nhân viên giải trình.
- **OT** chỉ được tính tối đa bằng số phút trong đơn "Tăng ca" đã duyệt, chia ba nhóm thường/nghỉ/lễ (cột "OT (thường / nghỉ / lễ)"). Làm thêm từ 30 phút trở lên mà không có đơn → bất thường "Làm thêm không có đơn" và không được tính.
- **Làm đêm** (cột "Đêm") là số phút có mặt trong 22:00–06:00, kể cả trong giờ ca.
- Bất thường hiển thị: "Thiếu giờ vào", "Thiếu giờ ra", "Vắng không phép", "Làm thêm không có đơn", "Thiếu giờ làm". Ca đang diễn ra (chưa quá giờ kết thúc + 2 giờ) ở trạng thái chờ, chưa báo bất thường. Bất thường tự hết khi nguyên nhân được xử lý và công được tính lại.
- Khối "Bất thường cần xử lý" (toàn công ty) chỉ hiện với người có `ATTENDANCE_CONFIGURE` hoặc `ATTENDANCE_CLOSE`.

### 2.4. Điều chỉnh log tay (tab "Nhập tay chấm công", cần `ATTENDANCE_ADJUST`: ADMIN, HR)
- Nguyên tắc **log thô bất biến, chỉ ghi thêm (append-only)**: không bao giờ sửa/xóa log gốc. "Nhập log" tạo log mới nguồn `MANUAL`; "Hủy" tạo bản ghi hủy riêng (log gốc còn nguyên nhưng bị loại khỏi mọi phép tính, danh sách, báo cáo); "Sửa" = hủy log gốc + tạo log MANUAL thay thế trong một lần. Log đã hủy không hủy lại được (409); máy chấm công gửi lại log cũ vẫn trùng mã nên không "sống lại".
- **Lý do bắt buộc**, 5–500 ký tự, cho cả nhập, sửa, hủy. Vi phạm → form báo "Tối thiểu 5 ký tự" hoặc backend trả 400.
- Hệ thống vẫn kiểm: nhân viên đang hoạt động trong công ty, không ở tương lai (quá 5 phút), không trước ngày vào làm, không lùi quá 366 ngày, tháng chưa chốt. Log tay bỏ qua kiểm geofence/điều động và giới hạn 7 ngày của chấm công thường.
- Sau mỗi thao tác công ngày được tính lại ngay, thao tác được ghi audit (lý do nằm ở bảng "Lịch sử điều chỉnh", không nằm trong audit) và nhân viên nhận thông báo "bảng công được điều chỉnh" (không kèm lý do/giờ).
- Không có bước duyệt hai người: HR tự chịu trách nhiệm, kiểm soát bằng lý do + audit + thông báo. Điều chỉnh làm đổi mã băm dữ liệu, nên nếu bảng công đã được tổ trưởng xác nhận thì quản lý/chốt tháng sẽ bị từ chối 409 cho tới khi tổ trưởng xác nhận lại (hệ thống chưa tự trả về).
- Người có `GRAPH_LINEAGE_QUERY` thấy thêm cảnh báo **ảnh hưởng tới kỳ lương** ngay sau khi nhập, sửa hoặc hủy log (ngày đó đã nằm trong kỳ lương đã khóa nào, ảnh hưởng bao nhiêu dòng lương), và nút **Kiểm tra** ở bảng "Lịch sử điều chỉnh". Kỳ đã khóa không tự tính lại.

### 2.4b. Tín hiệu bất thường (tab "Tín hiệu bất thường", cần `ATTENDANCE_AUDIT`: ADMIN, HR)
Liệt kê trong khoảng ngày đang chọn (tối đa 32 ngày): nhiều nhân viên chấm GPS trong 2 phút với tọa độ trùng khít (thường là cùng một máy hoặc vị trí giả), và một người chấm ở hai công trình cách nhau chưa tới số phút đã chọn. Chỉ là tín hiệu để hỏi lại, không phải kết luận. Không hiện tọa độ. Chưa phát hiện được chấm hộ bằng máy khác nhau hay chung thiết bị vì hệ thống cố ý không lưu định danh thiết bị.

### 2.4c. Nghi vấn chấm hộ (tab "Nghi vấn chấm hộ", cần `ATTENDANCE_AUDIT`: ADMIN, HR)
Kết quả phân tích đồ thị chạy mỗi đêm lúc 03:00 trên 7 ngày gần nhất, dựa vào mã thiết bị mà ứng dụng gửi kèm khi chấm công. Ba loại: **Thiết bị dùng chung** (một thiết bị có hơn một nhân viên chấm), **Cặp chấm hộ** (hai người chấm cùng thiết bị cách nhau dưới 60 giây, từ 3 lần trở lên) và **Cụm chấm hộ** (từ 3 người nối với nhau qua các cặp). Mỗi dòng có **điểm rủi ro** (cụm = số người × số lần) và mục giải thích khi mở dòng: thiết bị (chỉ hiện 8 ký tự đầu), thời điểm, độ lệch giây, số lần. Mặc định lọc **Chờ xử lý**.
- **Đã xử lý** / **Bỏ qua** kèm ghi chú (tối đa 500 ký tự); nghi vấn đã đóng không tự mở lại ở lần phân tích sau và không đổi lại được.
- Nút **Chạy phân tích ngay** (thêm quyền `GRAPH_FRAUD_DETECT`: ADMIN, HR) chạy ngoài lịch đêm cho công ty đang chọn.
- Chỉ là tín hiệu để hỏi lại, không phải kết luận: người nhà dùng chung điện thoại hay đổi máy cũng bị báo. Mã thiết bị do ứng dụng khai báo nên có thể bị làm giả; log từ web cũ, máy chấm công, Excel không có mã thiết bị nên không vào phân tích.

### 2.5. Giải trình quên chấm (tab "Giải trình")
- Nhân viên (`ATTENDANCE_PUNCH`) chọn **Ngày**, nhập **Lý do**, bấm "Gửi duyệt". Đơn đi qua luồng duyệt loại hồ sơ "Giải trình công" (`ATTENDANCE_EXPLANATION`) — xem wiki `workflow`. **Công ty chưa kích hoạt luồng này → 409, đơn không được lưu.** Việc duyệt thực hiện ở page Phê duyệt, không ở tab này; tab chỉ liệt kê (cột Nhân viên, Ngày, Lý do, Trạng thái).
- Giải trình được duyệt ghi nhận đủ công cho ngày đó và kích hoạt tính lại; bị từ chối thì ngày vẫn là bất thường.

### 2.6. Wifi và Kiosk QR (tab "Wifi chấm công (kèm Kiosk QR khi bật cờ)", cần `ATTENDANCE_CONFIGURE`)
- **Wifi**: chọn công trình rồi "Thêm Wifi" với **BSSID** đúng dạng `AA:BB:CC:00:11:22` (có thể phân cách bằng `-`), **SSID** tùy chọn. BSSID được chuẩn hóa chữ thường và là duy nhất trong công ty (suy ra công trình). Xóa Wifi → nhân viên không chấm công bằng Wifi đó nữa. BSSID do app khai báo nên chỉ là bằng chứng yếu; nên dùng kèm GPS/QR ở công trình rủi ro cao.
- **Kiosk QR**: "Tạo kiosk" (Tên kiosk + Công trình) → hiện **key chỉ một lần** (hộp "Key kiosk — chỉ hiển thị một lần"; hệ thống chỉ lưu bản băm, mất key thì dùng "Xoay key"). Mở địa chỉ web của hệ thống kèm đường dẫn kiosk (xem wiki `kiosk`) trên máy tính bảng ở cổng, nhập key một lần; trang tự làm mới mã QR đổi mỗi 30 giây và không cần đăng nhập. "Xoay key" làm key cũ và mọi mã đang hiển thị mất hiệu lực ngay. Công tắc "Bật" tắt kiosk: kiosk tắt bị từ chối như mã sai. Cột "Kết nối" cho biết "Đang hiển thị" / lần cuối / "Chưa kết nối".

### 2.7. Duyệt công — tổ trưởng → quản lý → HR chốt (tab "Duyệt công")
- Chọn kỳ bằng ô tháng (mặc định tháng trước). Mỗi **đơn vị tổ chức × tháng** có một bản xác nhận với trạng thái: `Chờ tổ trưởng` → `Chờ quản lý` → `Đã đủ hai cấp`.
- **Ai được xác nhận do cây tổ chức quyết định, không do role**: tổ trưởng là người đứng đầu (trưởng) đơn vị tại cuối kỳ; quản lý là trưởng của một đơn vị cấp trên (đi ngược tối đa 20 cấp). `ATTENDANCE_CONFIRM` chỉ là cổng vào. Nút "Xác nhận (tổ trưởng)" / "Xác nhận (quản lý)" chỉ hiện khi backend báo bạn đủ điều kiện (`canTeamConfirm`/`canManagerConfirm`).
- **HR (`ATTENDANCE_CONFIGURE`) xác nhận thay** được ở cả hai cấp nhưng **bắt buộc điền lý do xác nhận thay** (dùng khi đơn vị chưa có trưởng); được lưu và ghi audit.
- **Tách nhiệm vụ**: người xác nhận cấp quản lý không được trùng người đã xác nhận cấp tổ trưởng (so theo tài khoản) — vi phạm bị từ chối.
- Tổ trưởng chỉ xác nhận được khi đơn vị **không còn ngày công bất thường và không còn khiếu nại mở**; xác nhận cấp 1 mở **hạn khiếu nại** (cấu hình `attendance.confirmation.dispute_hours`, mặc định 24 giờ, 0 = không chờ; hiển thị ở cột "Hạn khiếu nại"). Quản lý bị chặn trong hạn khiếu nại và khi còn khiếu nại mở.
- Mỗi xác nhận lưu **mã băm SHA-256** của công ngày các thành viên. Nếu dữ liệu đổi sau xác nhận (log, đơn, lịch…) thì xác nhận cấp quản lý bị từ chối 409 và phải trả về để xác nhận lại. Thành viên đơn vị là người có điều động giao với tháng, tính công theo đúng khoảng điều động.
- "Trả về" (kèm **Lý do trả về** bắt buộc) đưa bản xác nhận về `Chờ tổ trưởng`; hiện ở mọi trạng thái trừ `Chờ tổ trưởng`. Chỉ thao tác với tháng đã kết thúc và chưa chốt.
- **Khiếu nại công**: nhân viên (`ATTENDANCE_PUNCH`, có `employeeId`) nhập **Ngày công** + **Lý do** → "Gửi khiếu nại". Chỉ gửi được khi bảng công chưa được quản lý xác nhận và chưa quá hạn khiếu nại; mỗi ngày một khiếu nại mở. Trưởng đơn vị, quản lý cấp trên hoặc HR bấm "Xử lý": **Chấp nhận** (hủy xác nhận hiện có, HR phải chỉnh dữ liệu nguyên nhân rồi xác nhận lại) hoặc **Từ chối** (dữ liệu đúng), kèm **Phản hồi cho nhân viên** bắt buộc. Hệ thống không tự sửa công.
- Nút "Xem bảng công" mở ngăn kéo bảng công ngày của cả đơn vị.
- Bước bắt buộc khi chốt: nếu công ty bật `attendance.confirmation.required` (mặc định tắt) thì chốt tháng yêu cầu mọi đơn vị có công ngày ở `Đã đủ hai cấp` và mã băm khớp; không thì 409.

### 2.8. Chốt tháng (tab "Chốt công", cần `ATTENDANCE_CLOSE`: ADMIN, HR)
- "Chốt tháng" chỉ cho **tháng đã kết thúc** và không còn giải trình đang chờ duyệt; cặp vào/ra thiếu phải có giải trình đã duyệt. Vi phạm → lỗi (409) hiển thị nguyên văn từ backend. Lưu ý ô chọn tháng mặc định là tháng hiện tại, chưa kết thúc nên sẽ bị từ chối — chọn tháng trước.
- Khi chốt, hệ thống tính lại cả tháng rồi **đóng băng** bảng tổng hợp theo nhân viên (phút làm, ngày có mặt, ngày giải trình, phút muộn/sớm/đêm/OT, ngày phép có lương, ngày vắng) — module lương đọc từ đây. Sau chốt, mọi log/lịch/giải trình/điều chỉnh của tháng đó bị chặn. Không có thao tác mở lại tháng trên giao diện.

**Phạm vi dữ liệu**: xem lượt chấm, lịch ca, công ngày, bất thường, giải trình và dòng bảng công tháng theo phạm vi của tài khoản: toàn công ty (COMPANY), chính mình (SELF) hoặc nhân viên thuộc cây đơn vị mình quản lý (kể cả người được điều chuyển tạm trong đúng khoảng ngày). Cấu hình ca, chốt tháng và nhập log tay vẫn cần phạm vi toàn công ty. Khi không xác định được cây quản lý (Neo4j lỗi) hệ thống trả 503 thay vì mở rộng quyền.

## 3. Hướng dẫn sử dụng

### 3.1. Nhân viên chấm công
1. Vào **Chấm công** (chọn công ty ở thanh menu bên trái nếu có nhiều công ty), chọn chính mình ở **Nhân viên**.
2. Tab **Điểm danh**: chọn chiều `Vào`/`Ra`, bấm **Chấm công**. Muốn chấm hộ thì chọn nhân viên ở ô **Chấm công cho** trước (cần `ATTENDANCE_ADJUST`).
3. Hoặc dán/quét mã ở kiosk vào ô "Quét hoặc dán mã QR (v1.…)", chọn chiều, bấm **Chấm công QR**.
4. Quên chấm: sang tab **Giải trình** → chọn **Ngày**, nhập **Lý do** → **Gửi duyệt**.
5. Thấy công sai: tab **Duyệt công** › khối "Khiếu nại công" → **Gửi khiếu nại**.

### 3.2. HR nhập log tay
1. Chọn **Nhân viên** và khoảng ngày ở thanh trên → tab **Nhập tay chấm công**.
2. Ở "Nhập log tay": chọn **Chiều**, **Thời điểm**, nhập **Lý do** (≥ 5 ký tự) → **Nhập log**.
3. Muốn sửa/hủy một log: bấm **Sửa** hoặc **Hủy** ở dòng log, nhập lý do, xác nhận. Kiểm tra lại ở "Lịch sử điều chỉnh".

### 3.3. Phân ca
1. Tab **Mẫu ca**: nhập **Mã**, **Tên**, **Loại**, **Bắt đầu**, **Kết thúc**, nghỉ giữa ca, ngưỡng cho phép → **Tạo ca**.
2. Chọn **Nhân viên** → tab **Lịch ca**: chọn **Khoảng ngày** và **Ca luân phiên** → **Phân ca**.

### 3.4. Duyệt và chốt công cuối tháng
1. Tab **Công ngày**: xử lý hết bất thường (nhập log tay, duyệt giải trình), bấm **Tính lại khoảng đã chọn** nếu cần.
2. Tab **Duyệt công**: tổ trưởng bấm **Xác nhận (tổ trưởng)**; chờ hết hạn khiếu nại; quản lý bấm **Xác nhận (quản lý)**.
3. HR vào tab **Chốt công**, chọn tháng, bấm **Xem bảng công** để kiểm tra, rồi **Chốt tháng**.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Chấm công & lịch ca**, **Ba cụm tab**, **Quy trình cuối tháng**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Chọn công ty để xem dữ liệu chấm công." | Chưa chọn công ty | Chọn ở ô **Công ty đang thao tác** trên thanh menu bên trái |
| Không thấy khối chấm công | Thiếu `ATTENDANCE_PUNCH` (và `ATTENDANCE_ADJUST` để chấm hộ), hoặc tài khoản không gắn nhân viên | Dùng tài khoản nhân viên, nhờ quản trị cấp quyền |
| Chấm công lỗi "chưa được điều động" / "Không đúng công trình điều động hiệu lực" | Nhân viên chưa có điều động hiệu lực tới công trình | HR điều động nhân viên ở page Điều động Công tác |
| Mã QR báo hết hạn | Mã đổi mỗi 30 giây | Quét lại mã đang hiển thị |
| Gửi giải trình lỗi 409 | Công ty chưa có luồng duyệt `ATTENDANCE_EXPLANATION` đang hiệu lực | Cấu hình ở page Phê duyệt |
| Không xác nhận được bảng công | Còn bất thường hoặc khiếu nại mở; hoặc đang trong hạn khiếu nại (cấp quản lý) | Xử lý bất thường/khiếu nại, chờ hết hạn |
| Xác nhận cấp quản lý 409 | Dữ liệu công đổi sau xác nhận cấp tổ trưởng | Trả về để tổ trưởng xác nhận lại |
| Chốt tháng báo lỗi | Tháng chưa kết thúc, còn giải trình chờ, thiếu giải trình cho cặp vào/ra thiếu, hoặc chưa đủ xác nhận khi bật bắt buộc | Xử lý theo nội dung lỗi rồi chốt lại |
| Thao tác bị chặn trên tháng cũ | Tháng đã chốt | Không thao tác lại được |
| 503 "Chưa xác định được phạm vi nhân viên bạn quản lý..." | Dịch vụ sơ đồ tổ chức (Neo4j) tạm thời không khả dụng nên hệ thống không xác định được phạm vi xem; hệ thống từ chối thay vì cấp quyền rộng hơn | Thử lại sau; báo quản trị nếu kéo dài |

## 5. API liên quan
| Hành động trên giao diện | Endpoint (tiền tố `/api/attendance/tenants/{tenantId}`) |
|---|---|
| Danh sách / tạo mẫu ca | `GET/POST /shifts` |
| Xem / phân ca | `GET/POST /schedules` |
| Xem lượt chấm công | `GET /punches` |
| Chấm công trên web (tự chấm / chấm hộ) | `POST /punches/web` |
| Chấm công GPS (ứng dụng di động) | `POST /punches/gps` |
| Chấm công QR | `POST /punches/qr` |
| Nhập log tay / Sửa / Hủy / Lịch sử điều chỉnh | `POST /punches/manual`, `POST /punches/{id}/correct`, `POST /punches/{id}/void`, `GET /punch-adjustments` |
| Wifi công trình | `GET/POST /worksites/{siteId}/wifi`, `DELETE /wifi/{id}` |
| Kiosk | `GET/POST /kiosks`, `PUT /kiosks/{id}`, `POST /kiosks/{id}/rotate-key`; màn kiosk dùng `GET /api/kiosk/qr` (header `X-Kiosk-Key`) |
| Công ngày / bất thường / tính lại | `GET /daily`, `GET /anomalies`, `POST /daily/recalculate` |
| Tab Tín hiệu bất thường | `GET /punches/anomalies?from&to&jumpMinutes` |
| Tab Nghi vấn chấm hộ | `GET /fraud-suspects?status`, `POST /fraud-suspects/{id}/resolve`; nút Chạy phân tích ngay: `POST /api/graph/tenants/{tenantId}/fraud/detect` |
| Giải trình | `GET/POST /explanations` |
| Duyệt công | `GET /reviews`, `GET /reviews/{orgUnitId}/{year}/{month}/timesheet`, `POST …/team-confirm`, `…/manager-confirm`, `…/return` |
| Khiếu nại | `GET/POST /disputes`, `POST /disputes/{id}/resolve` |
| Chốt tháng / xem bảng công tháng | `POST /month-closures`, `GET /month-closures/{year}/{month}/lines` |

## 6. Giới hạn đã biết
- Tab "Tín hiệu bất thường" chỉ dựa trên tọa độ và công trình của log; việc dùng chung thiết bị nằm ở tab "Nghi vấn chấm hộ" và chỉ có với log gửi kèm mã thiết bị.
- Nghi vấn chấm hộ chưa giao việc cho tổ trưởng theo đơn vị; hiện chỉ ADMIN/HR xử lý. Giao diện chưa được thử với dữ liệu thật.
- Nghỉ nửa ngày chưa được mô hình hóa (đơn nghỉ tính theo ngày); giờ nghỉ giữa ca đặt cố định ở giữa ca; làm đêm tính theo thời gian có mặt, chưa tách phần OT không được duyệt.
- Bất thường chưa được giao cho người xử lý; chưa có thông báo đẩy/Zalo cho tổ trưởng và nhân viên khi có yêu cầu xác nhận (ngoài thông báo "bảng công được điều chỉnh"), chưa tự leo thang khi quá hạn, chưa xác nhận theo cụm nhiều đơn vị.
- QR không gắn với người quét; chưa có giới hạn tần suất cho `/api/kiosk/qr`; chưa có kiosk cho người không có smartphone. Khóa ký QR mặc định dùng chung `crewlink.jwt.secret` — nên đặt khóa riêng khi triển khai.
- Giao diện web không có chấm công bằng Wifi, không hiển thị tên công trình/nhân viên ở một số bảng (hiện mã UUID: cột "Địa điểm", "Nhân viên" ở tab Điểm danh, Lịch ca, Giải trình, Bảng công tháng). Tab "Chốt công" không có nút mở lại tháng.
- Tab "Công ngày" cần chọn nhân viên mới hiện dữ liệu. Ô tháng ở "Chốt công" mặc định tháng hiện tại.
- Các thông báo lỗi chi tiết (mã lỗi, câu chữ) do backend trả, chưa được đối chiếu hết từng chuỗi; nếu cần chính xác hãy xem phản hồi API.
- Báo cáo chấm công mở rộng (Reports) chưa có trong phiên bản này.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-14 | Tắt hiển thị chấm công QR bằng camera và kiosk QR (cờ tính năng); đổi tên tab "Điều chỉnh log" thành "Nhập tay chấm công", tab "Wifi & Kiosk QR" thành "Wifi chấm công" khi kiosk tắt | — |
| 2026-10-17 | Hiển thị nhãn tiếng Việt thay cho mã trạng thái/loại thô (`src/constants/labels.ts`) | — |
| 2026-10-26 | Thêm tab "Nghi vấn chấm hộ" (phân tích đồ thị chấm hộ/dùng chung thiết bị, xử lý/bỏ qua, chạy phân tích ngay) | — |
| 2026-10-17 | Chấm công trên web (tự chấm và chấm hộ) không kiểm tra khoảng cách, ghi người thao tác; thêm nguồn `WEB`, endpoint `/punches/web`, cột Người chấm | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-10-26 | Bỏ mô tả bộ lọc **Công ty** trong page (công ty chọn ở thanh menu bên trái); mô tả ba cụm tab; bổ sung API của hai tab bất thường/nghi vấn | |
| 2026-10-26 | Thêm quy tắc phạm vi dữ liệu theo cây tổ chức và thông báo 503 | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
