import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // `@/features/chat` instead of `../../../features/chat`
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    proxy: {
      // The meme API is a separate service with no CORS. Listed before /api so
      // it wins; strips the prefix, as the production rewrite does.
      '/api/memegen': {
        target: 'https://memeapi.soakingarri.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/memegen/, ''),
      },
      // All /api requests are proxied to the real API during local dev.
      // This avoids CORS entirely — the browser only ever talks to localhost.
      '/api': {
        target: 'https://api.soakingarri.com',
        changeOrigin: true,
        secure: true,
        // Forward cookies so the httpOnly auth cookies round-trip correctly
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.setHeader('Origin', 'https://api.soakingarri.com');
          });
        },
      },
    },
  },
})

