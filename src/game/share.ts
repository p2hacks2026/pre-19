// =============================================================
// share.ts  X（Twitter）への投稿と、投稿のリンク
//
// 投稿のリンク: <公開先>/s-<種類>-<姿>.html?n=<やったことの数>&p=<性格の番号>（まだ全部ではないときは &part=1）
//   ・ページは vite.config.ts の sharePages が ビルドのときに作る（中身はアプリと同じで、Xのカード画像だけ違う）
//   ・カード画像は public/cards/（tools/make_cards.py で作る）
//   ・開くと components/VisitScreen.tsx で キャラが飛び出す
// サーバーは使わない。リンクに入れるのは キャラ・数・性格だけ（タスクの名前や ユーザーの名前は入れない）
// =============================================================

import { CONFIG, type CharaKind, type Stage, type StageId } from './config';
import { itemsForDay, kindOf, stageOf, today } from './rules';
import type { Chara, GameState } from './types';

/** 公開先。Xのカード画像は 完全なURLでないと出ないので、ここに書いておく */
export const PUBLIC_URL = 'https://p2hacks2026.github.io/pre-19/';

export function sharePage(kindId: string, stageId: StageId) {
  return `s-${kindId}-${stageId}.html`;
}

/** キャラの呼び方（卵は「赤い卵」、うまれたあとは その姿の名前） */
export function formName(kind: CharaKind, stageId: StageId): string {
  return stageId === 'egg' ? kind.egg : (kind.forms[stageId] ?? kind.name);
}

/** 投稿する成果。count = 今日やったことの数（自動で完了する「アプリを開く」は数えない）、all = 今日の分が全部終わった */
export interface Achievement {
  count: number;
  all: boolean;
}

/** 今日の成果。まだ何も終わっていなければ null（投稿のボタンを出さない） */
export function todayAchievement(state: GameState, now = new Date()): Achievement | null {
  const items = itemsForDay(state, today(state, now));
  const count = items.filter((i) => i.type !== 'login' && i.status === 'done').length;
  return count ? { count, all: items.every((i) => i.status === 'done') } : null;
}

export function shareUrl(chara: Chara, { count, all }: Achievement): string {
  const p = Math.max(0, CONFIG.PERSONALITIES.indexOf(chara.personality));
  // 卵の性格は 生まれるまで ひみつなので入れない
  const query = chara.hatched ? `n=${count}&p=${p}` : `n=${count}`;
  return `${PUBLIC_URL}${sharePage(kindOf(chara).id, stageOf(chara).id)}?${query}${all ? '' : '&part=1'}`;
}

export function shareText(chara: Chara, { count, all }: Achievement): string {
  const name = formName(kindOf(chara), stageOf(chara).id);
  return [
    all ? `今日のやること ${count}つ、全部やったモン！` : `今日のやることを${count}つ、やったモン！`,
    chara.hatched ? `育てている${name}が「！」って驚いた` : `育てている${name}が、ぐらぐら揺れて驚いてる`,
    '',
    'タップして、きみも驚いて👇',
    '#やったモン',
  ].join('\n');
}

/** Xの投稿画面を開くURL（文章とリンクが入った状態で開く。投稿のボタンは本人が押す） */
export function postUrl(chara: Chara, done: Achievement): string {
  return `https://x.com/intent/post?text=${encodeURIComponent(shareText(chara, done))}&url=${encodeURIComponent(shareUrl(chara, done))}`;
}

export interface Visit {
  kind: CharaKind;
  stage: Stage;
  count: number;
  all: boolean;
  /** 性格。卵のときは null */
  personality: string | null;
}

/** 開いたURLが 投稿のリンクなら、だれが飛び出すかを返す。ちがえば null */
export function parseVisit(loc: { pathname: string; search: string }): Visit | null {
  const m = /\/s-([a-z]+)-([a-z]+)(?:\.html)?$/.exec(loc.pathname);
  const kind = m && CONFIG.CHARA_KINDS.find((k) => k.id === m[1]);
  const stage = m && CONFIG.STAGES.find((s) => s.id === m[2]);
  if (!kind || !stage) return null;
  const q = new URLSearchParams(loc.search);
  const n = Math.floor(Number(q.get('n')));
  return {
    kind,
    stage,
    count: n >= 1 && n <= 99 ? n : 0, // おかしな数のときは 0（数を出さない）
    all: q.get('part') !== '1',
    personality: stage.id === 'egg' ? null : (CONFIG.PERSONALITIES[Number(q.get('p'))] ?? CONFIG.PERSONALITIES[0]),
  };
}
