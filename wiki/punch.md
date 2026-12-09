# Chấm công của tôi

| | |
|---|---|
| **Đường dẫn** | `/punch` |
| **Menu** | Chấm công & phép › Chấm công của tôi |
| **Quyền cần có** | `ATTENDANCE_PUNCH` và tài khoản gắn hồ sơ nhân viên |
| **Mã nguồn** | `src/pages/MyPunchPage.tsx` (+ `QrPunchForm.tsx` khi bật cờ QR) |
| **Backend** | Module `attendance` — `POST /api/attendance/tenants/{t}/punches/gps` và `/punches/qr` |

## 1. Mục đích
Nhân viên tự chấm công vào hoặc ra ca trên điện thoại bằng định vị GPS tại công trình, hoặc quét mã QR ở cổng.

## 2. Nghiệp vụ và quy tắc
- Nút tự đổi giữa **Vào ca** và **Ra ca** theo lượt chấm gần nhất trong ngày.
- Trang tính khoảng cách đến các công trình có tọa độ và gợi ý "trong vùng" hoặc "ngoài vùng" theo bán kính. Đây chỉ là gợi ý; máy chủ quyết định lượt chấm có hợp lệ không và trả lỗi nếu bị từ chối.
- Mỗi lần bấm sinh một mã sự kiện riêng nên bấm lại khi mạng lỗi không tạo lượt chấm trùng.

## 3. Hướng dẫn sử dụng
### 3.1. Chấm công bằng GPS
1. Mở trang, cho phép trình duyệt dùng vị trí.
2. Kiểm tra công trình được chọn (mặc định là công trình gần nhất).
3. Bấm **Vào ca** hoặc **Ra ca**.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Chấm công của tôi**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Chưa được cấp quyền vị trí | Trình duyệt chặn vị trí | Bật quyền vị trí rồi bấm **Thử lại**, hoặc quét QR |
| Ngoài vùng | Xa công trình hơn bán kính | Đến gần công trình; máy chủ có thể từ chối lượt chấm |
| Tài khoản chưa gắn hồ sơ nhân viên | Không có nhân viên để chấm | Nhờ HR gắn hồ sơ, hoặc dùng trang Chấm công để chấm hộ |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Vào ca, Ra ca | `POST /api/attendance/tenants/{t}/punches/gps` |
| Quét QR | `POST /api/attendance/tenants/{t}/punches/qr` |
| Lượt chấm hôm nay | `GET /api/attendance/tenants/{t}/punches` |

## 6. Giới hạn đã biết
- Chưa có chấm công bằng Wifi trên trang này.
- Chưa có chế độ ngoại tuyến hoặc ghi lý do khi ngoài vùng.
- Chưa kiểm thử trên thiết bị thật; phụ thuộc quyền vị trí của trình duyệt.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-23 | Tạo trang | |
| 2026-10-26 | Cập nhật tên nhóm/mục menu theo thanh menu hiện tại (nhóm Tổ chức, Nhân sự, Đội nhóm, Chấm công & phép, Lương & báo cáo, Hệ thống) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
