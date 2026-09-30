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

### Kiểm thử với một phiên backend khác

Vite mặc định proxy đến `http://localhost:8088`. Có thể đổi đích mà không đổi mã:

```bash
API_PROXY_TARGET=http://127.0.0.1:8089 npm run dev -- --host 127.0.0.1 --port 5179 --strictPort
```

Các màn hình công trình/cơ cấu tổ chức vô hiệu hóa nút ghi khi thiếu permission.
Form công trình kiểm tra vĩ độ [-90,90], kinh độ [-180,180], bán kính nguyên >= 1;
tọa độ bằng 0 vẫn hiển thị đúng.
