# Bảng lương

| | |
|---|---|
| **Đường dẫn** | `/payroll` |
| **Menu** | Lương & báo cáo › Bảng lương |
| **Quyền cần có** | `PAYROLL_READ` để vào page (mặc định: ADMIN, HR). Các nút ghi cần thêm `PAYROLL_RUN` (ADMIN, HR), `PAYROLL_LOCK` (chỉ ADMIN), `PAYROLL_CONFIGURE` (ADMIN, HR), `PAYROLL_EXPORT` (chỉ ADMIN, cho nút **Xuất chuyển khoản**). Tab **Phân tích tác động** cần thêm `GRAPH_PAYROLL_QUERY` (ADMIN, HR); nút **Vì sao?** ở phiếu cần `GRAPH_LINEAGE_QUERY` (ADMIN, HR) |
| **Mã nguồn** | `src/pages/PayrollPage.tsx` (component con `RunsTab`, `ComponentsTab`, `ImpactTab`, `PayslipLines` nằm cùng file; ngăn "Vì sao?" ở `src/components/PayslipLineageDrawer.tsx`) |
| **Backend** | Module `payroll` — `src/main/java/vn/crewlink/payroll/README.md`, `docs/api-reference.md` |

## 1. Mục đích
Page cho HR/kế toán chạy lương hằng tháng từ bảng công đã chốt, xem và giải thích từng phiếu lương, rồi khóa kỳ khi đã duyệt. Page cũng là nơi cấu hình các thành phần lương (lương theo công, phụ cấp, BHXH...) bằng công thức có phiên bản theo ngày hiệu lực. Có ba tab: **Kỳ lương**, **Thành phần & công thức** và **Phân tích tác động** (tab thứ ba chỉ hiện khi có quyền `GRAPH_PAYROLL_QUERY`). Phiếu lương cá nhân của nhân viên xem ở page [my-payslips](./my-payslips.md).

Chọn **Công ty đang thao tác** (ô chọn ở đầu thanh menu bên trái, chỉ hiện khi hệ thống có hơn một công ty) trước; các tab chỉ hiện sau khi đã chọn công ty (nếu tài khoản chỉ có một công ty, hệ thống tự chọn).

## 2. Nghiệp vụ và quy tắc
**Chạy lương và kỳ lương**
- Đầu vào lương chỉ là dữ liệu đã chốt: bảng công tháng đã chốt, mức lương hiệu lực (page Lương & phụ cấp) và tham số pháp lý (page Danh mục & pháp lý). Bảng công tháng đó chưa chốt thì không tính được (409 "Bảng công tháng M/YYYY chưa chốt").
- Chưa có thành phần lương nào hiệu lực cho kỳ thì không tính được (409 "Chưa cấu hình thành phần lương hiệu lực cho kỳ này"). Hãy cấu hình ở tab Thành phần & công thức trước.
- Mỗi tháng của mỗi công ty chỉ có một kỳ lương. Bấm **Tính lương** lại cho cùng tháng khi kỳ còn **Nháp** sẽ xóa phiếu cũ và tính lại; làm được bao nhiêu lần tùy ý cho đến khi khóa. Hệ thống chặn chạy song song cùng tháng.
- Kỳ **Đã khóa** là bất biến: tính lại hoặc khóa lần nữa đều bị từ chối (409 "Kỳ lương đã khóa").
- Chỉ nhân viên đang `ACTIVE` và có hồ sơ lương hiệu lực tại ngày cuối kỳ mới được tính; những người bị bỏ qua được liệt kê thành các cảnh báo màu vàng ngay sau khi tính.
- Công thức của từng thành phần lấy theo phiên bản hiệu lực tại **ngày cuối kỳ**, nên tính lại một kỳ cũ vẫn cho kết quả đúng với công thức thời điểm đó.
- Lỗi của một nhân viên (công thức lỗi, thiếu tham số pháp lý như biểu thuế...) không làm hỏng cả kỳ: nhân viên đó có phiếu trạng thái `ERROR` kèm thông điệp, người còn lại vẫn được tính.
- **Phiếu `ERROR` chặn khóa kỳ**: bấm **Khóa kỳ** khi còn phiếu lỗi bị từ chối (409 "Còn phiếu lương lỗi; xử lý rồi tính lại trước khi khóa"). Cách xử lý: sửa nguyên nhân (công thức, lương, tham số pháp lý), rồi **Tính lương** lại.
- **Khóa kỳ chỉ ADMIN** (`PAYROLL_LOCK`); HR chạy được lương nhưng không thấy nút **Khóa kỳ**. Khóa là hành động không hoàn tác từ giao diện.
- **Cờ lệch so với kỳ trước**: với nhân viên có phiếu OK ở tháng trước, hệ thống tính % chênh thực lĩnh; vượt **Cảnh báo lệch (%)** (mặc định 20) thì phiếu gắn nhãn **Lệch**. Cờ chỉ để rà soát, không chặn khóa.
- Số tiền tính bằng số thập phân chính xác, mỗi thành phần làm tròn 2 chữ số; muốn làm tròn đồng thì dùng `ROUND(...)` trong công thức.

