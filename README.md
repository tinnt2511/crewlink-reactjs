# CrewLink Web Frontend (`crewlink-web`)

## I. Giới Thiệu & Công Nghệ Sử Dụng
Giao diện quản trị nhân sự **CrewLink Frontend** được xây dựng trên nền tảng:
- **React 19** + **TypeScript**
- **Vite 8** (Build tool & Dev server, cấu hình proxy tự động sang Spring Boot backend `http://localhost:8088`)
- **Ant Design 6 (`antd`)** + `@ant-design/icons`
- **TanStack React Query v5** (Server state management, caching & automatic cache invalidation)
- **React Router v7** (Declarative client-side routing)
- **Axios** (HTTP client có interceptor tự động đính kèm Bearer token và xử lý refresh token tự động)

---

## II. Cấu Trúc Thư Mục & Module Giao Diện

```
src/
├── api/                  # API clients theo từng module
│   ├── httpClient.ts     # Axios instance + Token Interceptor (Tự động refresh token)
│   ├── authApi.ts        # Đăng nhập, refresh, logout
│   ├── organizationApi.ts # Tenant, OrgUnit tree, Effective Dating versions
│   ├── workSiteApi.ts    # Địa điểm & công trình (Geofence, GPS)
│   └── employeeApi.ts    # Hồ sơ nhân sự, chức danh, định biên
│
├── auth/                 # Quản lý phiên đăng nhập & Phân quyền
│   ├── AuthContext.tsx   # React Context lưu trữ User & Permissions
│   └── RequireAuth.tsx   # Route Guard bảo vệ các trang yêu cầu đăng nhập
│
├── layout/               # Khung bố cục giao diện
│   └── AppLayout.tsx     # Sider menu, Header thông tin user, Content Outlet
│
├── pages/                # Các trang màn hình chức năng
│   ├── LoginPage.tsx              # Đăng nhập SĐT + Mật khẩu
│   ├── DashboardPage.tsx          # Bảng điều khiển tổng quan chỉ số
│   ├── OrgStructurePage.tsx       # Cơ cấu tổ chức, cây sơ đồ & Effective Dating
│   ├── WorkSitesPage.tsx          # Quản lý địa điểm, công trình & Geofence
│   ├── EmployeesPage.tsx          # Danh sách & Hồ sơ chi tiết nhân viên
│   ├── EmployeeReassignPage.tsx   # Điều động nhân sự & quá trình công tác
│   └── NotFoundPage.tsx           # Trang lỗi 404
│
└── types/                # TypeScript Interfaces & Types
    └── api.ts            # DTOs khớp 100% với Spring Boot backend
```

---

## III. Các Màn Hình Chức Năng Chính

### 1. Sơ đồ Cơ cấu Tổ chức (`/organizations/structure`):
- Hiển thị cây phân cấp tổ chức 2 chiều tương tác.
- Cho phép chọn xem cây tổ chức theo **thời điểm bất kỳ** trong lịch sử hoặc tương lai (*Effective Dating*).
- **Thêm Đơn vị**: Khởi tạo phòng ban/khối mới.
- **Tái cơ cấu**: Điều chỉnh tên, cấp cha mới hoặc trưởng đơn vị mới (tự động đóng phiên bản cũ, ghi nhận phiên bản mới).
- **Lịch sử phiên bản**: Drawer hiển thị toàn bộ quá trình biến động của đơn vị.

### 2. Địa điểm & Công trình (`/organizations/worksites`):
- Bảng danh sách công trình, tọa độ GPS (Vĩ độ / Kinh độ), bán kính Geofence (m), trạng thái hoạt động.
- Modal Thêm / Chỉnh sửa công trình.

### 3. Hồ sơ Nhân viên (`/employees`):
- Tìm kiếm tức thời theo từ khóa (tên, mã NV, số điện thoại) và bộ lọc trạng thái.
- Modal tạo mới và cập nhật thông tin cá nhân.
- Phím tắt chuyển hướng sang màn hình Điều động.

