/**
 * CrewLink UI Design System Color Tokens (Swiss Minimalist & Nordic Mint Green)
 * Centralized constant colors for easy maintenance, switching palettes, and type safety.
 */

export const COLORS = {
	// Brand & Primary Actions (Mint Green / Emerald)
	primary: {
		main: '#059669',
		hover: '#047857',
		text: '#047857',
		light: '#def8ed',
		dark: '#064e3b',
		contrast: '#ffffff',
		gradient: 'linear-gradient(135deg, #34d399 0%, #059669 100%)',
		shadow: '0 4px 14px rgba(5, 150, 105, 0.35)',
		glow: 'rgba(5, 150, 105, 0.15)',
	},

	// Emerald Status / Live Highlights
	emerald: {
		main: '#10b981',
		light: '#def8ed',
		dark: '#065f46',
		border: '#a7f3d0',
		soft: '#ecfdf5',
	},

	// Backgrounds & Surfaces
	bg: {
		app: '#f9fafb',
		card: '#ffffff',
		sidebar: '#fafafa',
		header: '#ffffff',
		muted: '#f3f4f6',
		darkSidebar: '#18181b',
		tint: '#fafcfb',
	},

	// Borders
	border: {
		default: '#e5e7eb',
		subtle: '#f3f4f6',
		dark: '#27272a',
		focus: '#34d399',
	},

	// Typography
	text: {
		main: '#111827',
		secondary: '#4b5563',
		muted: '#9ca3af',
		inverse: '#ffffff',
	},

	// Text on dark surfaces (login hero)
	onDark: {
		main: '#fafafa',
		subtle: '#e4e4e7',
		secondary: '#a1a1aa',
		muted: '#71717a',
	},

	// Functional Statuses
	status: {
		success: '#059669',
		warning: '#f59e0b',
		warningBackground: '#fef3c7',
		error: '#dc2626',
		info: '#2563eb',
	},

	radius: {
		sm: 6,
		md: 10,
		lg: 14,
		xl: 18,
	},
} as const;

export type ColorTokens = typeof COLORS;
