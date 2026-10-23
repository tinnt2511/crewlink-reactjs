import { theme } from 'antd';
import type { ThemeConfig } from 'antd';
import { COLORS } from './colors';

export const antdThemeConfig: ThemeConfig = {
	algorithm: theme.defaultAlgorithm,
	token: {
		fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
		colorPrimary: COLORS.primary.main,
		colorLink: COLORS.primary.text,
		colorInfo: COLORS.status.info,
		colorSuccess: COLORS.status.success,
		colorWarning: COLORS.status.warning,
		colorError: COLORS.status.error,
		borderRadius: COLORS.radius.sm,
		borderRadiusSM: 6,
		borderRadiusLG: COLORS.radius.md,
		colorBgContainer: COLORS.bg.card,
		colorBgLayout: COLORS.bg.app,
		colorBorder: COLORS.border.default,
		colorBorderSecondary: COLORS.border.subtle,
		colorText: COLORS.text.main,
		colorTextSecondary: COLORS.text.secondary,
		colorTextTertiary: COLORS.text.muted,
		controlHeight: 38,
		fontSize: 14,
	},
	components: {
		Button: {
			controlHeight: 38,
			paddingContentHorizontal: 16,
			fontWeight: 600,
			primaryColor: COLORS.text.inverse,
			primaryShadow: '0 2px 6px 0 rgba(5, 150, 105, 0.25)',
		},
		Card: {
			headerHeight: 52,
			headerFontSize: 16,
		},
		Table: {
			headerBg: COLORS.bg.app,
			headerColor: COLORS.text.secondary,
			rowHoverBg: COLORS.bg.app,
		},
		Menu: {
			itemSelectedBg: COLORS.primary.light,
			itemSelectedColor: COLORS.primary.main,
			itemHoverBg: COLORS.bg.muted,
			itemColor: COLORS.text.secondary,
			itemBorderRadius: 8,
			itemMarginInline: 4,
			itemHeight: 40,
		},
		Layout: {
			siderBg: COLORS.bg.sidebar,
			triggerBg: COLORS.bg.sidebar,
			triggerColor: COLORS.text.secondary,
			headerBg: COLORS.bg.header,
			bodyBg: COLORS.bg.app,
		},
	},
};