### 4. Điều động Nhân sự (`/employees/reassign`):
- Chọn nhân viên, phòng ban đích, vị trí, công trình, người quản lý trực tiếp và ngày hiệu lực.
- Ghi nhận điều động không chồng lấn thời gian.

---

## IV. Hướng Dẫn Khởi Chạy

```bash
# Cài đặt thư viện:
npm install

# Khởi chạy Dev Server:
npm run dev

# Kiểm tra TypeScript & Build Production:
npm run build
```

## Bổ sung giao diện Core (#1, #5, #10, #11, #16)

- **`/organizations/tenants`**: danh sách/thêm/sửa công ty, mã số thuế, địa chỉ,
  người đại diện. Drawer Cấu hình lấy metadata từ `/api/settings/tenant`, hỗ trợ
  STRING/INTEGER/BOOLEAN/DECIMAL/JSON và hiển thị nguồn giá trị mặc định/công ty.
- **`/employees`**: tìm kiếm, lọc theo công ty/trạng thái; mặc định xem toàn bộ
  nhân viên trong scope được backend trả về, không tự chọn công ty đầu tiên.
  Tạo/sửa địa chỉ, ảnh đại diện, ngày sinh, email và CCCD/CMND.
  Drawer chi tiết tải `/api/employees/{id}`; CCCD được che và chỉ hiện khi chủ động
  bấm biểu tượng mắt. Không đưa CCCD vào bảng danh sách hoặc localStorage.
  Khi sửa, để trống CCCD giữ nguyên; checkbox riêng dùng để xóa số đã lưu.
  Query chi tiết và mutation hồ sơ dùng `gcTime: 0` để không giữ dữ liệu nhạy cảm
  trong cache sau khi đóng giao diện tương ứng.
- **`/employees/positions`**: hai tab vị trí/định biên và cấp bậc. Tạo, sửa, xóa
  theo API mới; xóa có xác nhận. Backend trả 409 nếu bản ghi đang được tham chiếu,
  FE hiển thị lỗi và giữ nguyên dữ liệu. Mã cấp bậc và đơn vị của vị trí không đổi
  khi chỉnh sửa. Headcount >= 1, rank >= 0.
- **Định biên**: chọn ngày để xem số người đang giữ vị trí, còn trống/vượt định biên.
  Số người theo effective dating; định biên là cấu hình hiện tại, không phải
  lịch sử định biên. Không gửi notification.
- **Điều động**: bắt buộc chọn vị trí thuộc đơn vị đến; lọc đơn vị/công trình
  theo công ty của nhân viên, bỏ lựa chọn phụ thuộc khi đổi nhân viên/đơn vị.
  Thành công sẽ làm mới cache nhân viên và định biên.

### Phân quyền và lỗi

`RequirePermission` bảo vệ các route; menu và nút ghi dựa trên permissions JWT.
FE không suy diễn scope từ JWT vì token hiện không chứa scope. Người có permission
nhưng không có scope phù hợp vẫn có thể nhận 403 khi ghi; thông báo backend được
hiển thị bằng `getApiErrorMessage`. Backend là nơi quyết định quyền cuối cùng.
Tạo/sửa cấp bậc chung còn yêu cầu COMPANY scope không giới hạn ở backend.
Cache React Query được xóa khi đăng xuất hoặc đổi tài khoản, không dùng lại dữ liệu
của phiên trước. Query lỗi có thông báo và nút thử lại.

### Kiểm tra

```bash
npm run build
npm run lint
```

