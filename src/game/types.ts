// =============================================================
// types.ts  アプリのデータの形
// localStorage にはこの GameState を丸ごと1つ保存する
// =============================================================

import type { Stage } from './config';
import type { DateStr } from './date';

export type Status = 'todo' | 'done' | 'failed';

export interface Task {
  id: string;
  name: string;
  due: DateStr | null; // 期限（なくてもいい）
  tag: string;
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
  time?: string | null; // 時間（"7:00" など。なくてもいい）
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
  affection: number; // 親密度（0になると愛想をつかしていなくなる）
  graduated?: boolean; // 最終形態まで育てた（新しい卵をもらった）
  born: DateStr;
}

export interface PastChara extends Chara {
  end: 'eggBroken' | 'left' | 'died'; // died は前のルール（Lvダウン）のときの記録
  endDate: DateStr;
}

export interface GameState {
  version: 2;
  dayOffset: number; // デモ用「次の日へ」で進めた日数
  lastDate: DateStr; // 最後に開いた日（ここまでは判定済み）
  tasks: Task[];
  routines: Routine[];
  routineLog: Record<DateStr, Record<string, Exclude<Status, 'todo'>>>;
  days: Record<DateStr, { total: number; done: number }>; // カレンダー用の記録
  bonusGiven: Record<DateStr, boolean>; // 全部達成ボーナスをもらった日
  bp: number;
  streak: number; // 連続で全部達成した日数
  bestStreak: number;
  skipStreak: number; // 連続でサボった日数
  totalDone: number; // これまでに達成した数
  chara: Chara;
  history: PastChara[]; // これまで育てたキャラ（いなくなったキャラ・割れた卵）
  party: Chara[]; // なかま（いま育てていないキャラ）。モンスター変更で入れかえられる
  settings: {
    sound: boolean;
    userName?: string;
    theme?: 'light' | 'dark' | 'auto'; // 見た目（auto = 端末の設定に合わせる）
    accent?: string; // アクセントの色（theme.ts の ACCENTS の id。'chara' = 育てている子の色）
    fontSize?: 'm' | 'l' | 'xl'; // 文字の大きさ
  };
}

/** その日のやること1つ（ルーティンかタスク） */
export interface DayItem {
  type: 'routine' | 'task';
  id: string;
  name: string;
  tag: string;
  due?: DateStr | null;
  status: Status;
}

/**
 * ルールの関数が返す「起きたこと」。
 * 画面側はこれを見て、キャラのセリフや動きを決める。
 */
export type GameEvent =
  | { type: 'done'; bp: number }
  | { type: 'failed' }
  | { type: 'allDone'; bp: number }
  | { type: 'fed'; amount: number }
  | { type: 'levelUp'; lv: number }
  | { type: 'evolve'; stage: Stage }
  | { type: 'cantFeedEgg' }
  | { type: 'noBp' }
  | { type: 'eggCrack'; eggDays: number; date: DateStr }
  | { type: 'hatch'; date: DateStr }
  | { type: 'dayClear'; date: DateStr; affection: number }
  | { type: 'eggBroken'; unfinished: number; date: DateStr }
  | { type: 'affectionDown'; drop: number; unfinished: number; affection: number; date: DateStr }
  | { type: 'left'; name: string; date: DateStr }
  | { type: 'graduate'; name: string }
  | { type: 'switch' }
  | { type: 'talk' };
