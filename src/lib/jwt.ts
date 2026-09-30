/** Giải mã payload JWT phía client để đọc claims cho UI (không dùng để verify chữ ký — backend đã verify). */
export function decodeJwtPayload<T>(token: string): T | null {
	try {
		const payload = token.split('.')[1];
		const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
		const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
		const binary = atob(padded);
		const json = decodeURIComponent(
			Array.from(binary)
				.map((char) => '%' + char.charCodeAt(0).toString(16).padStart(2, '0'))
				.join(''),
		);
		return JSON.parse(json) as T;
	} catch {
		return null;
	}
}