Đã kiểm tra trình duyệt bằng server mock riêng trên localhost (dữ liệu giả lập):
đăng nhập, sửa địa chỉ nhân viên, kiểm tra payload CCCD null để giữ nguyên,
sửa headcount và bảng được làm mới, xem staffing, tải cấu hình công ty,
đăng xuất/đổi tài khoản chỉ đọc và chặn route công ty.
Đã kiểm thử bổ sung với backend thật và PostgreSQL local hiện có sau `crew upgrade`
(V14), qua Vite proxy 5179 → backend 8089:
- Tạo/cập nhật công ty, đơn vị, cấp bậc, vị trí và hồ sơ nhân viên E2E.
- Lưu CCCD mã hóa; API danh sách không trả số, sửa với null giữ nguyên số cũ.
- Tạo phân công và kiểm tra định biên (1 người, 4 chỗ, còn trống 3).
- Xóa vị trí đang được tham chiếu trả 409; cấu hình múi giờ công ty lưu/đọc được.
- Tài khoản chỉ đọc bị chặn ghi (403), thiếu token trả 401; thông báo tiếng Việt
  được xác nhận đúng UTF-8 sau khi sửa handler backend.
- Đăng nhập trên trình duyệt, sửa địa chỉ hồ sơ rồi mở lại; PostgreSQL xác nhận
  địa chỉ mới và CCCD ở dạng mã hóa, giao diện che CCCD.

Dữ liệu thử nghiệm có nhãn E2E được giữ lại trong DB local để đối chiếu.
DB đã được sao lưu trước khi upgrade; không reset dữ liệu có sẵn.
Khi chạy mặc định, dùng `npm run dev` (proxy `/api` sang 8088); backend cần
`crew upgrade` và biến `CREWLINK_EMPLOYEE_NATIONAL_ID_KEY` trong môi trường.

Các API mới nằm trong `employeeApi`, `organizationApi`, `settingsApi`;
DTO tương ứng ở `types/api.ts`. Giao diện dùng COLORS và theme Swiss Mint hiện có.

### Bổ sung các luồng còn thiếu

- `/catalog`: quản lý danh mục hợp đồng, loại nghỉ, ca làm, ngày lễ và tham số
  pháp lý theo ngày hiệu lực. Quyền `CATALOG_*` và `LEGAL_PARAMETER_*` được
  kiểm tra ở route và tiếp tục kiểm tra lại tại backend.
- `/workflow` có thêm tab `Ủy quyền`: tạo, xem và thu hồi ủy quyền phê duyệt
  theo thời hạn; secret/quyền không được lưu trong trình duyệt.
- Lịch sử điều chuyển, quản trị role/user, cấu hình data scope, notification
  và bind file vào record hiện chưa có API backend phù hợp trong repository nên
  chưa giả lập giao diện ghi dữ liệu cho các luồng này.

Đã kiểm tra lại sau bổ sung bằng `npm run build`, `npm run lint` và
`git diff --check`.

### Kiểm thử với một phiên backend khác

Vite mặc định proxy đến `http://localhost:8088`. Có thể đổi đích mà không đổi mã:

```bash
API_PROXY_TARGET=http://127.0.0.1:8089 npm run dev -- --host 127.0.0.1 --port 5179 --strictPort
```

Trên Vercel, `vercel.json` rewrite `/api/*` tới backend production
`https://crewlink-eight.vercel.app`; SSO được chuyển thẳng sang backend và
WebSocket chat dùng `VITE_BACKEND_ORIGIN` (mặc định cùng domain này). Nếu đổi
domain backend, cập nhật `VITE_BACKEND_ORIGIN` lúc build FE và destination trong
`vercel.json` rồi deploy lại. Mọi đường dẫn khác (không phải `/api/*` và không
phải tệp tĩnh có thật) được rewrite về `/index.html` để React Router xử lý, nên
tải lại trang hoặc mở thẳng URL sâu như `/employees` không bị 404 của Vercel
(tương đương `try_files $uri /index.html` trong `nginx.conf.template`).

Các màn hình công trình/cơ cấu tổ chức vô hiệu hóa nút ghi khi thiếu permission.
Form công trình kiểm tra vĩ độ [-90,90], kinh độ [-180,180], bán kính nguyên >= 1;
tọa độ bằng 0 vẫn hiển thị đúng.

