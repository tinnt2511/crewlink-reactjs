import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: process.env.PORT ? Number(process.env.PORT) : 5173,
    proxy: {
      // Backend CrewLink (Spring Boot) không bật CORS — proxy qua Vite dev
      // server để tránh cross-origin request khi phát triển local.
      '/api': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:8088',
        changeOrigin: true,
      },
      // STOMP của module chat (WebSocket thuần, không SockJS).
      '/ws': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:8088',
        changeOrigin: true,
        ws: true,
      },
      '/oauth2': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:8088',
        changeOrigin: true,
      },
      '/login/oauth2': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:8088',
        changeOrigin: true,
      },
    },
  },
})
