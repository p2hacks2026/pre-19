// =============================================================
// celebrate.ts  「今日のやることが全部終わった！」の画面を出す合図（ver7）
//
// どのタブで終わらせても出す:
//   ホーム以外 … すぐ出す（完了の音とキャラのリアクションは、ホームだけで出るため）
//   ホーム     … キャラが「完了」で驚いたあとに出す（Home の playEvent から flush を呼ぶ）
// 画面は components/AllDoneScreen.tsx
// =============================================================

import { useSyncExternalStore } from 'react';
import { buzz, playSound } from './sfx';

/** ホーム以外で、「できた」の表示が変わるのを見せてから出すための時間（ミリ秒） */
const DELAY = 500;

export interface AllDoneInfo {
  count: number; // その日のやることの数（ログインもふくむ）
  bp: number; // 全部達成のボーナス（卵の間は0）
}

let waiting: AllDoneInfo | null = null; // まだ出していないお祝い
let showing: AllDoneInfo | null = null;
let onHome = false;
let closed: (() => void)[] = [];
const listeners = new Set<() => void>();

function set(next: AllDoneInfo | null) {
  showing = next;
  for (const l of listeners) l();
}

function flushLater() {
  setTimeout(() => {
    if (!onHome) void celebrate.flush(); // ホームに戻っていたら、ホームが出す
  }, DELAY);
}

export const celebrate = {
  /** ホームが表示されているか（Home.tsx が知らせる） */
  setHome(v: boolean) {
    onHome = v;
    if (!v && waiting) flushLater(); // お祝いの前に ほかのタブへ行ったら、そのタブで出す
  },

  /** 全部終わった。ホームにいるときは、キャラのリアクションの順番が来るまで待つ */
  request(info: AllDoneInfo) {
    waiting = info;
    if (!onHome) flushLater();
  },

  /** 待っているお祝いを出す。閉じられるまで待つ（もう出したあとなら、すぐ終わる） */
  flush(): Promise<void> {
    if (waiting) {
      set(waiting);
      waiting = null;
      playSound('allDone');
      buzz([40, 60, 40, 60, 120]);
    }
    return showing ? new Promise((r) => closed.push(r)) : Promise.resolve();
  },

  close() {
    set(null);
    const done = closed;
    closed = [];
    for (const r of done) r();
  },

  /** 取り消した・データを消したときは、出さない */
  cancel() {
    waiting = null;
    if (showing) celebrate.close();
  },
};

export function useCelebrate(): AllDoneInfo | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => showing,
  );
}
