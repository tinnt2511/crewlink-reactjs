const backendOrigin = import.meta.env.VITE_BACKEND_ORIGIN?.replace(/\/+$/, '');

export const BACKEND_ORIGIN = backendOrigin || (
	import.meta.env.PROD ? 'https://crewlink-eight.vercel.app' : ''
);

export function backendUrl(path: string): string {
	if (!BACKEND_ORIGIN) return path;
	return new URL(path, `${BACKEND_ORIGIN}/`).toString();
}

export const CHAT_WS_URL = import.meta.env.VITE_CHAT_WS_URL || (
	import.meta.env.PROD
		? `wss://${new URL(BACKEND_ORIGIN).host}/ws`
		: `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`
);
