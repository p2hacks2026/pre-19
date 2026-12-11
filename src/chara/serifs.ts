// =============================================================
// serifs.ts  キャラのセリフ
// 性格を増やすときは、ここを性格ごとに分ける
// =============================================================

import { CONFIG, type Stage } from '../game/config';
import type { Chara } from '../game/types';

export const SERIFS = {
  greetMorning: 'おはよ！ 今日はなにで驚かせてくれるの？',
  greetDay: 'おかえり！ 今日もいっしょに がんばろ！',
  greetNight: 'ふぁ… まだ起きてたの？ 寝る前に あと1こ、どう？',
  egg: '…コツ…コツ…',
  done: ['えっ！ もう終わったの！？', 'わっ！ ほんとに！？', 'すごい！ びっくりした！'],
  doneBig: 'ひっくり返る！！ 全部やる気なの！？',
  failed: 'えぇ… できなかったの…',
  allDone: '全部終わったの！？ びっくりしすぎて声が出ない…！',
  fed: 'もぐもぐ… おいしい！',
  levelUp: (lv: number) => `Lv.${lv} になった！`,
  evolve: (stage: Stage) => `見て見て！ ${stage.name}になったよ！`,
  cantFeedEgg: '（卵はまだ食べられない…）',
  noBp: 'BPがないよ… タスクを終わらせてきて！',
  eggCrack: (n: number) => `（卵にひびが入った… あと${CONFIG.EGG_DAYS - n}日）`,
  hatchBefore: '……！？',
  hatch: 'ぴゃっ！？ …うまれた！！',
  eggBroken: '（卵が割れてしまった…）',
  newEgg: '（新しい卵がとどいた！）',
  dayClear: 'きのうは全部できたね！ びっくりした！',
  affectionDown: (n: number, affection: number) =>
    affection <= 30 ? `きのうも ${n}こ 残ってた… もう知らない…` : `きのう ${n}こ 残ってたよ… ちょっと さみしい`,
  left: (name: string) => `${name}は 愛想をつかして いなくなってしまった…`,
  lonely: 'さいきん そっけないね…',
  deadline: (name: string, days: number) =>
    days === 0 ? `「${name}」、今日までだよ！` : `「${name}」、あと${days}日だよ！`,
};

/** 時間帯で変わるあいさつ */
export function greeting(chara: Chara, hour = new Date().getHours()): string {
  if (!chara.hatched) return SERIFS.egg;
  if (chara.affection <= 40) return SERIFS.lonely;
  if (hour < 11) return SERIFS.greetMorning;
  if (hour < 20) return SERIFS.greetDay;
  return SERIFS.greetNight;
}
