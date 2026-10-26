import type { JobInfo, JobRunStatus } from '../api/jobsApi';

/** Tên tiếng Việt của các job đã biết; job mới chưa có tên thì hiện khóa kỹ thuật để vẫn nhận ra được. */
const JOB_NAMES: Record<string, string> = {
	'FraudDetectionService.nightly': 'Phát hiện chấm hộ bằng đồ thị',
	'GraphReconciliationService.nightly': 'Đối soát PostgreSQL ↔ Neo4j',
	'ApiTraceRetentionJob.purgeExpired': 'Dọn nhật ký request API cũ',
	'JobRunRetentionJob.purgeExpired': 'Dọn lịch sử chạy job cũ',
	'NotificationRetryJob.retryDue': 'Gửi lại thông báo thất bại',
	'DocumentService.dailyMaintenance': 'Bảo trì tài liệu hằng ngày',
	'ContractService.scanExpiry': 'Quét hợp đồng sắp hết hạn',
	'WebhookService.dispatchOne': 'Gửi webhook tích hợp',
	'EventReminderJob.run': 'Nhắc sự kiện sắp diễn ra',
	'ApprovalEscalationJob.run': 'Nâng cấp phê duyệt quá hạn',
};
export const jobName = (key: string) => JOB_NAMES[key] ?? key;

export const RUN_STATUS: Record<JobRunStatus, { label: string; color: string }> = {
	RUNNING: { label: 'Đang chạy', color: 'processing' },
	SUCCESS: { label: 'Thành công', color: 'green' },
	FAILED: { label: 'Lỗi', color: 'red' },
	INTERRUPTED: { label: 'Bị gián đoạn', color: 'orange' },
};

const pad = (n: string) => n.padStart(2, '0');
function every(ms: number) {
	if (ms % 3_600_000 === 0) return `Mỗi ${ms / 3_600_000} giờ`;
	if (ms % 60_000 === 0) return `Mỗi ${ms / 60_000} phút`;
	return `Mỗi ${ms / 1000} giây`;
}

/** Mô tả lịch chạy dễ đọc; cron lạ thì giữ nguyên biểu thức. */
export function scheduleText(job: Pick<JobInfo, 'type' | 'schedule' | 'intervalMs'>) {
	if (job.intervalMs) return `${every(job.intervalMs)} (${job.type === 'FIXED_RATE' ? 'cố định' : 'sau khi lần trước xong'})`;
	const m = /^0 (\d{1,2}) (\d{1,2}) \* \* \*$/.exec(job.schedule);
	return m ? `Hằng ngày lúc ${pad(m[2])}:${pad(m[1])}` : job.schedule;
}

export const durationText = (ms: number | null | undefined) => {
	if (ms == null) return '—';
	if (ms < 1000) return `${ms} ms`;
	if (ms < 60_000) return `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
	return `${Math.floor(ms / 60_000)} phút ${Math.round((ms % 60_000) / 1000)} s`;
};