### CO-04 — Sơ đồ tổ chức theo ngày

Trang `/organizations/structure` hiển thị tên và trưởng đơn vị trên cây.
Chi tiết lấy từ cùng snapshot theo ngày đang chọn, bao gồm tên, cấp trên,
trưởng đơn vị và khoảng hiệu lực. Đổi công ty/ngày sẽ bỏ lựa chọn cũ để tránh
hiển thị nhầm đơn vị. Lịch sử bổ sung mã cấp trên, trưởng đơn vị và nút
**Xem sơ đồ** tại ngày bắt đầu phiên bản. Ngày kết thúc không nằm trong khoảng
hiệu lực; phiên bản mở ghi “Chưa kết thúc” dù có hiệu lực trong tương lai.

Tên trưởng đơn vị lấy từ API Employee khi có `EMPLOYEE_READ`, theo scope
backend. Nếu UUID đã được gán nhưng hồ sơ không truy cập được thì hiển thị mã
định danh; không ghi nhầm “Chưa bổ nhiệm”. Tên nhân viên là tên hồ sơ hiện tại.
Lỗi tải công ty/cây/lịch sử/tên nhân viên có thông báo và nút thử lại.

Kiểm thử logic snapshot và trường hợp trưởng đơn vị ngoài scope:

```bash
node --experimental-strip-types --test tests/orgStructureModel.test.mjs
npm run build
npm run lint
```

Đã kiểm tra trình duyệt bằng API giả lập: mở lịch sử → xem sơ đồ cũ, xác nhận
chi tiết/tên trưởng đơn vị đúng snapshot, khóa nút ghi cho tài khoản chỉ đọc,
không có lỗi JavaScript. Kiểm tra thêm bố cục chi tiết trên màn hình hẹp.

### CO-06 — Người phụ thuộc

Trong drawer chi tiết nhân viên có danh sách người phụ thuộc, bộ lọc ngày đăng ký
giảm trừ, thao tác thêm/sửa/hủy cho tài khoản có `EMPLOYEE_WRITE`. Hủy đăng ký
có xác nhận; backend giữ bản ghi để đối soát. Danh sách không tải số giấy tờ
và mã số thuế; bấm **Chi tiết** mới gọi API lấy hai trường đó, mặc định che
bằng ô mật khẩu. Khi sửa, để trống giữ giá trị đã lưu, checkbox riêng dùng
để xóa. Query chi tiết và mutation có `gcTime: 0` để giảm thời gian lưu dữ
liệu nhạy cảm trong cache. Lỗi API có thông báo và nút thử lại.

Chức năng lưu hồ sơ và khoảng ngày đăng ký, chưa tính điều kiện hoặc số tiền
giảm trừ thuế. Chạy `npm run build` và `npm run lint` để kiểm tra giao diện.

### CO-07 — Tài khoản ngân hàng nhân viên

Drawer chi tiết nhân viên hiển thị phần tài khoản ngân hàng chỉ khi JWT có
`EMPLOYEE_BANK_ACCOUNT_READ`. Danh sách chỉ có số đã che và cờ tài khoản
nhận lương chính. Bấm **Chi tiết** mới tải số đầy đủ; ô số mặc định che.
Người có `EMPLOYEE_BANK_ACCOUNT_WRITE` có thể thêm/sửa, chọn tài khoản
chính sau bước xác nhận và hủy mềm. Tài khoản chính bị khóa nút hủy nếu còn
tài khoản khác, phù hợp ràng buộc 409 ở backend. Khi sửa, để trống số tài
khoản giữ giá trị cũ. Query chi tiết và mutation có `gcTime: 0` để hạn chế
lưu số đầy đủ trong cache. Không có thao tác chuyển tiền hoặc tính lương.

Trước khi dùng với DB hiện có, chạy backend `./crew upgrade` để chạy V16 và
đồng bộ hai permission ngân hàng. FE dùng `npm run build` và `npm run lint`.

### CO-08 — Liên hệ khẩn cấp

