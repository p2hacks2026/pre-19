// =============================================================
// serifs.ts  キャラのセリフ
// 性格を増やすときは、ここを性格ごとに分ける
// =============================================================

import { CONFIG, type Size, type Stage } from '../game/config';
import type { Chara } from '../game/types';

export const SERIFS = {
  greetMorning: 'おはよ！ 今日はなにで驚かせてくれるの？',
  greetDay: 'おかえり！ 今日もいっしょに がんばろ！',
  greetNight: 'ふぁ… まだ起きてたの？ 寝る前に あと1こ、どう？',
  egg: '…コツ…コツ…',
  done: {
    s: 'ん？ …あ、終わったんだ',
    m: 'えっ！ もう終わったの！？',
    l: 'ひっくり返る！！ ほんとに終わったの！？',
  } as Record<Size, string>,
  failed: 'えぇ… できなかったの…',
  allDone: '全部終わったの！？ びっくりしすぎて声が出ない…！',
  habitPlus: 'おっ、えらい！',
  habitMinus: 'ん？ …まぁ、そういう日もあるよ',
  fed: 'もぐもぐ… おいしい！',
  levelUp: (lv: number) => `Lv.${lv} になった！`,
  evolve: (stage: Stage) => `見て見て！ ${stage.name}になったよ！`,
  devolve: (stage: Stage) => `うぅ… ${stage.name}に もどっちゃった…`,
  cantFeedEgg: '（卵はまだ食べられない…）',
  noBp: 'BPがないよ… タスクを終わらせてきて！',
  eggCrack: (n: number) => `（卵にひびが入った… あと${CONFIG.EGG_DAYS - n}日）`,
  hatchBefore: '……！？',
  hatch: 'ぴゃっ！？ …うまれた！！',
  eggBroken: '（卵が割れてしまった…）',
  newEgg: '（新しい卵がころがってきた）',
  dayClear: 'きのうは全部できたね！ びっくりした！',
  lvDown: (drop: number, n: number) => `きのう ${n}こ 残ってたよ… （Lv −${drop}）`,
  died: (name: string) => `${name}は いなくなってしまった…`,
  deadline: (name: string, days: number) =>
    days === 0 ? `「${name}」、今日までだよ！` : `「${name}」、あと${days}日だよ！`,
};

/** 時間帯で変わるあいさつ */
export function greeting(chara: Chara, hour = new Date().getHours()): string {
  if (!chara.hatched) return SERIFS.egg;
  if (hour < 11) return SERIFS.greetMorning;
  if (hour < 20) return SERIFS.greetDay;
  return SERIFS.greetNight;
}
