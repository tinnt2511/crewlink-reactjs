import { isAxiosError } from 'axios';

interface ProblemDetailBody {
	title?: string;
	detail?: string;
	message?: string;
}

/** Rút thông điệp lỗi hiển thị được từ ProblemDetail (RFC 7807) trả về bởi GlobalExceptionHandler. */
export function getApiErrorMessage(error: unknown, fallback = 'Đã có lỗi xảy ra, vui lòng thử lại.'): string {
	if (isAxiosError<ProblemDetailBody>(error)) {
		const data = error.response?.data;
		return data?.detail ?? data?.message ?? data?.title ?? error.message ?? fallback;
	}
	if (error instanceof Error) {
		return error.message;
	}
	return fallback;
}