**Thành phần và công thức**
- Thành phần có **Loại**: Thu nhập (cộng vào thu nhập), Khấu trừ, Hiển thị (chỉ hiện trên phiếu, ví dụ BHXH doanh nghiệp đóng).
- Mã thành phần dạng snake_case: chữ thường, số, dấu gạch dưới, bắt đầu bằng chữ, dài 2–60 ký tự (sai thì form báo "Dạng snake_case"). Mã trùng thành phần khác: 409 "Mã thành phần đã tồn tại"; trùng tên biến hệ thống: 400.
- Công thức là ngôn ngữ biểu thức an toàn do hệ thống tự phân tích, không chạy mã tùy ý: số, biến, `+ - * /`, ngoặc, so sánh (trả 1 hoặc 0), các hàm `MIN`, `MAX`, `ROUND`, `FLOOR`, `CEIL`, `ABS`, `IF(đk, a, b)`, `THUE_LUY_TIEN(x)` (thuế lũy tiến theo biểu thuế ở page Danh mục & pháp lý). Tối đa 2000 ký tự, lồng tối đa 40 cấp.
- Công thức có thể dùng mã thành phần khác làm biến. Biến không tồn tại hoặc **vòng lặp** (A dùng B, B dùng A) bị từ chối ngay khi lưu (400), không đợi đến lúc chạy lương.
- **Biến hệ thống** hiển thị ở thẻ "Biến dùng được trong công thức" (lấy từ máy chủ). Theo README backend gồm: `luong_cb`, `phu_cap`, `cong_chuan`, `cong_thuc_te`, `gio_lam`, `ngay_giai_trinh`, `ngay_nghi_huong_luong`, `ngay_vang`, `gio_ot_thuong`, `gio_ot_nghi`, `gio_ot_le`, `gio_dem`, `phut_di_muon`, `phut_ve_som`, và `tl_bhxh_nv`, `tl_bhxh_dn` (hai biến sau chỉ có khi công ty đã nhập tham số pháp lý BHXH tương ứng; thiếu thì phiếu liên quan thành `ERROR`).
- **Biến lấy từ chính sách theo cấp**: `he_so_luong` (hệ số lương, chính sách loại Lương), `he_so_ot_thuong`, `he_so_ot_nghi`, `he_so_ot_le` (hệ số làm thêm giờ ngày thường/ngày nghỉ/ngày lễ, chính sách Làm thêm giờ) và `phu_cap_chinh_sach` (phụ cấp theo chính sách, VND). Engine lấy chính sách có hiệu lực của từng nhân viên **tại ngày cuối kỳ** (cụ thể nhất thắng: nhân viên › vị trí › đơn vị › công ty; xem page Chính sách). Chỉ các loại chính sách mà công thức hiệu lực thực sự dùng mới được tra. Nhân viên không có chính sách hiệu lực (hoặc chính sách thiếu giá trị cần dùng) thì biến vắng mặt và phiếu của người đó là `ERROR` kèm thông báo nêu loại chính sách; hệ thống không tự đặt giá trị mặc định. Nguồn chính sách đã dùng được lưu cùng phiếu (API chi tiết phiếu trả thêm `policySources`), giao diện hiện chưa hiển thị riêng phần này.
- **Phiên bản có ngày hiệu lực**: sửa công thức = thêm phiên bản mới, không ghi đè. Ngày hiệu lực phải sau phiên bản hiện tại (409 "Ngày hiệu lực phải sau phiên bản hiện tại"), phiên bản cũ được đóng lại và vẫn giữ để tính lại kỳ lịch sử.
- **Bộ mẫu chuẩn** (lương theo công, phụ cấp, OT 150/200/300%, phụ cấp đêm, BHXH) chỉ áp được khi công ty chưa có thành phần nào (409 "Công ty đã có thành phần lương; không áp bộ mẫu").

