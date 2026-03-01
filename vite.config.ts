import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: {
        enabled: true, // <== ISSO FORÇA O PWA A FUNCIONAR NO MODO DEV
      },
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'Sistema Igreja IDE',
        short_name: 'Igreja IDE',
        description: 'Sistema de Gestão Eclesiástica e Frequência',
        theme_color: '#0C343D',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  // --- AQUI ESTÁ A CORREÇÃO DO ERRO VERMELHO ---
  optimizeDeps: {
    include: ['clsx', 'tailwind-merge'],
  },
  // ---------------------------------------------
});
