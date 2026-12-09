# Danh mục & pháp lý

| | |
|---|---|
| **Đường dẫn** | `/catalog` |
| **Menu** | Hệ thống › Danh mục & pháp lý |
| **Quyền cần có** | Vào page: một trong `CATALOG_READ`, `LEGAL_PARAMETER_READ` (route); menu hiện nếu có một trong bốn quyền `CATALOG_READ/WRITE`, `LEGAL_PARAMETER_READ/WRITE`. READ danh mục: ADMIN, HR, MANAGER, EMPLOYEE; WRITE danh mục và cả hai quyền pháp lý: ADMIN, HR |
| **Mã nguồn** | `src/pages/CatalogPage.tsx` |
| **Backend** | Module `catalog` (CO-21, CO-22) — `src/main/java/vn/crewlink/catalog/README.md` |

## 1. Mục đích
Hai việc cho từng công ty: (1) quản lý **danh mục dùng chung** (loại hợp đồng, loại nghỉ, ca làm việc, ngày lễ) để các module khác tham chiếu; (2) công bố **tham số pháp lý có hiệu lực theo ngày** (tỷ lệ BHXH, lương tối thiểu vùng, bậc thuế TNCN) mà chạy lương và tính thuế đọc. Page có hai tab: **Danh mục** và **Tham số pháp lý**.

## 2. Nghiệp vụ và quy tắc
**Danh mục (CO-21)**
- Bốn loại: **Loại hợp đồng**, **Loại nghỉ**, **Ca làm việc**, **Ngày lễ**. Hệ thống không có dữ liệu mặc định; mỗi công ty tự khai báo.
- Mã (**Mã**) duy nhất theo công ty + loại và **không đổi sau khi tạo**. Tạo trùng: 409.
- Theo backend: ngày lễ bắt buộc có ngày; ca làm bắt buộc có giờ bắt đầu và kết thúc; loại hợp đồng/nghỉ không có ngày giờ. Form trên giao diện hiện chỉ có Loại, Mã, Tên, Hoạt động nên **chưa nhập được ngày lễ hoặc giờ ca** (xem mục 6); tạo ngày lễ/ca theo form hiện tại có thể bị máy chủ từ chối 400.
- Đặt **Hoạt động = Không** (Tắt) vẫn giữ mã để hồ sơ lịch sử còn tham chiếu. Danh sách ngày lễ đang hoạt động được engine chấm công dùng để xếp ngày `HOLIDAY`; đổi danh mục không tự tính lại công.
- Đọc cần `CATALOG_READ`, ghi cần `CATALOG_WRITE`; form **Thêm** chỉ hiện khi có quyền ghi.

**Tham số pháp lý (CO-22)**
- Bốn tham số: **Tỷ lệ BHXH nhân viên**, **Tỷ lệ BHXH doanh nghiệp** (đơn vị %), **Lương tối thiểu vùng** (VND, theo **Vùng** như I, II...), **Bậc thuế TNCN** (% theo khoảng thu nhập).
- Giá trị **không được seed**: ô trống nghĩa là "chưa cấu hình", hệ thống không dùng số mặc định. Thiếu tham số thì tính lương/thuế liên quan sinh phiếu lỗi (`ERROR`) thay vì tự đoán. Người quản trị phải nhập từ văn bản pháp lý đã kiểm tra, vì vậy **Căn cứ** và **Nguồn URL** là bắt buộc (URL phải hợp lệ).
- Hiệu lực theo ngày quy ước `[từ, đến)`. Thêm phiên bản mới của cùng tham số/vùng/bậc sẽ đóng phiên bản đang mở trước đó; hệ thống chặn khoảng hiệu lực trùng và bậc thuế chồng lấn (409).
- **Không sửa hay xóa được** giá trị đã công bố; muốn đổi thì công bố phiên bản mới có ngày hiệu lực mới. Bản cũ giữ để đối soát.
- Ngày áp dụng quyết định bảng nào được hiển thị: bảng chỉ liệt kê phiên bản hiệu lực tại **Ngày áp dụng**.
- Chạy lương lấy tham số hiệu lực tại ngày cuối kỳ, nên nhập đủ tham số cho tháng cần tính trước khi chạy lương.

