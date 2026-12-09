# Cơ cấu Tổ chức

| | |
|---|---|
| **Đường dẫn** | `/organizations/structure` |
| **Menu** | Tổ chức › Cơ cấu tổ chức |
| **Quyền cần có** | Xem: `ORG_UNIT_READ`. Thêm đơn vị / Tái cơ cấu: `ORG_UNIT_WRITE` (vai trò mặc định: ADMIN, HR; ORG_UNIT_READ có cả MANAGER, EMPLOYEE) |
| **Mã nguồn** | `src/pages/OrgStructurePage.tsx`, `src/pages/orgStructureModel.ts` |
| **Backend** | Module `organization` — `README.md` mục CO-04 và "Cơ cấu hiệu lực"; `docs/api-reference.md` (`/api/organizations/units*`) |

## 1. Mục đích
Xem sơ đồ cây phòng ban / đơn vị của một công ty tại một ngày bất kỳ, biết trưởng đơn vị là ai, và thay đổi cơ cấu (đổi tên, đổi đơn vị cấp trên, đổi trưởng đơn vị) mà vẫn giữ nguyên lịch sử. HR/Admin dùng để thiết lập và tái cơ cấu; các vai trò khác chỉ xem.

## 2. Nghiệp vụ và quy tắc
- **Đơn vị có nhiều phiên bản theo ngày hiệu lực.** Mã đơn vị cố định; tên, đơn vị cấp trên và trưởng đơn vị nằm trong từng phiên bản, mỗi phiên bản có "Hiệu lực từ" và "Hiệu lực đến". Sửa cơ cấu không ghi đè dữ liệu cũ nên xem lại ngày quá khứ vẫn ra đúng cơ cấu lúc đó.
- **Cây chỉ hiện đơn vị có hiệu lực tại ngày đang xem**: phiên bản thỏa `Hiệu lực từ <= ngày xem < Hiệu lực đến` (không có ngày kết thúc nghĩa là còn hiệu lực). Đơn vị chưa được thành lập tại ngày đó không xuất hiện; nếu cây rỗng, page báo "Không có đơn vị hiệu lực tại ngày đang xem".
- **Phần "Chi tiết" lấy từ chính cây của ngày đang xem**, không phải dữ liệu hôm nay, nên không bị lẫn dữ liệu hiện tại vào lịch sử.
- **Mã đơn vị là duy nhất trong một công ty.** Tạo trùng mã: backend trả 400 với thông báo "Mã đơn vị đã tồn tại trong tổ chức: <mã>", hiển thị ở góc màn hình. Mã không đổi được sau khi tạo.
- **Tái cơ cấu = đóng phiên bản hiện hành tại "Ngày bắt đầu phiên bản mới" rồi mở phiên bản mới từ ngày đó.** Hậu quả: từ ngày đó trở đi cây dùng tên/cấp trên/trưởng mới; trước ngày đó vẫn như cũ. Các phiên bản của một đơn vị không được chồng lấn ngày (có ràng buộc ở CSDL); nếu dữ liệu vi phạm, backend trả lỗi (409/400) và page hiện lại nội dung lỗi.
- **Ghi cơ cấu cần `ORG_UNIT_WRITE` và phạm vi COMPANY phù hợp công ty của đơn vị.** Người chỉ quản lý một phòng ban không được sửa cây để mở rộng quyền của mình: thiếu quyền trả 403. Nút "Thêm Đơn vị" và "Tái cơ cấu" bị vô hiệu hóa khi không có `ORG_UNIT_WRITE`.
- **Trưởng đơn vị hiển thị theo tên hồ sơ nhân viên hiện tại**, lấy từ danh sách nhân viên (cần thêm quyền `EMPLOYEE_READ`). Nếu không đọc được hồ sơ, page hiện "Mã nhân viên: <id>" kèm cảnh báo vàng; nếu chưa gán thì hiện "Chưa bổ nhiệm".
- Nhiều công ty: ô chọn công ty chỉ xuất hiện khi hệ thống có hơn một công ty; mặc định chọn công ty đầu tiên trong danh sách.

## 3. Hướng dẫn sử dụng

