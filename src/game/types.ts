// =============================================================
// types.ts  アプリのデータの形
// localStorage にはこの GameState を丸ごと1つ保存する
// =============================================================

import type { Size, Stage } from './config';
import type { DateStr } from './date';

export type Status = 'todo' | 'done' | 'failed';

export interface Task {
  id: string;
  name: string;
  due: DateStr | null; // 期限（なくてもいい）
  tag: string;
  size: Size; // 驚きレベル
  time?: string | null; // 時間（"18:00" など。なくてもいい）
  status: Status;
  doneDate: DateStr | null;
  failedDate: DateStr | null;
}

export interface Routine {
  id: string;
  name: string;
  days: number[]; // やる曜日（0=日 … 6=土）
  tag: string;
  size: Size;
  time?: string | null; // 時間（"7:00" など。なくてもいい）
}

export interface Habit {
  id: string;
  name: string;
  type: 'good' | 'bad'; // good = ＋を押す習慣 / bad = −を押す（やめたい）習慣
}

export interface Chara {
  kind: string;
  name: string;
  personality: string;
  hatched: boolean;
  eggDays: number; // 卵の間に全部達成した日数
  lv: number;
  exp: number;
  maxLv: number;
  born: DateStr;
}

export interface PastChara extends Chara {
  end: 'eggBroken' | 'died';
  endDate: DateStr;
}

export interface GameState {
  version: 2;
  dayOffset: number; // デモ用「次の日へ」で進めた日数
  lastDate: DateStr; // 最後に開いた日（ここまでは判定済み）
  tasks: Task[];
  routines: Routine[];
  routineLog: Record<DateStr, Record<string, Exclude<Status, 'todo'>>>;
  habits: Habit[];
  habitLog: Record<DateStr, Record<string, { plus: number; minus: number }>>;
  days: Record<DateStr, { total: number; done: number }>; // カレンダー用の記録
  bonusGiven: Record<DateStr, boolean>; // 全部達成ボーナスをもらった日
  bp: number;
  streak: number; // 連続で全部達成した日数
  bestStreak: number;
  skipStreak: number; // 連続でサボった日数
  totalDone: number; // これまでに達成した数
  chara: Chara;
  history: PastChara[]; // これまで育てたキャラ（死んだキャラ・割れた卵）
  settings: { sound: boolean; userName?: string };
}

/** その日のやること1つ（ルーティンかタスク） */
export interface DayItem {
  type: 'routine' | 'task';
  id: string;
  name: string;
  tag: string;
  size: Size;
  due?: DateStr | null;
  status: Status;
}

/**
 * ルールの関数が返す「起きたこと」。
 * 画面側はこれを見て、キャラのセリフや動きを決める。
 */
export type GameEvent =
  | { type: 'done'; size: Size; bp: number }
  | { type: 'failed' }
  | { type: 'allDone'; bp: number }
  | { type: 'habitPlus'; bp: number }
  | { type: 'habitMinus' }
  | { type: 'fed'; amount: number }
  | { type: 'levelUp'; lv: number }
  | { type: 'evolve'; stage: Stage }
  | { type: 'devolve'; stage: Stage }
  | { type: 'cantFeedEgg' }
  | { type: 'noBp' }
  | { type: 'eggCrack'; eggDays: number; date: DateStr }
  | { type: 'hatch'; date: DateStr }
  | { type: 'dayClear'; date: DateStr }
  | { type: 'eggBroken'; unfinished: number; date: DateStr }
  | { type: 'lvDown'; drop: number; unfinished: number; skipStreak: number; date: DateStr }
  | { type: 'died'; name: string; date: DateStr }
  | { type: 'talk' };
