import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        id: 'https://sejaunk.app/',
        name: 'UNK Agency Management Portal',
        short_name: 'UNK Portal',
        description: 'Portal de gestão da UNK Agency',
        lang: 'pt-BR',
        theme_color: '#111111',
        background_color: '#ffffff',
        display: 'standalone',
        scope: 'https://sejaunk.app/',
        start_url: 'https://sejaunk.app/',
        icons: [
          {
            src: 'https://sejaunk.app/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'https://sejaunk.app/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'https://sejaunk.app/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
