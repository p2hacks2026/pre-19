// =============================================================
// serifs.ts  キャラのセリフと、性格ごとの驚き方
//
// 12/11 決定: 同じキャラでも、性格によってリアクション（セリフと動き）が変わる。
// 性格は卵ごとにランダム（config.ts の PERSONALITIES）。
//   げんき   … 大きく跳ねる。まっすぐ驚く
//   おっとり … ゆっくり。驚くのもワンテンポおそい
//   ツンデレ … 「べ、別に驚いてないし！」 そっぽを向く
//   こわがり … びくっ！ とする。いちばん驚く
// 性格を足すときは PERSONAS に1つ追加して、config.ts の PERSONALITIES にも名前を足す。
// =============================================================

import { CONFIG, type Stage } from '../game/config';
import type { Chara } from '../game/types';
import type { ReactionName } from './CharaStage';

/** 性格で変わらないセリフ（卵のとき・ナレーション） */
export const SERIFS = {
  egg: '…コツ…コツ…',
  cantFeedEgg: '（卵はまだ食べられない…）',
  eggCrack: (n: number) => `（卵にひびが入った… あと${CONFIG.EGG_DAYS - n}日）`,
  hatchBefore: '……！？',
  eggBroken: '（卵が割れてしまった…）',
  newEgg: '（新しい卵がとどいた！）',
  left: (name: string) => `${name}は 愛想をつかして いなくなってしまった…`,
  graduate: (name: string) => `${name}は 最終形態まで育った！ なかまに入ったよ。新しい卵がとどくみたい…！`,
};

export interface Persona {
  /** 一言で性格の説明（プロフィールに出す） */
  about: string;
  done: string[];
  failed: string;
  allDone: string;
  fed: string;
  levelUp: (lv: number) => string;
  evolve: (stage: Stage) => string;
  noBp: string;
  hatch: string;
  dayClear: string;
  affectionDown: (n: number, affection: number) => string;
  lonely: string;
  greet: [morning: string, day: string, night: string];
  deadline: (name: string, days: number) => string;
  hello: string; // モンスター変更で出てきたとき
  /** 成長画面のふきだし（上の行・下の行）。need = あといくつ、next = 次の姿の名前 */
  want: (need: number, next: string) => [string, string];
  maxed: string; // いちばん大きくなったとき
  /** 動き。done = タスク完了、allDone = 全部終わった、talk = タップされた */
  motion: { done: ReactionName; allDone: ReactionName; talk: ReactionName; failed: ReactionName };
}

const days = (d: number) => (d === 0 ? '今日まで' : `あと${d}日`);

