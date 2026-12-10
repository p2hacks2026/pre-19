// =============================================================
// storage.ts  データの保存と読み込み
// ブラウザの localStorage に、アプリのデータを丸ごと1つ保存する。
// データはその端末・そのブラウザにだけ残る。
// =============================================================

import { createInitialState } from './rules';
import type { GameState } from './types';

const STORAGE_KEY = 'bikkuri-todo';

/** 保存してあるデータを読む。なければ最初のデータ */
export function loadState(): GameState {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) return createInitialState();
    // あとから増えた項目は、最初のデータの値で埋める
    const saved = JSON.parse(text);
    return { ...createInitialState(), ...saved, version: 2, settings: { sound: true, ...saved.settings } };
  } catch (e) {
    console.warn('データを読めませんでした', e);
    return createInitialState();
  }
}

export function saveState(state: GameState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('データを保存できませんでした', e);
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.warn('データを消せませんでした', e);
  }
}
