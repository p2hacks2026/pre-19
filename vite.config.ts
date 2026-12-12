import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// base: './' にしておくと、GitHub Pages の /pre-19/ の下でも、ほかの場所でも動く
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'images/**/*.png', 'images/**/*.svg'],
      manifest: {
        name: 'やったモン！',
        short_name: 'やったモン！',
        description: 'タスクを終わらせて、キャラを驚かせて育てるTodoアプリ',
        lang: 'ja',
        theme_color: '#BCDCFF',
        background_color: '#F3F5F9',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          // Android で丸く切り抜かれても「！」が欠けないように、左上に余白を足したもの
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
