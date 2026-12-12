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
  /** 優先度（ver6）。★の数 1〜3。0 か なし なら 付けていない */
  priority?: number;
  /** メモ（ver6）。注意書きや くわしい内容 */
  memo?: string;
  status: Status;
  doneDate: DateStr | null;
  failedDate: DateStr | null;
  /** 期限切れ（前の日に「できなかった」）のあとで終わらせた。BPなし・好感度だけ上がる */
  lateDone?: boolean;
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
  affection: number; // 好感度（0になると愛想をつかしていなくなる）
  graduated?: boolean; // 完全体まで育てた（新しい卵をもらった）
  /** いなくなったあと、帰ってきた子（ver3: 改心して なかまに入った） */
  returned?: boolean;
  born: DateStr;
  /** 何番目に手に入れた子か（ver6）。仲間の一覧を 手に入れた順に並べるため。交代しても変わらない */
  no?: number;
}

export interface PastChara extends Chara {
  end: 'eggBroken' | 'left' | 'died'; // died は前のルール（Lvダウン）のときの記録
  endDate: DateStr;
}

export interface GameState {
  version: 2;
  dayOffset: number; // 前のデモ用ボタン「次の日へ」で進めた日数（ボタンは12/12に消した。自動テストと、前に進めたデータのため残す）
  lastDate: DateStr; // 最後に開いた日（ここまでは判定済み）
  tasks: Task[];
  routines: Routine[];
  routineLog: Record<DateStr, Record<string, Exclude<Status, 'todo'>>>;
  days: Record<DateStr, { total: number; done: number }>; // カレンダー用の記録
  bonusGiven: Record<DateStr, boolean>; // 全部達成ボーナスをもらった日
  /** その日にもらったBP（"task-<id>" などごと）。取り消したときに同じだけ返すため */
  gained: Record<DateStr, Record<string, number>>;
  /** ログイン（その日にアプリを開いた）。true = 開いた、false = 開かなかった（その日が終わって判定ずみ） */
  logins: Record<DateStr, boolean>;
  loginSince: DateStr; // この日から「ログイン」タスクが付く（前のデータの日には付けない）
  bp: number;
  streak: number; // 連続で全部達成した日数
  bestStreak: number;
  skipStreak: number; // 連続でサボった日数
  zeroStreak: number; // 連続で「1つもやらなかった」日数（LEAVE_AFTER_ZERO_DAYS でいなくなる）
  totalDone: number; // これまでに達成した数
  chara: Chara;
  history: PastChara[]; // これまで育てたキャラ（いなくなったキャラ・割れた卵）
  party: Chara[]; // なかま（いま育てていないキャラ）。モンスター変更で入れかえられる
  /** 家出中の子（ver3: 好感度0などで いなくなった子）。ぜんぶ終わらせた日が たまると帰ってくる */
  away: { chara: Chara; cleared: number; since: DateStr }[];
  /**
   * 図鑑（ver4）: 解放した姿の記録。キーは "<種類>:<段階>"（例 "mochidora:adult"）。
   * date = 解放した日（ver4 より前に解放していた姿は null）、personality = そのとき育てていた子の性格
   */
  zukan: Record<string, ZukanEntry>;
  /** 12/12: とくべつな子（ホシマジョ）の「夜空の卵」を もうもらったか（1回だけ とどく） */
  starEgg: boolean;
  /** 12/12: とくべつな子（ヒナタドリ）の「太陽の卵」を もうもらったか（1回だけ とどく） */
  sunEgg: boolean;
  settings: {
    sound: boolean;
    vibrate?: boolean; // 震える（Android だけ。iPhone の Safari は対応していない）
    userName?: string;
    theme?: 'light' | 'dark' | 'auto'; // 見た目（auto = 端末の設定に合わせる）
    accent?: string; // アクセントの色（theme.ts の ACCENTS の id。'chara' = 育てている子の色）
    fontSize?: 'm' | 'l' | 'xl'; // 文字の大きさ
  };
}

export interface ZukanEntry {
  date: DateStr | null;
  personality: string;
  name: string; // そのとき育てていた子の名前（つけていなければ空）
}

/** その日のやること1つ（ルーティンかタスク） */
export interface DayItem {
  type: 'routine' | 'task' | 'login';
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
  | { type: 'lateDone'; affection: number }
  | { type: 'login'; bp: number; streak: number }
  | { type: 'allDone'; bp: number; count: number }
  | { type: 'fed'; amount: number }
  | { type: 'levelUp'; lv: number }
  | { type: 'evolve'; stage: Stage }
  | { type: 'cantFeedEgg' }
  | { type: 'noBp' }
  | { type: 'eggCrack'; eggDays: number; date: DateStr }
  | { type: 'hatch'; date: DateStr }
  | { type: 'dayClear'; date: DateStr; affection: number }
  | { type: 'eggBroken'; unfinished: number; date: DateStr }
  | { type: 'affectionDown'; drop: number; unfinished: number; total: number; affection: number; zeroStreak: number; date: DateStr }
  | { type: 'left'; name: string; date: DateStr; reason: 'affection' | 'zero' }
  | { type: 'graduate'; name: string }
  | { type: 'returned'; name: string; date: DateStr }
  | { type: 'switch' }
  | { type: 'starEgg' } // とくべつな卵（夜空の卵・太陽の卵）がとどいた
  | { type: 'newDay' } // 次の日になった（ver5: 音を鳴らす）
  | { type: 'talk' };