Drawer nhân viên có danh sách liên hệ khẩn cấp khi JWT có
`EMPLOYEE_EMERGENCY_CONTACT_READ`: tên, quan hệ, số điện thoại, liên hệ chính.
Quyền `EMPLOYEE_EMERGENCY_CONTACT_WRITE` mở biểu mẫu thêm/sửa, nút chọn liên
hệ chính và hủy mềm có xác nhận. Không cho hủy liên hệ chính khi còn liên hệ
khác; chọn người mới trước. Backend kiểm tra lại invariant và scope. Số phụ,
ghi chú có trong biểu mẫu sửa. Thông báo lỗi API và nút thử lại dùng chung.

### CO-09 — Trường hiển thị cho Social

Người có `EMPLOYEE_WRITE` thấy ba checkbox trong drawer nhân viên để quyết
định có chia sẻ số điện thoại, email, ngày sinh sang Social. Mặc định cả ba
đều tắt. Nút lưu chỉ bật khi có thay đổi. API Social trả họ tên, ảnh và chỉ
các trường được bật; không có CCCD, địa chỉ, ngân hàng hay liên hệ khẩn cấp.
Giao diện Social riêng chưa có trong repo này; panel quản lý visibility dùng
để chuẩn bị nguồn dữ liệu an toàn cho module đó.

Hai tính năng cần migration V17/V18 và `./crew upgrade` ở backend để đồng bộ
quyền. Kiểm tra frontend bằng `npm run build` và `npm run lint`.

### CO-17 — SSO và xác thực hai lớp

Trang đăng nhập hiển thị nút SSO khi backend trả `enabled=true` từ
`/api/auth/sso/config`. Sau OIDC callback, `/login/sso` đọc exchange code
trong fragment, xóa fragment khỏi thanh địa chỉ và đổi lấy token. Đăng nhập
password hoặc SSO có thể trả MFA challenge; form mã 6 chữ số hoàn tất phiên
đăng nhập. Trang **Bảo mật tài khoản** trong menu tài khoản cho phép thiết lập
TOTP với xác nhận mật khẩu, sao chép khóa/otpauth URI, xác nhận mã và tắt
TOTP bằng password cùng mã mới. Khóa thiết lập chỉ giữ trong state của trang.
Backend cần cấu hình OIDC provider và `SSO_SUCCESS_REDIRECT_URI`; môi trường
dev proxy `/oauth2` và `/login/oauth2` qua Vite. Khi frontend khác origin
với API, reverse proxy cần chuyển `/oauth2/**` và `/login/oauth2/**` tới
backend. Các endpoint catalog và
workflow CO-18–22 hiện được vận hành qua API backend; chưa có màn hình quản
trị tương ứng ở frontend này.

### Giao diện Core và HRM #25–41 (01/10/2026)

Các route mới trong menu được ẩn/hiện theo permission JWT; backend tiếp tục kiểm tra
scope công ty, nhân viên và từng thao tác:

