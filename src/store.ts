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
import { celebrate } from './chara/celebrate';
import { stage } from './chara/stage';
import { fx } from './chara/fx';
import { CONFIG } from './game/config';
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
  // fn が配列でない値（代入した値など）を返しても、エラーで止まらないようにする（設定の「見た目」が反応しないバグの原因だった）
  const result = fn(draft);
  const events: GameEvent[] = Array.isArray(result) ? result : [];
  Rules.syncZukan(draft, Rules.today(draft)); // ver4: 新しく解放した姿を図鑑に記録する
  events.push(...Rules.deliverSpecialEgg(draft)); // ver5: 条件がそろっていたら、夜空の卵・太陽の卵を届ける
  Rules.syncZukan(draft, Rules.today(draft)); // 届いた卵も図鑑に入れる
  Rules.numberCharas(draft); // ver6: 新しく届いた子に、手に入れた順の番号を付ける
  state = draft;
  saveState(state);
  emit();

  // BPが増えたら、押した場所に「+20 BP」とすぐ出す（全部達成のボーナスは、お祝い画面に出す）
  if (origin) {
    const gained = events.reduce((sum, e) => sum + ((e.type === 'done' || e.type === 'login') && e.bp ? e.bp : 0), 0);
    if (gained > 0) fx.floatText(`+${gained} BP`, origin);
    if (events.some((e) => e.type === 'lateDone')) fx.floatText('好感度 ♥ +' + CONFIG.AFFECTION_LATE, origin);
  }
  stage.enqueue(events, before, origin ?? null);
  // ver7: 今日のやることが全部終わったら、お祝い画面を出す
  const all = events.find((e) => e.type === 'allDone');
  if (all?.type === 'allDone') celebrate.request({ count: all.count, bp: all.bp });
  return events;
}

/**
 * 日付が変わっていたら、終わった日を判定する。
 * そのあと、その日はじめて開いたなら「ログイン」タスクを達成にする（連続日数の演出が出る）
 */
export function checkDate() {
  if (checking) return;
  checking = true;
  try {
    checkDateNow();
  } finally {
    checking = false;
  }
}
let checking = false;

function checkDateNow() {
  const day = Rules.today(state);
  if (state.lastDate < day) {
    stage.setMessage('');
    act((s) => [{ type: 'newDay' }, ...Rules.advanceTo(s, day)]);
  }
  if (state.logins[day] !== true) act((s) => Rules.login(s));
  // ver5: 6体目が入る前に5種類とも育て終わっていたデータでは、開いたときに夜空の卵を届ける
  if (Rules.specialEggReady(state)) act(() => []);
}

/** データを全部消して、最初から */
export function resetAll() {
  clearState();
  state = Rules.createInitialState();
  saveState(state);
  stage.reset();
  celebrate.cancel();
  emit();
  checkDate(); // 消したあとも、今日のログインを完了にする（ver3）
}
