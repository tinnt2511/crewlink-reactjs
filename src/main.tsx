import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App as AntdApp, ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import App from './App.tsx';
import { AuthProvider } from './auth/AuthContext.tsx';
import './index.css';
import { antdThemeConfig } from './theme/antdTheme.ts';

const queryClient = new QueryClient({
	defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<ConfigProvider
			locale={viVN}
			theme={antdThemeConfig}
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
