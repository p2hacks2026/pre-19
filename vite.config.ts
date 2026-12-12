import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { CONFIG } from './src/game/config';
import { formName, PUBLIC_URL, sharePage } from './src/game/share';

/**
 * Xの投稿のリンク用のページを、キャラの種類×姿の数だけ作る（s-mochidora-adult.html など）。
 * 中身は index.html と同じ。Xはページのプログラムを動かさずに カード画像を読むので、
 * カードの情報（meta）だけ ページごとに変えておく
 */
function sharePages(): Plugin {
  return {
    name: 'share-pages',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset') throw new Error('index.html が見つかりません');
      const html = String(index.source);
      for (const kind of CONFIG.CHARA_KINDS) {
        for (const stage of CONFIG.STAGES) {
          const image = `${PUBLIC_URL}cards/${kind.id}-${stage.id}.jpg`;
          const meta = [
            '<meta name="twitter:card" content="summary_large_image" />',
            '<meta property="og:type" content="website" />',
            '<meta property="og:site_name" content="やったモン！" />',
            '<meta property="og:title" content="今日のやること、やったモン！" />',
            '<meta property="og:description" content="やることを終わらせて、キャラを驚かせるTodoアプリ" />',
            `<meta property="og:url" content="${PUBLIC_URL}${sharePage(kind.id, stage.id)}" />`,
            `<meta property="og:image" content="${image}" />`,
            '<meta property="og:image:width" content="1200" />',
            '<meta property="og:image:height" content="630" />',
            `<meta property="og:image:alt" content="驚いている${formName(kind, stage.id)}" />`,
          ].join('\n    ');
          this.emitFile({ type: 'asset', fileName: sharePage(kind.id, stage.id), source: html.replace('</head>', `  ${meta}\n  </head>`) });
        }
      }
    },
  };
}

// base: './' にしておくと、GitHub Pages の /pre-19/ の下でも、ほかの場所でも動く
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    sharePages(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'images/**/*.png', 'images/**/*.jpg', 'images/**/*.svg'],
      workbox: { globIgnores: ['s-*.html'] }, // 投稿のリンク用のページは、スマホにためておかない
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