## 3. Hướng dẫn sử dụng
### 3.1. Xem và thêm mục danh mục
1. Chọn **Công ty đang thao tác** (ô chọn ở đầu thanh menu bên trái, chỉ hiện khi hệ thống có hơn một công ty); vào tab **Danh mục**.
2. Dùng ô **Lọc theo loại** để thu hẹp bảng (cột Loại, Mã, Tên, Ngày lễ, Trạng thái).
3. Có quyền ghi: điền **Loại**, **Mã**, **Tên**, **Hoạt động** (Có/Không) rồi bấm **Thêm**. Thành công: "Đã thêm danh mục".

### 3.2. Xem tham số pháp lý tại một ngày
1. Tab **Tham số pháp lý**, chọn **Ngày áp dụng** (mặc định hôm nay).
2. Bảng hiện Tham số, Vùng, Giá trị, Đơn vị, Hiệu lực (từ → đến hoặc "hiện tại"), Căn cứ.

### 3.3. Công bố phiên bản tham số mới
1. Có `LEGAL_PARAMETER_WRITE`: điền **Tham số**, **Vùng** (chỉ cần với lương tối thiểu vùng), **Giá trị**, **Đơn vị** (% hoặc VND), **Từ ngày**, **Căn cứ** (số hiệu văn bản), **Nguồn URL**.
2. Bấm **Thêm**. Thành công: "Đã thêm tham số".
3. Không cần nhập ngày kết thúc: phiên bản mới tự đóng phiên bản đang mở.

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Danh mục & pháp lý**, **Hai tab**, **Danh sách**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| "Chọn công ty để xem danh mục." | Chưa chọn công ty | Chọn ở ô **Công ty đang thao tác** trên thanh menu bên trái |
| Thẻ **Hoạt động** / **Tắt** | Trạng thái mục danh mục | — |
| 409 trùng mã / chồng lấn hiệu lực | Mã đã có, hoặc khoảng hiệu lực/bậc thuế chồng | Đổi mã; chỉnh Từ ngày và khoảng bậc |
| 400 | Dữ liệu sai (ví dụ ngày lễ thiếu ngày) | Sửa theo thông báo máy chủ |
| 403 | Thiếu quyền hoặc grant COMPANY của công ty | Liên hệ quản trị |
| Tab trống | Chưa cấu hình tham số ở ngày đó | Công bố tham số |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Xem danh mục (có lọc loại) | `GET /api/catalog/tenants/{tenantId}/items?kind=` |
| Thêm danh mục | `POST /api/catalog/tenants/{tenantId}/items` |
| Xem tham số tại ngày | `GET /api/catalog/tenants/{tenantId}/legal-parameters?atDate=` |
| Tải lịch sử | `GET /api/catalog/tenants/{tenantId}/legal-parameters/history` |
| Thêm tham số | `POST /api/catalog/tenants/{tenantId}/legal-parameters` |

## 6. Giới hạn đã biết
- Không sửa được mục danh mục từ giao diện, dù API `PUT .../items/{id}` có sẵn (API client có `updateItem` nhưng page chưa gọi).
- Form danh mục chưa có trường **ngày lễ** và **giờ bắt đầu/kết thúc ca**; cột **Ngày lễ** chỉ hiển thị. Chưa kiểm chứng việc tạo HOLIDAY/WORK_SHIFT qua form này có bị từ chối hay không.
- Nút **Tải lịch sử** gọi API lịch sử nhưng kết quả không được hiển thị ở đâu trên page (dữ liệu lấy về không có bảng hiển thị).
- Form tham số pháp lý chưa có ô nhập khoảng bậc thuế (từ/đến thu nhập), nên chưa tạo được **Bậc thuế TNCN** đầy đủ từ giao diện (chưa kiểm chứng phản hồi máy chủ).
- Form chưa cho nhập **Đến ngày**; backend tự đóng phiên bản trước khi có bản sau.
- Chưa kiểm chứng: thông báo cụ thể cho lỗi 400/409 ở các ca trên.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-23 | Ô chọn công ty chuyển lên thanh trên cùng dùng chung cho mọi trang | |
| 2026-10-26 | Cập nhật cho khớp giao diện: ô **Công ty đang thao tác** nằm ở đầu thanh menu bên trái | |
| 2026-10-26 | Bỏ mô tả bộ lọc **Công ty** trong page (công ty chọn ở thanh menu bên trái) | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
