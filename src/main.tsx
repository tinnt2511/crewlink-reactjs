import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App as AntdApp, ConfigProvider, theme } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import App from './App.tsx';
import { AuthProvider } from './auth/AuthContext.tsx';
import './index.css';

const queryClient = new QueryClient({
	defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<ConfigProvider
			locale={viVN}
			theme={{
				algorithm: theme.defaultAlgorithm,
				token: {
					fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
					colorPrimary: '#1d4ed8', // Royal Executive Blue
					colorInfo: '#0284c7',
					colorSuccess: '#059669',
					colorWarning: '#d97706',
					colorError: '#dc2626',
					borderRadius: 8,
					borderRadiusSM: 6,
					borderRadiusLG: 12,
					colorBgContainer: '#ffffff',
					colorBgLayout: '#f8fafc',
					colorBorder: '#e2e8f0',
					colorBorderSecondary: '#f1f5f9',
					colorText: '#0f172a',
					colorTextSecondary: '#475569',
					colorTextTertiary: '#94a3b8',
					controlHeight: 38,
					fontSize: 14,
				},
				components: {
					Button: {
						controlHeight: 38,
						paddingContentHorizontal: 16,
						fontWeight: 600,
					},
					Card: {
						headerHeight: 52,
						headerFontSize: 16,
					},
					Table: {
						headerBg: '#f8fafc',
						headerColor: '#475569',
						rowHoverBg: '#f1f5f9',
					},
					Menu: {
						darkItemBg: '#0f172a',
						darkSubMenuItemBg: '#0f172a',
						darkItemSelectedBg: '#1e293b',
						darkItemSelectedColor: '#60a5fa',
					},
				},
			}}
		>
			<AntdApp>
				<QueryClientProvider client={queryClient}>
					<BrowserRouter>
						<AuthProvider>
							<App />
						</AuthProvider>
					</BrowserRouter>
				</QueryClientProvider>
			</AntdApp>
		</ConfigProvider>
	</StrictMode>,
);
