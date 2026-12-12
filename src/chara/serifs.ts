// =============================================================
// serifs.ts  キャラのセリフと、性格ごとの驚き方
//
// 12/11 決定: 同じキャラでも、性格によってリアクション（セリフと動き）が変わる。
// 性格は卵ごとにランダム（config.ts の PERSONALITIES）。
//   げんき   … 大きく跳ねる。まっすぐ驚く
//   おっとり … ゆっくり。驚くのもワンテンポおそい
//   ツンデレ … 「べ、別に驚いてないし！」 そっぽを向く
//   こわがり … びくっ！ とする。いちばん驚く
// 12/11 決定: 好感度で反応が変わる（high = なかよし / mid = ふつう / low = さみしい）。
//   low のときは セリフがそっけなくなり、動きも小さくなる（motion.low）。
// 性格を足すときは PERSONAS に1つ追加して、config.ts の PERSONALITIES にも名前を足す。
// セリフの一覧は Notion「キャラのセリフ一覧」にも書き出してある（直したら両方そろえる）。
// =============================================================

import { CONFIG, type Stage } from '../game/config';
import type { Chara } from '../game/types';
import type { ReactionName } from './CharaStage';

/** 性格で変わらないセリフ（卵のとき・ナレーション） */
export const SERIFS = {
  egg: ['…コツ…コツ…', '（卵が ちょっと あたたかくなった）', '（なかで なにか 動いた…？）'],
  cantFeedEgg: '（卵はまだ食べられない… うまれたら BPをあげられるよ）',
  eggCrack: (n: number) => `（卵にひびが入った… あと${CONFIG.EGG_DAYS - n}日）`,
  eggAllDone: '（卵が ぐらぐら ゆれている…！ 今日のぶん ぜんぶ終わった！）',
  eggStreak: (n: number) => (n > 0 ? `（卵が ぽかぽかしている… ${n}日つづいてるよ）` : '（卵がとどいた。今日のやることを ぜんぶ終わらせよう）'),
  lateEgg: '（卵が すこし うれしそう）',
  hatchBefore: '……！？',
  eggBroken: '（卵が割れてしまった…）',
  newEgg: '（新しい卵がとどいた！）',
  // 12/12: とくべつな子（ホシマジョ）の卵。5種類ぜんぶを 完全体まで育てると 1回だけ とどく
  starEgg: '（5体みんなを育てた あなたに、夜空から 卵が とどいた…！）',
  left: (name: string, reason: 'affection' | 'zero') =>
    reason === 'zero' ? `${name}は ずっと ひとりぼっちで… どこかへ行ってしまった…` : `${name}は 愛想をつかして いなくなってしまった…`,
  // ver3: いなくなったあとの ひとこと（家出しているだけ。ぜんぶ終わらせた日が7日たまると帰ってくる）
  leftHint: (name: string) => `…${name}が 改心したら、また会えるかも…？（その日のやることを ぜんぶ終わらせた日が ${CONFIG.RETURN_AFTER_CLEAR_DAYS}日たまると…）`,
  returned: (name: string) => `${name}が 帰ってきた！「…ただいま。もう いなくならないよ」 なかまに入ったよ`,
  /** 卵がかえったとき、名前をきく */
  askName: 'うまれた子に 名前をつけてあげよう！',
  graduate: (name: string) => `${name}は 完全体まで育った！ なかまに入ったよ。新しい卵がとどくみたい…！`,
};

export type Tier = 'high' | 'mid' | 'low';

/** 好感度の段階。70以上 = なかよし、40以上 = ふつう、それより下 = さみしい */
export function tierOf(affection: number): Tier {
  if (affection >= 70) return 'high';
  if (affection >= 40) return 'mid';
  return 'low';
}

export interface Persona {
  /** 一言で性格の説明（プロフィールに出す） */
  about: string;
  /** タスク完了。好感度の段階で変わる */
  done: Record<Tier, string[]>;
  failed: string[];
  /** 期限切れのタスクを あとで終わらせた */
  lateDone: string[];
  allDone: string[];
  fed: string[];
  levelUp: (lv: number) => string;
  evolve: (stage: Stage) => string;
  noBp: string;
  hatch: string;
  dayClear: string[];
  /** サボった次の日。pct = 終わらなかった割合（%）、zero = 何もしなかった日がつづいた数 */
  affectionDown: (pct: number, affection: number, zero: number) => string;
  /** その日はじめて開いたとき。n = 連続日数 */
  streak: (n: number) => string;
  /** 連続日数が きりのいい数字（3・7・10・30・100日など）のとき。いつもより大きく褒める */
  milestone: (n: number) => string;
  lonely: string;
  greet: [morning: string, day: string, night: string];
  deadline: (name: string, days: number) => string;
  hello: string; // モンスター変更で出てきたとき
  /** 成長画面のふきだし（上の行・下の行）。need = あといくつ、next = 次の姿の名前 */
  want: (need: number, next: string) => [string, string];
  maxed: string; // いちばん大きくなったとき
  /** 動き。done = タスク完了、allDone = 全部終わった、talk = タップされた、low = 好感度が低いとき */
  motion: { done: ReactionName; allDone: ReactionName; talk: ReactionName; failed: ReactionName; low: ReactionName };
}