### 3.1. Xem cơ cấu tại một ngày
1. Vào menu **Cơ cấu Tổ chức**.
2. (Nếu có nhiều công ty) chọn công ty ở ô chọn trên đầu trang.
3. Chọn ngày ở ô ngày (định dạng DD/MM/YYYY, mặc định hôm nay). Đổi ngày sẽ bỏ chọn đơn vị đang xem.
4. Bấm vào một nhánh trong "Sơ đồ Cây Phân cấp" để xem "Chi tiết": Mã đơn vị, Tên đơn vị, Đơn vị cấp trên, Trưởng đơn vị, Hiệu lực từ ngày, Hiệu lực đến ngày. Thẻ "N đơn vị gốc" trên tiêu đề cây cho biết số đơn vị cấp cao nhất.

### 3.2. Thêm đơn vị mới
1. Bấm **Thêm Đơn vị** (cần `ORG_UNIT_WRITE`).
2. Nhập **Mã đơn vị (Code)** và **Tên đơn vị** (bắt buộc).
3. Chọn **Đơn vị cấp trên (Parent)** — để trống nếu là đơn vị gốc; chọn **Trưởng đơn vị (Head)** nếu đã có.
4. Chọn **Ngày bắt đầu hiệu lực** (bắt buộc, mặc định hôm nay), bấm OK. Thành công: "Đã tạo đơn vị <tên> thành công!".

### 3.3. Tái cơ cấu một đơn vị
1. Chọn đơn vị trên cây, bấm **Tái cơ cấu**.
2. Sửa **Tên đơn vị mới**, **Đơn vị cấp trên mới**, **Trưởng đơn vị mới** (form điền sẵn giá trị đang xem; danh sách cấp trên đã loại chính đơn vị này).
3. Chọn **Ngày bắt đầu phiên bản mới (Effective From)**, bấm OK. Thành công: "Đã cập nhật phiên bản hiệu lực cho <tên>!".
4. Để thấy kết quả, chọn ngày xem từ ngày đó trở đi.

### 3.4. Xem lịch sử phiên bản
1. Chọn đơn vị, bấm **Lịch sử**.
2. Ngăn kéo "Lịch sử Phiên bản" liệt kê: Tên phiên bản, Cấp trên (mã đơn vị), Trưởng đơn vị, Hiệu lực từ, Hiệu lực đến ("Chưa kết thúc" nếu còn mở), sắp mới nhất trước.
3. Bấm **Xem sơ đồ** ở một dòng để nhảy sang ngày bắt đầu của phiên bản đó và xem cây tại thời điểm ấy.

### 3.x. Kế nhiệm quản lý (cần `GRAPH_SCOPE_QUERY`: ADMIN, HR)
Khối **Kế nhiệm quản lý** phía trên sơ đồ liệt kê đơn vị chưa có trưởng, trưởng không còn làm việc hoặc có nghỉ phép đã duyệt trong 7–90 ngày tới (mặc định 30), kèm ứng viên gợi ý: trưởng đơn vị con trước, rồi thành viên vào làm lâu nhất. Đồ thị chưa lưu cấp bậc hay ngày nghỉ việc dự kiến nên đây chỉ là gợi ý.

### 3.y. Mô phỏng tái cơ cấu (cần `GRAPH_SCOPE_QUERY`: ADMIN, HR)
Khối **Mô phỏng tái cơ cấu**: chọn đơn vị và đơn vị cha mới, bấm **Mô phỏng** để xem số đơn vị, nhân viên bị chuyển theo, và những người quản lý mất hoặc được thêm quyền xem nhóm đó. Chỉ xem trước, không ghi gì; chưa tính chuỗi người duyệt, chính sách gán theo đơn vị hay quyền theo vai trò. Muốn chuyển thật, dùng **Tái cơ cấu**.

### 3.z. Gợi ý điều động theo kỹ năng (cần `GRAPH_SCOPE_QUERY` và `ROSTER_READ`)
Khối **Gợi ý điều động theo kỹ năng**: chọn vị trí, khai báo cấp kỹ năng tối thiểu (cần `ROSTER_CONFIGURE`), rồi xem nhân viên đang làm việc, chưa giữ vị trí, đạt mọi kỹ năng và không nghỉ phép vắng mặt trong 14 ngày tới, xếp theo mức vượt yêu cầu. Vị trí chưa khai báo kỹ năng thì chưa có gợi ý. Chỉ là gợi ý: chưa tính trần làm thêm, khoảng cách đơn vị hay nguyện vọng của nhân viên.