**Phân tích tác động và thứ tự tính (đồ thị)**
- Dữ liệu lấy từ đồ thị Neo4j, được cập nhật từ các thay đổi công thức qua sự kiện; sau khi sửa công thức có thể trễ vài giây mới thấy.
- Chọn một **thành phần lương** hoặc một **biến đầu vào** để xem những thành phần nào phụ thuộc vào nó, trực tiếp hay gián tiếp (bảng **Cấp phụ thuộc**), và số nhân viên bị ảnh hưởng. Ô **Ngày áp dụng** (mặc định hôm nay) chọn phiên bản công thức và chính sách hiệu lực tại ngày đó, nên xem được tác động của cấu hình cũ hoặc sắp có hiệu lực.
- Với **biến lấy từ chính sách** (hệ số làm thêm giờ, phụ cấp theo chính sách, hệ số lương), số nhân viên bị ảnh hưởng chỉ gồm người có chính sách áp dụng tại ngày đó, và bảng **Nhóm nhân viên** chia theo cấp gán (công ty, đơn vị, vị trí, cá nhân) kèm tên chính sách và số người. Với thành phần/biến còn lại, số nhân viên vẫn là toàn bộ nhân viên đang làm việc; nếu không công thức nào dùng mục đó tại ngày đã chọn thì là 0.
- **Thứ tự tính tại ngày đã chọn** là thứ tự engine lương sẽ tính các thành phần (thành phần được dùng đến luôn tính trước), theo phiên bản công thức hiệu lực tại ngày đó; cảnh báo vòng cũng xét theo ngày này.
- Thẻ đỏ/xanh ở đầu tab cho biết đồ thị phụ thuộc có **vòng** hay không. Khi lưu công thức, hệ thống đã chặn vòng lặp (400), nên thẻ đỏ chỉ xuất hiện nếu dữ liệu đồ thị bị lệch.
- **Vì sao?** (ngăn chi tiết phiếu, cần `GRAPH_LINEAGE_QUERY`): với mỗi dòng lương cho biết công thức và phiên bản đã dùng, bảng công tháng đã chốt, các ngày công, log chấm công và đơn đã duyệt tạo nên giá trị đầu vào. Chỉ hiển thị nguồn gốc, số tiền vẫn lấy từ phiếu. Chỉ có với kỳ **đã khóa** (đồ thị truy vết được dựng lúc khóa kỳ).

### File chuyển khoản lương
- Chỉ xuất cho kỳ **đã khóa**; kỳ nháp bị máy chủ từ chối (409) vì còn đổi được.
- Quyền xuất tách khỏi quyền xem vì file chứa số tài khoản đã giải mã; mỗi lần tải được ghi vào nhật ký thay đổi với hành động `EXPORTED`.
- Chỉ lấy **tài khoản nhận lương chính chưa hủy** của nhân viên. Nhân viên thực lĩnh ≤ 0 hoặc chưa có tài khoản chính bị loại và liệt kê ở hộp xem trước (hộp xem trước không hiện số tài khoản).
- Số tiền làm tròn đến đồng (VND); tổng sau làm tròn có thể lệch tổng thực lĩnh vài đồng, giá trị lệch hiện ở **Chênh lệch làm tròn**.
- Tên người thụ hưởng viết hoa không dấu; nội dung chuyển khoản là `LUONG THANG MM/YYYY <mã nhân viên>`. Số tài khoản trong Excel lưu dạng chữ để không mất số 0 đầu.
- Cột là mẫu chung (STT, Mã NV, Họ tên, Tên người thụ hưởng, Số tài khoản, Ngân hàng, Mã ngân hàng, Chi nhánh, Số tiền, Nội dung), chưa theo định dạng riêng của một ngân hàng cụ thể.

