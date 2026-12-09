# Sức khỏe đồ thị

| | |
|---|---|
| **Đường dẫn** | `/admin/graph` |
| **Menu** | Hệ thống › Sức khỏe đồ thị |
| **Quyền cần có** | `GRAPH_RECONCILE` (vai trò mặc định: ADMIN) |
| **Mã nguồn** | `src/pages/GraphHealthPage.tsx`, `src/api/rosterApi.ts` |
| **Backend** | Module `graph` — `GET /api/graph/sync-latency`, `POST /api/graph/reconcile` |

## 1. Mục đích
Kiểm tra đồ thị Neo4j có theo kịp dữ liệu gốc không và chạy đối soát cho một công ty.

## 2. Nghiệp vụ và quy tắc
- Độ trễ đồng bộ vượt 5 giây ở p95 thì hiện cảnh báo.
- Hệ thống tự đối soát mỗi đêm lúc 02:15; trang này chỉ hiện kết quả lần bạn vừa chạy.

## 3. Hướng dẫn sử dụng
### 3.1. Chạy đối soát
1. Chọn công ty.
2. Bấm **Chạy đối soát công ty này** và xác nhận.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Sức khỏe đồ thị**, **Chạy đối soát**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Không chạy được đối soát | Neo4j tạm ngưng hoặc thiếu quyền công ty | Thử lại sau, kiểm tra dịch vụ đồ thị |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Chỉ số độ trễ | `GET /api/graph/sync-latency?minutes=60` |
| Đối soát | `POST /api/graph/reconcile?tenantId=` |

## 6. Giới hạn đã biết
- Backend chưa lưu lịch sử các lần đối soát nên trang không có biểu đồ xu hướng.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-23 | Tạo trang | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
