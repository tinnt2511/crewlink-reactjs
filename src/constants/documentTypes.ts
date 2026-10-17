const DOCUMENT_TYPE_LABELS: Record<string, string> = {
	EMPLOYEE: 'Hồ sơ nhân viên',
	SALARY_RECORD: 'Hồ sơ lương',
	CONTRACT_TEMPLATE: 'Mẫu hợp đồng',
	CONTRACT: 'Hợp đồng lao động',
	SIGNATURE_REQUEST: 'Yêu cầu ký số',
	ATTENDANCE_SHIFT: 'Ca làm việc',
	ATTENDANCE_SCHEDULE: 'Lịch phân ca',
	ATTENDANCE_PUNCH: 'Bản ghi chấm công',
	ATTENDANCE_EXPLANATION: 'Giải trình chấm công',
	ATTENDANCE_MONTH: 'Bảng công tháng',
	LEAVE_REQUEST: 'Đơn nghỉ phép',
	WEBHOOK_SUBSCRIPTION: 'Đăng ký webhook',
};

export const AUDIT_DOCUMENT_TYPES = Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => ({ value, label }));

export function documentTypeLabel(value: string) {
	return DOCUMENT_TYPE_LABELS[value] ?? value;
}