const days = (d: number) => (d === 0 ? '今日まで' : `あと${d}日`);

export const PERSONAS: Record<string, Persona> = {
  げんき: {
    about: 'いつも元気。大きく跳ねて驚く',
    done: {
      high: ['えっ！ もう終わったの！？', 'わっ！ ほんとに！？ すごーい！', 'びっくりした！ きみって天才！？', 'やったー！ また驚かされちゃった！'],
      mid: ['おっ、終わったんだ！', 'へぇー、やるじゃん！', 'わっ、びっくり！'],
      low: ['…あ、終わったんだ', '…ふーん、そっか', 'ちょっとだけ… びっくりしたかも'],
    },
    failed: ['えぇ… できなかったの…', 'ざんねん… つぎは いけるよ！', 'そっかぁ… ドンマイ！'],
    lateDone: ['おそくなっても ちゃんとやったんだ！ えらい！', 'わすれてなかったんだね！ うれしい！'],
    allDone: ['全部終わったの！？ びっくりしすぎて 声が出ない…！', 'ぜ、ぜんぶ！？ 今日いちばんの びっくりだよ！'],
    fed: ['もぐもぐ… おいしい！', 'うまーっ！ もっとちょうだい！', 'はむっ！ 元気が出てきた！'],
    levelUp: (lv) => `Lv.${lv} になった！ からだが軽い！`,
    evolve: (stage) => `見て見て！ ${stage.name}になったよ！ かっこいい！？`,
    noBp: 'BPがないよ… タスクを終わらせてきて！',
    hatch: 'ぴゃっ！？ …うまれた！！ よろしくね！',
    dayClear: ['きのうは全部できたね！ びっくりした！', 'きのうも かんぺき！ だいすき！'],
    affectionDown: (pct, a, zero) =>
      zero > 0 ? 'きのう… 会いに来てくれなかったね…' : a < 40 ? `きのう ${pct}%も 残ってた… もう知らない…` : `きのう ${pct}% 残ってたよ… ちょっと さみしい`,
    streak: (n) => (n > 0 ? `${n}日連続！ 今日も驚かせてね！` : 'おはよ！ 今日から いっしょに がんばろ！'),
    milestone: (n) => `す、すごーい！！ ${n}日連続だよ！？ こんなに つづくなんて びっくりしすぎて ひっくり返りそう！`,
    lonely: 'さいきん そっけないね…',
    greet: ['おはよ！ 今日はなにで驚かせてくれるの？', 'おかえり！ 今日もいっしょに がんばろ！', 'ふぁ… まだ起きてたの？ 寝る前に あと1こ、どう？'],
    deadline: (name, d) => `「${name}」、${days(d)}だよ！`,
    hello: 'やっほー！ また いっしょだね！',
    want: (n, next) => ['はやく ！ がほしいな〜', `あと ${n} ！で ${next}になれるんだ！`],
    maxed: 'もう いちばん大きくなったよ！ ありがとう！',
    motion: { done: 'jump', allDone: 'party', talk: 'hop', failed: 'droop', low: 'sulk' },
  },
  おっとり: {
    about: 'のんびり屋。驚くのがワンテンポおそい',
    done: {
      high: ['……え〜、もう終わったの〜？', 'わぁ〜… すごいねぇ〜', 'ほぇ〜… びっくりしたぁ〜', 'ふふ〜 さすがだねぇ〜'],
      mid: ['あら〜 終わったんだねぇ', 'ほぉ〜… えらいねぇ', 'ん〜？ …あ、できたんだ〜'],
      low: ['……ふ〜ん……', '…そうなんだぁ…', '……（ちらっ）'],
    },
    failed: ['あらら〜… まぁ、そういう日もあるよぉ', 'だいじょうぶ〜 あしたが あるよぉ〜'],
    lateDone: ['おそくても いいんだよぉ〜 えらいねぇ〜', 'ちゃ〜んと やったんだねぇ〜 うれしいなぁ'],
    allDone: ['……え？ ……全部？ ……えぇ〜〜っ！？', 'ぜんぶ〜！？ ……ちょっと まって〜 おどろくの まにあわない〜'],
    fed: ['もぐ… もぐ… おいしいねぇ〜', 'ん〜 しあわせ〜', 'ゆっくり 味わうねぇ〜'],
    levelUp: (lv) => `Lv.${lv} かぁ〜… ふふ〜`,
    evolve: (stage) => `あれぇ〜？ ${stage.name}に なってる〜 …すてき〜`,
    noBp: 'BP、からっぽだよぉ〜… ゆっくりでいいからね〜',
    hatch: '……ふぁ〜… おはよぉ〜…（うまれた）',
    dayClear: ['きのうは全部できたんだねぇ〜 えらいねぇ〜', 'きのうも のんびり かんぺき〜'],
    affectionDown: (pct, a, zero) =>
      zero > 0 ? 'きのうは… 来なかったねぇ… まってたよぉ…' : a < 40 ? `${pct}%も 残ってたねぇ… ちょっと かなしいなぁ…` : `きのうは ${pct}% 残ってたよぉ〜…`,
    streak: (n) => (n > 0 ? `${n}日も つづいてるんだねぇ〜 すごいねぇ〜` : 'ふぁ〜… 今日から よろしくねぇ〜'),
    milestone: (n) => `わぁ〜… ${n}日も つづいたんだねぇ〜 ほんとうに すごいよぉ〜 おいわいしようねぇ〜`,
    lonely: 'さいきん… あんまり 会えないねぇ…',
    greet: ['ふぁ〜… おはよぉ〜…', 'おかえり〜 ゆっくりしていってねぇ〜', 'もう夜だねぇ〜… ねむねむ…'],
    deadline: (name, d) => `「${name}」… ${days(d)}だった気がする〜`,
    hello: 'ひさしぶり〜… また よろしくねぇ〜',
    want: (n, next) => ['！ … ほしいなぁ〜…', `あと ${n} ！で ${next}だって〜 のんびりいこ〜`],
    maxed: 'いちばん大きくなっちゃったねぇ〜 ありがとねぇ〜',
    motion: { done: 'sway', allDone: 'jump', talk: 'sway', failed: 'tilt', low: 'sulk' },
  },
  ツンデレ: {
    about: '素直じゃない。驚いてもそっぽを向く',
    done: {
      high: ['べ、別に驚いてないし！', 'ふ、ふーん… やるじゃん', 'ちょっとだけ… びっくりした… かも', 'ま、まあ… すごいって言ってあげても いいけど'],
      mid: ['ふーん。終わったんだ', 'あっそ。…やるじゃん', 'べつに… おどろいてないから'],
      low: ['…で？', '…どうせ たまたまでしょ', '…ふん'],
    },
    failed: ['はぁ？ できなかったの？ …べつにいいけど', 'つぎは ちゃんとやりなさいよね'],
    lateDone: ['お、おそいのよ！ …でも まあ、やったなら いいけど', 'わすれてなかったのね。…ちょっとだけ 見直した'],
    allDone: ['ぜ、全部！？ …す、すごいなんて言ってないからね！', 'ちょ、ちょっと！ 全部とか… びっくりさせないでよ！'],
    fed: ['ま、まあまあ おいしいじゃん…', 'べ、べつに おなか すいてたわけじゃ… もぐ', 'もっと…じゃなくて、もう いいわよ！'],
    levelUp: (lv) => `Lv.${lv}… と、当然でしょ！`,
    evolve: (stage) => `${stage.name}になった… じろじろ見ないでよ！ …かっこいい？`,
    noBp: 'BPないじゃん！ さっさとタスク終わらせてきなさいよ',
    hatch: 'な、なによ… うまれてあげたんだから！',
    dayClear: ['きのう全部やったの… ちょっとは見直した', 'きのうも かんぺき？ …ふん、やるじゃない'],
    affectionDown: (pct, a, zero) =>
      zero > 0 ? 'きのう どこ行ってたのよ… べつに まってないけど' : a < 40 ? `また ${pct}%も 残して… もう知らないんだから！` : `${pct}% 残ってたけど？ …べつに気にしてないし`,
    streak: (n) => (n > 0 ? `${n}日連続… ま、まあまあね。今日もやりなさいよ` : 'きょうから？ …しょうがないわね、つきあってあげる'),
    milestone: (n) => `${n}日連続…！？ …べ、べつに感動なんてしてないんだから！ …でも、ほんとに えらいわよ`,
    lonely: 'べつに… さみしくなんか ないし…',
    greet: ['おはよ。…べつに待ってたわけじゃないから', 'おかえり。…おそいじゃん', 'まだ起きてるの？ …はやく寝なさいよ'],
    deadline: (name, d) => `「${name}」、${days(d)}でしょ。わすれてないよね？`,
    hello: 'な、なによ… またえらんでくれたの？ …ありがと',
    want: (n, next) => ['べ、別に ！ がほしいわけじゃ…', `…あと ${n} ！で ${next}。はやくしてよね`],
    maxed: 'これ以上 大きくならないわよ。…ありがと',
    motion: { done: 'pui', allDone: 'flip', talk: 'pui', failed: 'shake', low: 'sulk' },
  },
  こわがり: {
    about: 'びくびくしている。いちばん大きく驚く',
    done: {
      high: ['ひゃっ！？ お、終わったの！？', 'び、びっくりしたぁ…！', 'ひぃっ！ …あ、タスクか… すごい…', 'き、きみ… すごすぎて こわい…！'],
      mid: ['ひゃっ… お、終わったんだ…', 'び、びっくり… した…', 'ど、どきどきした…'],
      low: ['…あ… うん…', '…（びくっ）…', '…お、終わったんだ… そう…'],
    },
    failed: ['ひぃ… で、できなかったの…？', 'だ、だいじょうぶ… ぼくも よく失敗する…'],
    lateDone: ['お、おそくても… やってくれた…！ うれしい…', 'わ、わすれられて なかった…！'],
    allDone: ['ぎゃーーっ！！ 全部！？ し、心臓が…！', 'ひゃああっ！ ぜ、ぜんぶ…！？ たおれそう…！'],
    fed: ['こ、これ食べていいの…？ …おいしい', 'も、もぐもぐ… しあわせ…', 'あ、ありがとう… こわくない味…'],
    levelUp: (lv) => `ひゃっ！ Lv.${lv} に なっちゃった…！`,
    evolve: (stage) => `か、からだが…！ ${stage.name}に なってる…！？ つ、つよそう…`,
    noBp: 'び、BPがないみたい… ごめんね…',
    hatch: 'ひゃあっ！？ …こ、ここどこ…？（うまれた）',
    dayClear: ['き、きのう全部できたの…！？ すごすぎて こわい…', 'き、きのうも ぜんぶ…！ あ、あんしんした…'],
    affectionDown: (pct, a, zero) =>
      zero > 0 ? 'き、きのう… ひとりで こわかったよぉ…' : a < 40 ? `ま、また ${pct}%も… ぼく、いらない子…？` : `きのう ${pct}% 残ってた… だいじょうぶ…？`,
    streak: (n) => (n > 0 ? `${n}日連続…！ い、いっしょにいてくれて ありがとう…` : 'き、きょうから… よろしくね…'),
    milestone: (n) => `${n}日連続…！！ すごい… すごいよ…！ ずっと いっしょにいてくれて、うれしい…！`,
    lonely: 'ひとりは こわいよぉ…',
    greet: ['お、おはよう… きょうも いっしょにいてね…', 'お、おかえり…！ まってた…', 'よ、夜は こわいよぉ… はやく寝よ…？'],
    deadline: (name, d) => `ひぃっ！「${name}」、${days(d)}だよ…！`,
    hello: 'ま、また会えた…！ よかったぁ…',
    want: (n, next) => ['！ …もらえたら うれしいな…', `あと ${n} ！で ${next}に…！ ちょっと こわいけど…`],
    maxed: 'こ、こんなに大きくなれた…！ ありがとう…',
    motion: { done: 'jolt', allDone: 'flip', talk: 'jolt', failed: 'droop', low: 'sulk' },
  },
};

/** キャラの性格のセリフ・動き（知らない性格なら げんき） */
export function persona(chara: Pick<Chara, 'personality'>): Persona {
  return PERSONAS[chara.personality] ?? PERSONAS[CONFIG.PERSONALITIES[0]];
}

/** タスク完了のセリフ（好感度で変わる） */
export function doneLine(chara: Pick<Chara, 'personality' | 'affection'>): string {
  return pick(persona(chara).done[tierOf(chara.affection)]);
}

/** 時間帯で変わるあいさつ（好感度が低いと さみしそう） */
export function greeting(chara: Chara, userName = '', hour = new Date().getHours()): string {
  if (!chara.hatched) return SERIFS.egg[0];
  const p = persona(chara);
  if (tierOf(chara.affection) === 'low') return p.lonely;
  // ver3: はじめに つけた あなたの名前で呼ぶ
  const call = userName ? `${userName}、` : '';
  if (hour >= 5 && hour < 11) return call + p.greet[0];
  if (hour >= 11 && hour < 17) return call + p.greet[1];
  return call + p.greet[2];
}

export function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}
