export interface StoredTokens {
	accessToken: string;
	refreshToken: string;
}

const STORAGE_KEY = 'crewlink.tokens';

function load(): StoredTokens | null {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? (JSON.parse(raw) as StoredTokens) : null;
	} catch {
		return null;
	}
}

let current: StoredTokens | null = load();
const listeners = new Set<(tokens: StoredTokens | null) => void>();

export function getTokens(): StoredTokens | null {
	return current;
}

export function setTokens(tokens: StoredTokens | null): void {
	current = tokens;
	if (tokens) {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
	} else {
		localStorage.removeItem(STORAGE_KEY);
	}
	listeners.forEach((listener) => listener(current));
}

export function subscribeTokens(listener: (tokens: StoredTokens | null) => void): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}
