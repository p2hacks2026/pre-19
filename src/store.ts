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
  const events = fn(draft) || [];
  Rules.syncZukan(draft, Rules.today(draft)); // ver4: 新しく解放した姿を図鑑に記録する
  events.push(...Rules.deliverStarEgg(draft)); // ver5: 5種類とも完全体まで育っていたら、夜空の卵を届ける
  Rules.syncZukan(draft, Rules.today(draft)); // 届いた夜空の卵も図鑑に入れる
  Rules.numberCharas(draft); // ver6: 新しく届いた子に、手に入れた順の番号を付ける
  state = draft;
  saveState(state);
  emit();

  // BPが増えたら、押した場所に「+20 BP」とすぐ出す。全部達成のボーナスは別に、少し上に大きく出す
  if (origin) {
    const gained = events.reduce((sum, e) => sum + ((e.type === 'done' || e.type === 'login') && e.bp ? e.bp : 0), 0);
    if (gained > 0) fx.floatText(`+${gained} BP`, origin);
    const bonus = events.find((e) => e.type === 'allDone');
    if (bonus?.type === 'allDone' && bonus.bp > 0) {
      const up = new DOMRect(origin.x, origin.y - 44, origin.width, origin.height);
      setTimeout(() => fx.floatText(`全部達成ボーナス +${bonus.bp} BP`, up, true), 350);
    }
    if (events.some((e) => e.type === 'lateDone')) fx.floatText('好感度 ♥ +' + CONFIG.AFFECTION_LATE, origin);
  }
  stage.enqueue(events, before, origin ?? null);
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
  if (Rules.starEggReady(state)) act(() => []);
}

/** デモ用: BPを増やす（タスクを入れなくても成長を見せられる） */
export function addDemoBp(n: number) {
  act((s) => {
    s.bp += n;
  });
}

/**
 * デモ用: 次の姿の 1つ手前のLvまで進めて、1Lv分のBPを持たせる（ver2）。
 * 「成長」で「1Lv分 あげる」を押すと、すぐ次の姿（進化・卒業）を見せられる。
 * 卵の間と、最終形態のときは何もしない（false を返す）
 */
export function demoBeforeNextStage(): boolean {
  const c = state.chara;
  if (!c.hatched) return false;
  const idx = CONFIG.STAGES.findIndex((x) => x.id === Rules.stageOf(c).id);
  const next = CONFIG.STAGES[idx + 1];
  if (!next) return false;
  act((s) => {
    const ch = s.chara;
    ch.lv = Math.max(ch.lv, next.minLv - 1);
    ch.maxLv = Math.max(ch.maxLv, ch.lv);
    ch.exp = 0;
    s.bp = Math.max(s.bp, Rules.expToNext(ch.lv));
  });
  return true;
}

/**
 * デモ用（12/12）: とくべつな子（ホシマジョ）の「夜空の卵」を いますぐ とどける。
 * ほんとうは 5種類ぜんぶを 完全体まで育てると とどく。いま育てている子は なかまに入る（卵なら そのまま消える）
 */
export function demoStarEgg() {
  act((s) => {
    if (s.chara.hatched) s.party.push(s.chara);
    s.starEgg = true;
    s.chara = Rules.starEgg(Rules.today(s));
    return [{ type: 'starEgg' }];
  });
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
  checkDate(); // 消したあとも、今日のログインを完了にする（ver3）
}
