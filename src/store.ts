// =============================================================
// store.ts  アプリのデータ（state）を持つ場所
//
// 画面からデータを変えるときは、必ず act() を通す:
//   act((s) => Rules.setStatus(s, item, 'done'), ボタンの位置)
// act() は
//   1. state のコピーを作ってルールを実行し
//   2. 保存して、画面を描き直し
//   3. 返ってきたイベントを、キャラのリアクション待ちに入れる
// =============================================================

import { useSyncExternalStore } from 'react';
import { stage } from './chara/stage';
import { fx } from './chara/fx';
import * as Rules from './game/rules';
import { clearState, loadState, saveState } from './game/storage';
import type { GameEvent, GameState } from './game/types';

let state: GameState = loadState();
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function getState() {
  return state;
}

/** 画面で state を読むときに使う。state が変わると自動で描き直される */
export function useGame(): GameState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

/**
 * ルールを実行して、出てきたイベントをキャラのリアクション待ちに入れる
 * @param fn     コピーした state を書き換える関数（イベントの配列を返す）
 * @param origin 押したボタンの位置。ここから「+30 BP」が浮かぶ
 */
export function act(fn: (draft: GameState) => GameEvent[] | void, origin?: DOMRect | null): GameEvent[] {
  const before = structuredClone(state.chara);
  const draft = structuredClone(state);
  const events = fn(draft) || [];
  state = draft;
  saveState(state);
  emit();

  // BPが増えたら、押した場所に「+30 BP」とすぐ出す
  const gained = events.reduce((sum, e) => sum + (e.type !== 'fed' && 'bp' in e ? e.bp : 0), 0);
  if (gained > 0 && origin) fx.floatText(`+${gained} BP`, origin);
  stage.enqueue(events, before, origin ?? null);
  return events;
}

/** 日付が変わっていたら、終わった日を判定する */
export function checkDate() {
  const day = Rules.today(state);
  if (state.lastDate < day) {
    stage.setMessage('');
    act((s) => Rules.advanceTo(s, day));
  }
}

/** デモ用: アプリの中の日付を1日進める */
export function nextDay() {
  act((s) => {
    s.dayOffset += 1;
  });
  checkDate();
}

/** データを全部消して、最初から */
export function resetAll() {
  clearState();
  state = Rules.createInitialState();
  saveState(state);
  stage.reset();
  emit();
}