**Phạm vi dữ liệu**: danh sách phiếu của một kỳ chỉ gồm nhân viên mà tài khoản được xem (toàn công ty, chính mình hoặc cây đơn vị mình quản lý); mở phiếu của nhân viên ngoài phạm vi bị chặn. Danh sách/tổng kỳ lương, báo cáo chi phí/BHXH và file chuyển khoản là số liệu toàn công ty nên vẫn cần phạm vi toàn công ty. Không xác định được cây quản lý (Neo4j lỗi) thì trả 503.

## 3. Hướng dẫn sử dụng
### 3.1. Cấu hình thành phần lương (lần đầu)
1. Chọn công ty, mở tab **Thành phần & công thức** (cần `PAYROLL_CONFIGURE`).
2. Nếu danh sách trống, bấm **Áp bộ mẫu chuẩn (lương theo công, phụ cấp, BHXH)**. Bộ mẫu có hiệu lực từ ngày 01/01 của năm hiện tại. Hoặc tự tạo ở bước 3.
3. Ở thẻ **Thêm thành phần**: nhập **Mã**, **Tên**, chọn **Loại**, **Hiệu lực từ**, nhập **Công thức** (ví dụ `luong_cb / cong_chuan * cong_thuc_te`), bấm **Tạo thành phần**.
4. Đối chiếu tên biến ở thẻ "Biến dùng được trong công thức" khi viết công thức.

### 3.2. Đổi công thức một thành phần
1. Ở bảng **Thành phần lương**, bấm **Phiên bản mới** ở dòng cần đổi.
2. Sửa **Công thức** (đã điền sẵn công thức hiện hành), chọn **Hiệu lực từ** sau phiên bản hiện tại.
3. Bấm **Lưu phiên bản**. Bấm mũi tên mở rộng dòng để xem lịch sử phiên bản (Phiên bản, Công thức, Từ ngày, Đến ngày).

### 3.3. Chạy lương
1. Tab **Kỳ lương**, thẻ **Tính lương nháp** (cần `PAYROLL_RUN`): chọn **Kỳ** (mặc định là tháng trước), **Công chuẩn** (mặc định 26), **Cảnh báo lệch (%)** (mặc định 20).
2. Bấm **Tính lương**. Thành công: "Đã tính bảng lương nháp", kỳ vừa tính được chọn sẵn, các cảnh báo hiện phía trên bảng.
3. Ở bảng **Các kỳ lương** xem Trạng thái, Nhân viên, Lỗi, Lệch bất thường, Tổng thực lĩnh. Nếu có lỗi hoặc lệch, xử lý rồi tính lại.

### 3.4. Xem phiếu và giải thích từng dòng
1. Chọn một kỳ ở bảng **Các kỳ lương** (nút radio đầu dòng). Thẻ "Phiếu lương kỳ MM/YYYY" liệt kê Mã, Họ tên, Thu nhập, Khấu trừ, Thực lĩnh, **So kỳ trước**, Ghi chú.
2. Bấm vào dòng phiếu có trạng thái OK để mở khung **Giải thích phiếu lương**: mỗi dòng cho biết Thành phần (kèm loại), **Công thức (v)** kèm số phiên bản đã dùng, **Giá trị đầu vào** (giá trị từng biến) và **Số tiền**. Dòng `ERROR` không bấm mở được; thông điệp lỗi nằm ở cột Ghi chú.

### 3.5. Khóa kỳ
1. Đảm bảo cột **Lỗi** của kỳ là 0 và đã rà các phiếu **Lệch**.
2. ADMIN bấm **Khóa kỳ** ở dòng kỳ **Nháp**, xác nhận "Khóa kỳ lương? Sau khi khóa không thể tính lại.".
3. Sau khi khóa, nhân viên mới thấy phiếu của kỳ này ở "Phiếu lương của tôi".

