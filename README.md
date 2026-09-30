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