export const PERSONAS: Record<string, Persona> = {
  げんき: {
    about: 'いつも元気。大きく跳ねて驚く',
    done: ['えっ！ もう終わったの！？', 'わっ！ ほんとに！？', 'すごい！ びっくりした！'],
    failed: 'えぇ… できなかったの…',
    allDone: '全部終わったの！？ びっくりしすぎて声が出ない…！',
    fed: 'もぐもぐ… おいしい！',
    levelUp: (lv) => `Lv.${lv} になった！`,
    evolve: (stage) => `見て見て！ ${stage.name}になったよ！`,
    noBp: 'BPがないよ… タスクを終わらせてきて！',
    hatch: 'ぴゃっ！？ …うまれた！！',
    dayClear: 'きのうは全部できたね！ びっくりした！',
    affectionDown: (n, a) => (a <= 30 ? `きのうも ${n}こ 残ってた… もう知らない…` : `きのう ${n}こ 残ってたよ… ちょっと さみしい`),
    lonely: 'さいきん そっけないね…',
    greet: ['おはよ！ 今日はなにで驚かせてくれるの？', 'おかえり！ 今日もいっしょに がんばろ！', 'ふぁ… まだ起きてたの？ 寝る前に あと1こ、どう？'],
    deadline: (name, d) => `「${name}」、${days(d)}だよ！`,
    hello: 'やっほー！ また いっしょだね！',
    want: (n, next) => ['はやく ！ がほしいな〜', `あと ${n} ！で ${next}になれるんだ！`],
    maxed: 'もう いちばん大きくなったよ！',
    motion: { done: 'jump', allDone: 'party', talk: 'hop', failed: 'droop' },
  },
  おっとり: {
    about: 'のんびり屋。驚くのがワンテンポおそい',
    done: ['……え〜、もう終わったの〜？', 'わぁ〜… すごいねぇ〜', 'ほぇ〜… びっくりしたぁ〜'],
    failed: 'あらら〜… まぁ、そういう日もあるよぉ',
    allDone: '……え？ ……全部？ ……えぇ〜〜っ！？',
    fed: 'もぐ… もぐ… おいしいねぇ〜',
    levelUp: (lv) => `Lv.${lv} かぁ〜… ふふ〜`,
    evolve: (stage) => `あれぇ〜？ ${stage.name}になってる〜`,
    noBp: 'BP、からっぽだよぉ〜… ゆっくりでいいからね〜',
    hatch: '……ふぁ〜… おはよぉ〜…（うまれた）',
    dayClear: 'きのうは全部できたんだねぇ〜 えらいねぇ〜',
    affectionDown: (n, a) => (a <= 30 ? `${n}こ 残ってたねぇ… ちょっと かなしいなぁ…` : `きのうは ${n}こ 残ってたよぉ〜…`),
    lonely: 'さいきん… あんまり 会えないねぇ…',
    greet: ['ふぁ〜… おはよぉ〜…', 'おかえり〜 ゆっくりしていってねぇ〜', 'もう夜だねぇ〜… ねむねむ…'],
    deadline: (name, d) => `「${name}」… ${days(d)}だった気がする〜`,
    hello: 'ひさしぶり〜… また よろしくねぇ〜',
    want: (n, next) => ['！ … ほしいなぁ〜…', `あと ${n} ！で ${next}だって〜 のんびりいこ〜`],
    maxed: 'いちばん大きくなっちゃったねぇ〜',
    motion: { done: 'sway', allDone: 'jump', talk: 'sway', failed: 'tilt' },
  },
  ツンデレ: {
    about: '素直じゃない。驚いてもそっぽを向く',
    done: ['べ、別に驚いてないし！', 'ふ、ふーん… やるじゃん', 'ちょっとだけ… びっくりした… かも'],
    failed: 'はぁ？ できなかったの？ …べつにいいけど',
    allDone: 'ぜ、全部！？ …す、すごいなんて言ってないからね！',
    fed: 'ま、まあまあ おいしいじゃん…',
    levelUp: (lv) => `Lv.${lv}… と、当然でしょ！`,
    evolve: (stage) => `${stage.name}になった… じろじろ見ないでよ！`,
    noBp: 'BPないじゃん！ さっさとタスク終わらせてきなさいよ',
    hatch: 'な、なによ… うまれてあげたんだから！',
    dayClear: 'きのう全部やったの… ちょっとは見直した',
    affectionDown: (n, a) => (a <= 30 ? `また ${n}こ 残して… もう知らないんだから！` : `${n}こ 残ってたけど？ …べつに気にしてないし`),
    lonely: 'べつに… さみしくなんか ないし…',
    greet: ['おはよ。…べつに待ってたわけじゃないから', 'おかえり。…おそいじゃん', 'まだ起きてるの？ …はやく寝なさいよ'],
    deadline: (name, d) => `「${name}」、${days(d)}でしょ。わすれてないよね？`,
    hello: 'な、なによ… またえらんでくれたの？ …ありがと',
    want: (n, next) => ['べ、別に ！ がほしいわけじゃ…', `…あと ${n} ！で ${next}。はやくしてよね`],
    maxed: 'これ以上 大きくならないわよ。…ありがと',
    motion: { done: 'pui', allDone: 'flip', talk: 'pui', failed: 'shake' },
  },
  こわがり: {
    about: 'びくびくしている。いちばん大きく驚く',
    done: ['ひゃっ！？ お、終わったの！？', 'び、びっくりしたぁ…！', 'ひぃっ！ …あ、タスクか…'],
    failed: 'ひぃ… で、できなかったの…？',
    allDone: 'ぎゃーーっ！！ 全部！？ し、心臓が…！',
    fed: 'こ、これ食べていいの…？ …おいしい',
    levelUp: (lv) => `ひゃっ！ Lv.${lv} に なっちゃった…！`,
    evolve: (stage) => `か、からだが…！ ${stage.name}に なってる…！？`,
    noBp: 'び、BPがないみたい… ごめんね…',
    hatch: 'ひゃあっ！？ …こ、ここどこ…？（うまれた）',
    dayClear: 'き、きのう全部できたの…！？ すごすぎて こわい…',
    affectionDown: (n, a) => (a <= 30 ? `ま、また ${n}こ… ぼく、いらない子…？` : `きのう ${n}こ 残ってた… だいじょうぶ…？`),
    lonely: 'ひとりは こわいよぉ…',
    greet: ['お、おはよう… きょうも いっしょにいてね…', 'お、おかえり…！ まってた…', 'よ、夜は こわいよぉ… はやく寝よ…？'],
    deadline: (name, d) => `ひぃっ！「${name}」、${days(d)}だよ…！`,
    hello: 'ま、また会えた…！ よかったぁ…',
    want: (n, next) => ['！ …もらえたら うれしいな…', `あと ${n} ！で ${next}に…！ ちょっと こわいけど…`],
    maxed: 'こ、こんなに大きくなれた…！',
    motion: { done: 'jolt', allDone: 'flip', talk: 'jolt', failed: 'droop' },
  },
};

/** キャラの性格のセリフ・動き（知らない性格なら げんき） */
export function persona(chara: Pick<Chara, 'personality'>): Persona {
  return PERSONAS[chara.personality] ?? PERSONAS[CONFIG.PERSONALITIES[0]];
}

/** 時間帯で変わるあいさつ */
export function greeting(chara: Chara, hour = new Date().getHours()): string {
  if (!chara.hatched) return SERIFS.egg;
  const p = persona(chara);
  if (chara.affection <= 40) return p.lonely;
  if (hour < 11) return p.greet[0];
  if (hour < 20) return p.greet[1];
  return p.greet[2];
}

export function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}
