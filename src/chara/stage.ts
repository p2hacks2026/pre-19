// =============================================================
// stage.ts  キャラのリアクションの「順番待ち」
//
// 流れ:
//   1. どこかのタブでボタンが押される → store.act() がルールを実行
//   2. 返ってきたイベント（done, levelUp など）がここの queue に入る
//   3. ホームが表示されているとき、Home がここから1つずつ取り出して
//      セリフ＋動き を再生する（ほかのタブにいる間は、たまったまま）
// =============================================================

import { useSyncExternalStore } from 'react';
import type { Chara, GameEvent } from '../game/types';

export interface Queued {
  event: GameEvent;
  rect: DOMRect | null; // 押したボタンの位置（エサの玉が飛んでくる場所）
}

interface StageState {
  queue: Queued[];
  /** 再生中に見せているキャラ（state.chara より少し前の姿）。null なら今の姿 */
  look: Chara | null;
  /** 吹き出しのセリフ。空ならあいさつ */
  message: string;
  playing: boolean;
  /** その日はじめて開いたときの「〇日連続！」の演出。null なら出さない */
  banner: { streak: number } | null;
  /** 卵がかえった → 名前をつける画面を出す（ver3） */
  naming: boolean;
}

/** まとめて押したとき、ためておくのは最後の1つだけでいいもの */
const CHATTY = new Set<GameEvent['type']>(['done', 'failed', 'lateDone', 'talk']);

let s: StageState = { queue: [], look: null, message: '', playing: false, banner: null, naming: false };
const listeners = new Set<() => void>();

function set(patch: Partial<StageState>) {
  s = { ...s, ...patch };
  for (const l of listeners) l();
}

export const stage = {
  get: () => s,

  enqueue(events: GameEvent[], before: Chara, rect: DOMRect | null) {
    if (!events.length) return;
    const look = !s.playing && !s.queue.length ? before : s.look;
    // ほかのタブでまとめて完了したときなど、同じようなセリフが何回も続かないように、
    // 新しく「完了・できなかった」が来たら、待っている古い「完了・できなかった」は捨てる
    const incoming = events.map((event) => ({ event, rect }));
    const old = incoming.some((q) => CHATTY.has(q.event.type)) ? s.queue.filter((q) => !CHATTY.has(q.event.type)) : s.queue;
    // ためすぎたら古いものから捨てる（大事なものは後ろに来る）
    const queue = [...old, ...incoming].slice(-10);
    set({ queue, look });
  },

  shift(): Queued | undefined {
    const [first, ...rest] = s.queue;
    if (first) set({ queue: rest });
    return first;
  },

  setLook: (look: Chara | null) => set({ look }),
  setMessage: (message: string) => set({ message }),
  setPlaying: (playing: boolean) => set({ playing }),
  setBanner: (banner: StageState['banner']) => set({ banner }),
  setNaming: (naming: boolean) => set({ naming }),
  /** キャラがリアクションしている途中か（終わるまで次の「完了」を押せない） */
  busy: () => s.playing || s.queue.length > 0,
  reset: () => set({ queue: [], look: null, message: '', playing: false, banner: null, naming: false }),
};

export function useStage(): StageState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => s,
  );
}
