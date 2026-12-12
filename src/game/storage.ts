// =============================================================
// storage.ts  データの保存と読み込み
// ブラウザの localStorage に、アプリのデータを丸ごと1つ保存する。
// データはその端末・そのブラウザにだけ残る。
// =============================================================

import { CONFIG } from './config';
import { createInitialState, numberCharas, syncZukan } from './rules';
import type { Chara, GameState } from './types';

// 12/11 までの仮のキャラ → Figma「キャラデザまとめ」のキャラ
const OLD_KINDS: Record<string, string> = { pomu: 'mochidora', tsunorin: 'tsunokko' };

/** 前の形で保存されたデータを、いまの形にそろえる */
function migrate(state: GameState) {
  const fix = (c: Chara) => {
    c.kind = OLD_KINDS[c.kind] ?? c.kind;
    if (!CONFIG.CHARA_KINDS.some((k) => k.id === c.kind)) c.kind = CONFIG.CHARA_KINDS[0].id;
    c.affection ??= CONFIG.AFFECTION_START;
  };
  state.party ??= [];
  fix(state.chara);
  state.history.forEach(fix);
  state.party.forEach(fix);
  // 前の性格（げんきだけ）はそのまま。知らない性格は げんき に
  for (const c of [state.chara, ...state.party]) if (!CONFIG.PERSONALITIES.includes(c.personality)) c.personality = CONFIG.PERSONALITIES[0];
}

const STORAGE_KEY = 'bikkuri-todo';

/** 保存してあるデータを読む。なければ最初のデータ */
export function loadState(): GameState {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) return createInitialState();
    // あとから増えた項目は、最初のデータの値で埋める
    const saved = JSON.parse(text);
    const state: GameState = { ...createInitialState(), ...saved, version: 2, settings: { sound: true, ...saved.settings } };
    migrate(state);
    numberCharas(state); // ver6: 前のデータの子に、手に入れた順の番号を付ける
    // ver4: 図鑑の記録がない前のデータは、いままでに解放した姿を「日付なし」で入れておく
    if (!saved.zukan) syncZukan(state, null);
    return state;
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