### 3.6. Xuất file chuyển khoản lương
1. Chỉ ADMIN (quyền `PAYROLL_EXPORT`) thấy nút **Xuất chuyển khoản**, và chỉ ở dòng kỳ đã **Đã khóa**.
2. Bấm nút để mở hộp thoại xem trước: **Số người được chi**, **Tổng số tiền chuyển (VND)**, **Chênh lệch làm tròn so với thực lĩnh**.
3. Nếu có cảnh báo "N người bị loại khỏi file", xem bảng lý do: "Chưa có tài khoản nhận lương chính" (bổ sung ở trang Hồ sơ Nhân viên rồi xuất lại) hoặc "Thực lĩnh không dương".
4. Bấm **Tải Excel** hoặc **Tải CSV** (đều bị tắt khi không có ai được chi). File đặt tên `chuyen-khoan-luong-<MM-YYYY>.xlsx|csv`.

### 3.7. Xem tác động của một thay đổi và thứ tự tính
1. Mở tab **Phân tích tác động** (cần `GRAPH_PAYROLL_QUERY`).
2. Chọn **thành phần hoặc biến đầu vào** ở ô "Chọn thành phần hoặc biến đầu vào" (gõ tên để tìm). Bảng hiện các thành phần bị ảnh hưởng theo cấp phụ thuộc ("Trực tiếp" hoặc "Gián tiếp (cấp N)") và số nhân viên bị ảnh hưởng.
3. Xem **Thứ tự tính hiện hành** để biết thành phần nào được tính trước/sau và nó dùng kết quả của thành phần nào.

### 3.8. Hỏi "Vì sao?" cho một dòng lương
1. Ở tab **Kỳ lương**, chọn kỳ **đã khóa**, mở phiếu của một nhân viên (khung **Giải thích phiếu lương**).
2. Bấm **Vì sao?** ở dòng cần hỏi. Ngăn bên phải hiển thị cây nguồn gốc: công thức (phiên bản), bảng công tháng, các ngày công, log chấm công (Vào/Ra, giờ, nguồn), đơn đã duyệt và lịch phân ca.
3. Dòng chỉ dùng lương cơ bản, phụ cấp hoặc tham số pháp lý chỉ có nhánh công thức (không có bảng công).

### Tour giới thiệu trang
Tour ngắn giới thiệu trang, các bước: **Bảng lương**, **Thứ tự làm**. Tour tự mở một lần khi quản trị viên (quyền `IAM_ADMIN` hoặc `ORG_UNIT_WRITE`) mở trang lần đầu trên trình duyệt, sau khi đã xem tour giới thiệu chung; bấm biểu tượng la bàn cạnh tiêu đề trang để chạy lại. Bước trỏ vào khu vực không hiển thị (thiếu quyền, chưa chọn công ty, chưa có dữ liệu) thì tự bỏ qua.

