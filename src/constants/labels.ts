/** Nhãn tiếng Việt cho các mã trạng thái/loại do backend trả về; UI không hiển thị mã thô cho người dùng. */
const make = (labels: Record<string, string>) => (value?: string | null) => (value ? labels[value] ?? value : '');

export const statusLabel = make({
	ACTIVE: 'Đang hoạt động', DISABLED: 'Đã khóa', DRAFT: 'Nháp', RETIRED: 'Ngừng áp dụng',
	PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Từ chối', CANCELLED: 'Đã hủy', ACCEPTED: 'Đã chấp nhận',
	PENDING_SIGNATURE: 'Chờ ký', SIGNED: 'Đã ký', COMPLETED: 'Hoàn tất', FAILED: 'Thất bại', SENT: 'Đã gửi', DELIVERED: 'Đã chuyển',
	OPEN: 'Đang mở', CLOSED: 'Đã đóng', LOCKED: 'Đã khóa', AVAILABLE: 'Sẵn sàng',
	PENDING_TEAM: 'Chờ tổ trưởng xác nhận', TEAM_CONFIRMED: 'Tổ trưởng đã xác nhận', MANAGER_CONFIRMED: 'Quản lý đã xác nhận',
});

export const shiftModeLabel = make({ FIXED: 'Cố định', ROTATING: 'Luân phiên' });
export const punchDirectionLabel = make({ IN: 'Vào', OUT: 'Ra' });
export const punchSourceLabel = make({ FACE: 'Khuôn mặt', WIFI: 'Wifi', QR: 'Mã QR', DEVICE: 'Máy chấm công', MANUAL: 'Nhập tay', GPS: 'Định vị GPS', WEB: 'Chấm trên web' });
/** Loại đơn nghỉ/đơn từ (kèm giải trình quên chấm công) trong cây nguồn gốc dòng lương. */
export const requestKindLabel = make({
	ANNUAL: 'Phép năm', UNPAID: 'Nghỉ không lương', STATUTORY: 'Nghỉ chế độ', BUSINESS_TRIP: 'Công tác', OVERTIME: 'Làm thêm', LATE: 'Đi muộn có đơn',
	EARLY: 'Về sớm có đơn', EXPLANATION: 'Giải trình quên chấm công',
});

/** Đầu vào của dòng lương lấy từ hồ sơ lương / tham số pháp lý trong cây nguồn gốc ("Vì sao?"). */
export const lineageInputLabel = make({
	luong_cb: 'Lương cơ bản', phu_cap: 'Phụ cấp', tl_bhxh_nv: 'Tỷ lệ BHXH người lao động', tl_bhxh_dn: 'Tỷ lệ BHXH doanh nghiệp', THUE_LUY_TIEN: 'Biểu thuế lũy tiến',
});
/** Mã tham số pháp lý (catalog) → tên hiển thị. */
export const legalParameterLabel = make({
	SOCIAL_INSURANCE_EMPLOYEE_RATE: 'Tỷ lệ BHXH người lao động', SOCIAL_INSURANCE_EMPLOYER_RATE: 'Tỷ lệ BHXH doanh nghiệp', PERSONAL_INCOME_TAX_BRACKET: 'Bậc thuế thu nhập cá nhân',
});

export const fileKindLabel = make({ AVATAR: 'Ảnh đại diện', DOCUMENT: 'Tài liệu', CONTRACT: 'Hợp đồng', MEDIA_IMAGE: 'Hình ảnh', MEDIA_VIDEO: 'Video' });

export const auditActionLabel = make({
	CREATED: 'Tạo mới', UPDATED: 'Cập nhật', DELETED: 'Xóa', SUBMITTED: 'Gửi duyệt', CLOSED: 'Đóng', SIGNATURE_REQUESTED: 'Yêu cầu ký',
	SIGNED: 'Đã ký', COMPLETED: 'Hoàn tất', DISABLED: 'Khóa', CALCULATED: 'Tính toán', EXPORTED: 'Xuất dữ liệu', KEY_ROTATED: 'Đổi khóa mã hóa',
	LOCKED: 'Khóa', MANAGER_CONFIRMED: 'Quản lý xác nhận', MANUAL_CREATED: 'Nhập tay', MAPPED: 'Ánh xạ', RECALCULATED: 'Tính lại',
	RETURNED: 'Trả lại', TEAM_CONFIRMED: 'Tổ trưởng xác nhận', VERSION_ADDED: 'Thêm phiên bản', VOIDED: 'Hủy bỏ',
	PINNED: 'Ghim', UNPINNED: 'Bỏ ghim', HIDDEN: 'Ẩn', UNHIDDEN: 'Bỏ ẩn', WITHDRAWN: 'Rút khỏi hàng chờ', APPROVED: 'Duyệt',
	REJECTED: 'Từ chối', PUBLISHED: 'Xuất bản', ARCHIVED: 'Lưu trữ',
});

export const toOptions = (values: string[], label: (value?: string | null) => string) => values.map(value => ({ value, label: label(value) }));

/** Cấp gán chính sách và loại chính sách, dùng khi hiển thị nhóm nhân viên bị ảnh hưởng. */
export const policyLevelLabel = make({ TENANT: 'Công ty', ORG_UNIT: 'Đơn vị', POSITION: 'Vị trí', EMPLOYEE: 'Cá nhân' });
export const policyTypeLabel = make({ SALARY: 'Lương', OVERTIME: 'Làm thêm', ALLOWANCE: 'Phụ cấp', LEAVE: 'Quỹ phép' });
/** Bảng tin & blog (module `post`). */
export const visibilityLabel = make({ COMPANY: 'Toàn công ty', GROUP: 'Nhóm', PRIVATE: 'Riêng tư' });
/** ADR-002: ý nghĩa từng phạm vi hiển thị; nhóm là đơn vị tổ chức (phòng ban) vì hệ thống chưa có module Groups. */
export const visibilityHint = make({
	COMPANY: 'Mọi nhân viên trong công ty',
	GROUP: 'Chỉ thành viên một nhóm (phòng ban và đơn vị con)',
	PRIVATE: 'Chỉ tác giả và người có quyền quản trị',
});
/** Phạm vi blog: chỉ COMPANY và PUBLIC. */
export const blogVisibilityLabel = make({ COMPANY: 'Nội bộ công ty', PUBLIC: 'Công khai' });
export const blogVisibilityHint = make({
	COMPANY: 'Mọi nhân viên trong công ty đều đọc được',
	PUBLIC: 'Thêm người ngoài công ty đọc được qua liên kết, không cần đăng nhập',
});
export const blogStatusLabel = make({
	DRAFT: 'Bản nháp', PENDING_REVIEW: 'Chờ duyệt', PUBLISHED: 'Đã xuất bản', REJECTED: 'Bị từ chối', ARCHIVED: 'Đã lưu trữ',
});
export const reactionLabel = make({ LIKE: 'Thích', LOVE: 'Yêu thích', HAHA: 'Haha', WOW: 'Wow', SAD: 'Buồn', ANGRY: 'Phẫn nộ' });
export const reactionEmoji: Record<string, string> = { LIKE: '👍', LOVE: '❤️', HAHA: '😆', WOW: '😮', SAD: '😢', ANGRY: '😡' };
