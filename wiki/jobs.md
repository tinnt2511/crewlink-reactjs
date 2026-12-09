# Job định kỳ

| | |
|---|---|
| **Đường dẫn** | `/admin/jobs` |
| **Menu** | Hệ thống › Job định kỳ |
| **Quyền cần có** | `JOB_READ` (vai trò mặc định: ADMIN) |
| **Mã nguồn** | `src/pages/JobsPage.tsx`, `src/pages/jobLabels.ts`, `src/api/jobsApi.ts` |
| **Backend** | Module `platform` — `GET /api/platform/jobs`, `GET /api/platform/jobs/runs` (README `platform`, mục "Job định kỳ và lịch sử chạy") |

## 1. Mục đích
Cho quản trị viên thấy hệ thống có bao nhiêu tác vụ chạy nền, mỗi tác vụ chạy lúc nào, lần gần nhất thành công hay lỗi, và xem lại lịch sử.

## 2. Nghiệp vụ và quy tắc
- Danh sách lấy trực tiếp từ bộ lập lịch của ứng dụng nên luôn đúng với bản đang chạy; job mới thêm ở backend tự xuất hiện (chưa có tên tiếng Việt thì hiện khóa kỹ thuật).
- Trang chỉ để xem, chưa có nút chạy ngay hay tạm dừng job.
- **Chạy / lỗi**: với job chạy thưa là số lần trong 24 giờ qua; với job chạy mỗi vài giây (gửi lại thông báo, webhook, nhắc sự kiện, nâng cấp phê duyệt) là số lần từ lúc ứng dụng khởi động, và lịch sử chỉ lưu các lần lỗi của chúng.
- Lần chạy bị **Bị gián đoạn** nghĩa là ứng dụng dừng giữa lúc job đang chạy.
- Lịch sử giữ 90 ngày; tự làm mới mỗi 30 giây.

## 3. Hướng dẫn sử dụng
### 3.1. Xem danh sách job
Tab **Danh sách job**: tên, lịch chạy, lần chạy tới, trạng thái và thời lượng lần gần nhất. Bấm mũi tên đầu dòng để xem lỗi gần nhất (nếu có).
### 3.2. Xem lịch sử
Bấm **Lịch sử** ở một job, hoặc vào tab **Lịch sử chạy** rồi lọc theo job, trạng thái, khoảng ngày. Bấm mũi tên đầu dòng để đọc thông điệp lỗi.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Job định kỳ**, **Danh sách**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Lần chạy gần nhất: Lỗi | Job ném lỗi; thông điệp ở dòng mở rộng | Kiểm tra dịch vụ liên quan (vd. Neo4j) và log máy chủ |
| Chưa chạy | Job chưa tới giờ kể từ lúc khởi động và chưa có lịch sử | Chờ tới lần chạy tới |
| Không có menu/trang | Thiếu quyền `JOB_READ` | Nhờ quản trị cấp quyền |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Danh sách job và thẻ tổng quan | `GET /api/platform/jobs` |
| Lịch sử chạy | `GET /api/platform/jobs/runs?jobKey&status&from&to&page&size` |

## 6. Giới hạn đã biết
- Chưa có khóa phân tán: nếu chạy nhiều bản ứng dụng thì mỗi bản chạy job riêng (cột "Máy chạy" giúp nhận ra).
- Chưa có nút chạy ngay / tạm dừng; chưa có cảnh báo tự động khi job lỗi.
- Giao diện chưa được chạy thử với dữ liệu thật (mới kiểm tra biên dịch).

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-26 | Tạo trang | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