## 4. Trạng thái và thông báo thường gặp
| Tình huống | Ý nghĩa | Cách xử lý |
|---|---|---|
| Nhãn **Nháp** (vàng) | Kỳ chưa khóa, tính lại được | Rà soát rồi tính lại hoặc khóa |
| Nhãn **Đã khóa** (xanh) | Kỳ đã duyệt, bất biến | Không sửa được |
| 409 "Bảng công tháng M/YYYY chưa chốt" | Chưa chốt công | Chốt bảng công ở page Chấm công rồi tính lại |
| 409 "Chưa cấu hình thành phần lương hiệu lực cho kỳ này" | Không có thành phần nào hiệu lực | Cấu hình hoặc áp bộ mẫu |
| 409 "Thành phần X tham chiếu Y chưa có hiệu lực trong kỳ" | Thành phần phụ thuộc bắt đầu hiệu lực sau kỳ | Chỉnh ngày hiệu lực |
| Phiếu `ERROR` (thẻ đỏ ở Ghi chú) | Công thức hoặc tham số thiếu cho nhân viên đó | Sửa nguyên nhân rồi tính lại |
| 409 "Còn phiếu lương lỗi; xử lý rồi tính lại trước khi khóa" | Còn phiếu `ERROR` | Xử lý rồi tính lại |
| 409 "Kỳ lương đã khóa" | Thao tác trên kỳ đã khóa | Không thực hiện được |
| Ngăn Vì sao? báo "Chưa có dữ liệu truy vết cho dòng này" | Kỳ khóa trước khi có tính năng hoặc đồ thị chưa kịp cập nhật | Bấm **Thử lại** sau vài giây |
| Nhãn cam **Lệch** | Thực lĩnh chênh quá ngưỡng so với tháng trước | Kiểm tra lương, công; có thể hợp lệ |
| 403 | Thiếu quyền (ví dụ HR bấm khóa) | Nhờ ADMIN |
| Thẻ đỏ "Công thức đang tham chiếu vòng" (tab Phân tích tác động) | Đồ thị phụ thuộc có vòng, dữ liệu đồ thị lệch | Báo quản trị kiểm tra công thức và đối soát đồ thị |
| "Không tìm thấy dòng lương trong đồ thị truy vết" (Vì sao?) | Kỳ chưa khóa, hoặc kỳ khóa trước khi có tính năng truy vết, hoặc đồ thị chưa kịp cập nhật | Chờ vài giây; kỳ cũ cần quản trị phát lại sự kiện khóa kỳ |
| 503 ở tab Phân tích tác động hoặc Vì sao? | Dịch vụ đồ thị tạm thời không khả dụng; chạy lương vẫn bình thường | Thử lại sau |
| 503 "Chưa xác định được phạm vi nhân viên bạn quản lý..." | Dịch vụ sơ đồ tổ chức (Neo4j) tạm thời không khả dụng nên hệ thống không xác định được phạm vi xem; hệ thống từ chối thay vì cấp quyền rộng hơn | Thử lại sau; báo quản trị nếu kéo dài |

## 5. API liên quan
| Hành động trên giao diện | Endpoint |
|---|---|
| Tải danh sách kỳ lương | `GET /api/payroll/tenants/{tenantId}/runs` |
| Tính lương | `POST /api/payroll/tenants/{tenantId}/runs` |
| Khóa kỳ | `POST /api/payroll/tenants/{tenantId}/runs/{runId}/lock` |
| Danh sách phiếu của kỳ | `GET /api/payroll/tenants/{tenantId}/runs/{runId}/payslips` |
| Giải thích phiếu | `GET /api/payroll/tenants/{tenantId}/runs/{runId}/payslips/{employeeId}` |
| Xem thành phần | `GET /api/payroll/tenants/{tenantId}/components` |
| Tạo thành phần | `POST /api/payroll/tenants/{tenantId}/components` |
| Phiên bản mới | `POST /api/payroll/tenants/{tenantId}/components/{id}/versions` |
| Áp bộ mẫu chuẩn | `POST /api/payroll/tenants/{tenantId}/components/standard-template` |
| Biến dùng được | `GET /api/payroll/tenants/{tenantId}/variables` |
| Xem trước file chuyển khoản | `GET /api/payroll/tenants/{tenantId}/runs/{runId}/bank-file/preview` |
| Tải file chuyển khoản | `GET /api/payroll/tenants/{tenantId}/runs/{runId}/bank-file?format=xlsx\|csv` |
| Phân tích tác động của biến/thành phần | `GET /api/graph/tenants/{tenantId}/payroll/impact?code=` |
| Thứ tự tính hiện hành | `GET /api/graph/tenants/{tenantId}/payroll/order` |
| Kiểm tra vòng phụ thuộc | `GET /api/graph/tenants/{tenantId}/payroll/cycles` |
| Vì sao? (nguồn gốc một dòng lương) | `GET /api/graph/tenants/{tenantId}/payslip-lines/{lineId}/lineage` |

