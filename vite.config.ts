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
      includeAssets: ['icon.svg', 'images/**/*.png', 'images/**/*.svg'],
      manifest: {
        name: 'ビックリモンスター',
        short_name: 'ビックリ',
        description: 'タスクを終わらせて、キャラを驚かせて育てるTodoアプリ',
        lang: 'ja',
        theme_color: '#BCDCFF',
        background_color: '#F3F5F9',
        display: 'standalone',
        start_url: '.',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
});