| Route | Chức năng |
| --- | --- |
| `/files` | Tải tệp lên theo danh mục/quyền truy cập hợp lệ, mở tệp bằng signed URL 5 phút theo ID. Backend chưa có API liệt kê toàn bộ tệp. |
| `/contracts` | Quản lý mẫu hợp đồng, tạo hợp đồng/phụ lục theo nhân viên, xem cảnh báo hết hạn, tải bản tạo/bản ký, gửi và đồng bộ yêu cầu ký số. Chưa có nhà cung cấp CA nên ký số pháp lý chưa hoạt động. |
| `/attendance` | Mẫu ca (kèm nghỉ giữa ca, ngưỡng cho phép muộn/sớm), phân ca, chấm công GPS sau khi người dùng cấp quyền định vị, lượt chấm công, giải trình và chốt bảng công tháng. Tab **Công ngày**: công từng ngày do engine tự tính (ký hiệu công, giờ làm, muộn/sớm, OT theo loại ngày, làm đêm), danh sách bất thường toàn công ty và nút tính lại khoảng ngày (`ATTENDANCE_CONFIGURE`). Tab **Wifi & Kiosk QR** (HR, `ATTENDANCE_CONFIGURE`): đăng ký BSSID Wifi theo công trình, tạo/bật tắt/xoay key kiosk (key hiện một lần). Tab **Điểm danh** có ô chấm công bằng mã QR (quét camera nếu trình duyệt hỗ trợ Barcode Detection API, hoặc dán mã). Tab **Điều chỉnh log** (HR, `ATTENDANCE_ADJUST`): nhập log tay, sửa hoặc hủy log của nhân viên đang chọn — lý do bắt buộc, log gốc không bị xóa, kèm lịch sử điều chỉnh. Tab **Duyệt công**: theo tháng, từng đơn vị đi qua tổ trưởng → hạn khiếu nại → quản lý (nút hiện theo `canTeamConfirm`/`canManagerConfirm` do backend tính từ cây tổ chức; HR xác nhận thay phải nhập lý do), xem bảng công chi tiết, trả về, gửi/xử lý khiếu nại. |
| `/leave` | Xem quỹ phép theo năm, gửi đơn phép/tăng ca/công tác/đi muộn/về sớm và xem trạng thái. Phép cơ bản, thâm niên và chuyển kỳ lấy từ chính sách tenant. |
| `/workflow` | Danh sách yêu cầu, lịch sử quyết định, duyệt/từ chối và cấu hình/kích hoạt luồng duyệt. |
| `/integrations` | Nhập sự kiện chấm công chuẩn hóa, nhập/xuất XLSX, đăng ký/tắt webhook và xem lịch sử gửi. Secret webhook chỉ hiển thị một lần sau đăng ký. Tab **Máy chấm công ZKTeco**: đăng ký máy theo số serial (công trình, cách tính chiều vào/ra, IP cho phép, bật/tắt, trạng thái kết nối), gắn PIN với nhân viên và xem/xử lý lại log nhận từ máy (đã nhận / chưa gắn PIN / bị từ chối). |
| `/payroll` | Hai tab. **Kỳ lương**: chạy/tính lại bảng lương nháp theo tháng (chỉ khi bảng công đã chốt), xem tổng, phiếu từng nhân viên với cờ lệch so kỳ trước và phiếu lỗi, bấm dòng để xem công thức + giá trị đầu vào từng thành phần, khóa kỳ (cần `PAYROLL_LOCK`). **Thành phần & công thức**: tạo thành phần bằng DSL biểu thức, thêm phiên bản theo ngày hiệu lực, áp bộ mẫu chuẩn khi chưa có thành phần. API: `payrollApi` trong `operationsApi.ts`. |
| `/kiosk` | Màn hình kiosk **không cần đăng nhập** đặt ở cổng công trình: nhập key kiosk một lần (lưu trong trình duyệt), hiển thị QR động đổi mỗi ~30 giây từ `GET /api/kiosk/qr`. Key sai/bị xoay quay về màn nhập key. |
| `/payslips` | Phiếu lương của chính mình theo năm (`PAYSLIP_VIEW`), chỉ các kỳ đã khóa. |
| `/audit` | Tra cứu nhật ký theo loại hồ sơ và UUID. Không có API tìm kiếm nhật ký toàn cục. |

`src/api/operationsApi.ts` chứa DTO và HTTP client cho các màn này. Khi chạy FE với backend thật,
backend cần chạy migration/`crew upgrade` mới để có permission và cấu hình cần thiết.
Cấu hình nhà cung cấp CA, máy chấm công cụ thể và chính sách phép tenant vẫn là
các bước cấu hình/triển khai riêng; FE không tự suy diễn các giá trị đó.

Đã chạy `npm run build` và `npm run lint` cho thay đổi này. Chưa kiểm thử trình duyệt
end-to-end với dữ liệu thật của các module #25–41.