## 6. Giới hạn đã biết
- Chưa hỗ trợ (backend ghi là cố ý chưa làm): lương khoán theo sản phẩm, truy thu/truy lĩnh/tạm ứng/lương tháng 13, gán thành phần theo nhóm hoặc vị trí.
- Báo cáo chi phí lương và BHXH nằm ở trang Báo cáo (xem `reports.md`), không nằm ở trang này. Page không in hoặc tải phiếu lương.
- File chuyển khoản dùng mẫu chung, chưa theo định dạng riêng của một ngân hàng.
- Danh sách phiếu không có tìm kiếm, lọc hay phân trang phía giao diện.
- Page không hiển thị tổng "Thu nhập/Khấu trừ" của cả kỳ, chỉ Tổng thực lĩnh.
- Backend chưa mã hóa cột lương theo tenant và chưa có MFA riêng cho HR/kế toán (theo README module).
- Chưa kiểm chứng trên môi trường chạy thật: danh sách đầy đủ biến hệ thống hiển thị trên giao diện (lấy động từ máy chủ) và thông điệp lỗi chính xác của từng ca `ERROR`.
- Nút **Phiên bản mới** và form tạo thành phần chỉ hiện khi có `PAYROLL_CONFIGURE`; ràng buộc 400 cho công thức sai do máy chủ trả, giao diện chỉ hiển thị thông điệp.

- Phân tích tác động: số nhân viên bị ảnh hưởng là toàn công ty (chưa có chính sách gán thành phần theo nhóm); `impact` và vòng chỉ phản ánh phiên bản công thức mới nhất, chỉ thứ tự tính theo ngày (hôm nay). Chưa chọn được ngày trên giao diện.
- "Vì sao?": kỳ lương khóa trước khi có tính năng chưa có dữ liệu truy vết; liên kết ngày công → log/đơn được dựng lại từ bảng công đã chốt (không phải bản ghi lúc tính công); hồ sơ lương và tham số pháp lý chưa là một nhánh trong cây.
- Tab Phân tích tác động và ngăn Vì sao? đã kiểm trên trình duyệt với backend và dữ liệu mẫu (kể cả màn hình hẹp: bảng cuộn ngang trong thẻ); thời gian phản hồi trên dữ liệu staging chưa được đo. Dữ liệu đồ thị trễ vài giây sau khi sửa công thức nên thứ tự tính có thể báo "Chưa có thành phần lương hiệu lực" ngay sau khi nạp bộ mẫu — tải lại sau vài giây.

## 7. Nhật ký thay đổi
| Ngày | Thay đổi | PR |
|---|---|---|
| 2026-10-14 | Tạo wiki lần đầu, mô tả hiện trạng page | — |
| 2026-10-14 | Thêm nút **Xuất chuyển khoản** (xem trước người bị loại, tải Excel/CSV, quyền `PAYROLL_EXPORT`); báo cáo chi phí/BHXH chuyển sang trang Báo cáo | [#8](https://github.com/SiteForceOS/crewlink-reactjs/pull/8) |
| 2026-10-20 | Thêm tab **Phân tích tác động** (tác động của biến/thành phần, thứ tự tính, cảnh báo vòng) và nút **Vì sao?** ở phiếu lương (nguồn gốc dòng lương) | [#19](https://github.com/SiteForceOS/crewlink-reactjs/pull/19), [#22](https://github.com/SiteForceOS/crewlink-reactjs/pull/22) |
| 2026-10-23 | Ô chọn công ty chuyển lên thanh trên cùng dùng chung cho mọi trang | |
| 2026-10-25 | Tab **Phân tích tác động**: thêm ô chọn ngày áp dụng, nhóm nhân viên bị ảnh hưởng theo chính sách và cấp gán | |
| 2026-10-26 | Cập nhật cho khớp giao diện: ô **Công ty đang thao tác** nằm ở đầu thanh menu bên trái | |
| 2026-10-26 | Tab Phân tích tác động: ba bảng cuộn ngang trên màn hình hẹp; ngăn Vì sao? báo thân thiện khi chưa có dữ liệu truy vết; ghi nhận đã kiểm trên trình duyệt (#90) | |
| 2026-10-26 | Bổ sung mô tả biến lấy từ chính sách theo cấp (hệ số lương, hệ số OT, phụ cấp chính sách) và cách phiếu báo lỗi khi thiếu chính sách | |
| 2026-10-26 | Thêm quy tắc phạm vi dữ liệu theo cây tổ chức và thông báo 503 | |
| 2026-12-09 | Thêm tour giới thiệu trang (nút la bàn cạnh tiêu đề) | — |