### Tour giới thiệu trang
Tour ngắn chỉ vào từng khu vực của trang: ô chọn ngày xem và nút **Thêm Đơn vị**, **Sơ đồ Cây Phân cấp**, khung chi tiết đơn vị với **Lịch sử** và **Tái cơ cấu**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Không tải được công ty" / "Không tải được sơ đồ tổ chức" | Gọi API thất bại | Bấm **Thử lại** |
| "Không tải được tên trưởng đơn vị; đang hiển thị mã định danh" | Không có quyền `EMPLOYEE_READ` hoặc API nhân viên lỗi | Xin quyền hoặc bấm **Thử lại**; dữ liệu vẫn đúng, chỉ khác cách hiển thị |
| "Không có đơn vị hiệu lực tại ngày đang xem" | Ngày chọn trước khi thành lập cơ cấu | Chọn ngày khác hoặc thêm đơn vị |
| "Mã đơn vị đã tồn tại trong tổ chức: …" (400) | Trùng mã trong cùng công ty | Dùng mã khác |
| Nút "Thêm Đơn vị"/"Tái cơ cấu" xám | Thiếu `ORG_UNIT_WRITE` (hoặc chưa có công ty) | Nhờ ADMIN/HR cấp quyền |
| 403 khi lưu | Quyền ghi không bao phủ công ty này | Nhờ ADMIN cấp phạm vi phù hợp |
| "Lỗi khi tạo đơn vị tổ chức" / "Lỗi khi cập nhật phiên bản" | Lỗi không có nội dung chi tiết từ server | Thử lại, báo dev kèm mã trace nếu có |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tải danh sách công ty | `GET /api/organizations/tenants` |
| Tải sơ đồ cây theo ngày | `GET /api/organizations/units/tree?tenantId=&atDate=YYYY-MM-DD` |
| Danh sách đơn vị cho ô chọn cấp trên | `GET /api/organizations/units?tenantId=` |
| Tên trưởng đơn vị | `GET /api/employees?tenantId=` (module employee) |
| Lịch sử | `GET /api/organizations/units/{id}/versions` |
| Thêm Đơn vị | `POST /api/organizations/units` |
| Tái cơ cấu | `POST /api/organizations/units/{id}/version` |
| Gợi ý điều động | `GET /api/graph/tenants/{t}/org/positions/{id}/candidates`; yêu cầu kỹ năng: `GET/PUT /api/roster/tenants/{t}/positions/{id}/requirements` |
| Mô phỏng chuyển đơn vị | `GET /api/graph/tenants/{t}/org/units/{id}/simulate-move` |

## 6. Giới hạn đã biết
- Không có thao tác xóa hay ngừng hoạt động đơn vị trên giao diện, và không sửa được mã đơn vị.
- Không xác minh được: backend có chặn đặt đơn vị cấp trên tạo vòng lặp (A là con của chính con mình) hay không; page chỉ loại chính đơn vị khỏi danh sách cấp trên mới. Cũng không xác minh hành vi khi "Ngày bắt đầu phiên bản mới" sớm hơn hoặc bằng ngày bắt đầu của phiên bản hiện hành.
- Danh sách "Đơn vị cấp trên" chỉ lấy đơn vị có phiên bản hiệu lực hôm nay, nên khó chọn đơn vị chỉ hiệu lực trong tương lai.
- Quyền đọc cơ cấu kiểm tra permission, chưa lọc theo phạm vi dữ liệu nhân viên (theo README backend).
- Tên trưởng đơn vị là tên hồ sơ hiện tại, không phải tên tại thời điểm lịch sử.
- Trưởng đơn vị chỉ lấy từ nhân viên của công ty đang chọn và cần `EMPLOYEE_READ`.
- Tên và mã trong Neo4j (đồ thị) cập nhật bất đồng bộ; page không dùng đồ thị.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
