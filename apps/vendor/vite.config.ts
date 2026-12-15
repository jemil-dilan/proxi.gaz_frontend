import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  server: {
    proxy: {
      // Same-origin API calls in dev: the live backend rejects CORS
      // preflight from localhost, which would mask error problem bodies.
      '/pg-api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/pg-api/, ''),
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicons/*.png'],
      manifest: {
        name: 'ProxiGaz Vendeur',
        short_name: 'ProxiGaz Vendeur',
        description: 'Tableau de bord vendeur ProxiGaz',
        lang: 'fr',
        theme_color: '#0B5D3B',
        background_color: '#F7F7F1',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/favicons/proxigaz_favicon_192.png', sizes: '192x192', type: 'image/png' },
          { src: '/favicons/proxigaz_favicon_512.png', sizes: '512x512', type: 'image/png' },
          { src: '/proxigaz_app_icon_1024.png', sizes: '1024x1024', type: 'image/png' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        runtimeCaching: [],
      },
    }),
  ],
});
