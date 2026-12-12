// =============================================================
// theme.ts  設定の「見た目」（ダークモード・アクセントの色・文字の大きさ）
// 設定は GameState.settings に入っていて、App.tsx の useTheme() が html に反映する。
// 色の中身は index.css の html[data-theme='dark'] と、ここの ACCENTS
// =============================================================

import { useEffect } from 'react';
import type { GameState } from '../game/types';

export interface Accent {
  id: string;
  name: string;
  strong: string; // ボタンの色（白い文字がのる）
  text: string; // 文字・リンクの色
}

// 白い文字がちゃんと読める濃さにしてある
export const ACCENTS: Accent[] = [
  { id: 'blue', name: '青', strong: '#0a5ed9', text: '#2f5bd8' },
  { id: 'pink', name: 'ピンク', strong: '#c23a50', text: '#b8344a' },
  { id: 'orange', name: 'オレンジ', strong: '#b85400', text: '#a84d00' },
  { id: 'green', name: '緑', strong: '#1e7f45', text: '#1a7340' },
  { id: 'purple', name: '紫', strong: '#6845d0', text: '#5f3fc4' },
];

// 「キャラに合わせる」のときの、キャラの種類ごとの色
const CHARA_ACCENT: Record<string, string> = {
  mochidora: 'pink',
  cookie: 'orange',
  mokumoku: 'blue',
  mochikko: 'green',
  tsunokko: 'purple',
  hoshimajo: 'purple',
  hinatadori: 'orange',
};

// ダークモードのときは、文字の色を少し明るくする（暗い下地でも読めるように）
const DARK_TEXT: Record<string, string> = {
  blue: '#8fb0ff',
  pink: '#ff8fa0',
  orange: '#ffb066',
  green: '#6fd69a',
  purple: '#b9a3ff',
};

export const FONT_SCALE = { m: 1, l: 1.12, xl: 1.25 } as const;

/** いま使うアクセント（'chara' なら育てている子の色。卵のうちは あお） */
export function accentOf(state: GameState): Accent {
  let id = state.settings.accent ?? 'blue';
  if (id === 'chara') id = state.chara.hatched ? (CHARA_ACCENT[state.chara.kind] ?? 'blue') : 'blue';
  return ACCENTS.find((a) => a.id === id) ?? ACCENTS[0];
}

function systemDark() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

/** 設定を html に反映する（App.tsx で1回呼ぶ） */
export function useTheme(state: GameState) {
  const { theme = 'light', fontSize = 'm' } = state.settings;
  const accent = accentOf(state);

  useEffect(() => {
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'auto' && systemDark());
      const root = document.documentElement;
      root.dataset.theme = dark ? 'dark' : 'light';
      root.style.setProperty('--color-blue-strong', accent.strong);
      root.style.setProperty('--color-blue', dark ? (DARK_TEXT[accent.id] ?? accent.text) : accent.text);
      root.style.setProperty('--fs', String(FONT_SCALE[fontSize]));
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#171d2b' : '#BCDCFF');
    };
    apply();
    if (theme !== 'auto') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme, fontSize, accent]);
}
