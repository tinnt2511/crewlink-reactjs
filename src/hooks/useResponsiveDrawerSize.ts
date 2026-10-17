import { Grid } from 'antd';

export type DrawerSizeTier = 'standard' | 'wide';

/** Drawer width theo viewport: full dưới lg; desktop clamp (+43% so với baseline = +30% rồi +10%). */
export function useResponsiveDrawerSize(tier: DrawerSizeTier = 'wide') {
	const screens = Grid.useBreakpoint();
	// screens.lg === undefined ở frame đầu: giả định desktop, tránh nháy 100% trên máy làm việc
	if (screens.lg === false) return '100%';
	return tier === 'wide'
		? 'min(1201px, max(801px, calc(1.43 * (100vw - 540px))))'
		: 'min(915px, max(601px, calc(1.43 * (100vw - 620px))))';
}
