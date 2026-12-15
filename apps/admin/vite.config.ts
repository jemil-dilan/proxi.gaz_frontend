import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // Same-origin in dev: the browser never issues a CORS preflight, so a
      // 401 reaches onAuthExpired instead of dying as a blocked request.
      '/pg-api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/pg-api/, ''),
      },
    },
  },
});
