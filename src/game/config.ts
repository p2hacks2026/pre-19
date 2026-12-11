// =============================================================
// config.ts  ゲームの数字・名前をまとめたファイル
// 仕様が決まったら、ここの数字を書き換えるだけで全体に反映される。
// 「仮」と書いてあるものは、まだチームで決まっていない数字。
// 仕様: Notion「アプリ仕様まとめ（キャラ育成Todo）」
// =============================================================

export type StageId = 'egg' | 'baby' | 'adult' | 'final' | 'complete';

export interface Stage {
  id: StageId;
  name: string;
  minLv: number;
}

export interface CharaKind {
  id: string;
  name: string;
  color: string; // アプリのメインカラー（Figma「キャラデザまとめ」）
  egg: string; // 卵の呼び方（模様の色が、生まれる種類のヒント）
}

export const CONFIG = {
  // タスク・ルーティン1つで もらえるBP（12/11: 驚きレベルはなくした）（仮）
  BP_PER_ITEM: 20,

  // その日のやることを全部終わらせたときのボーナスBP（仮）
  ALL_DONE_BONUS: 50,

  // 1Lv上げるのに必要なBP（仮）
  EXP_PER_LV: 100,

  // 成長画面のボタン1回で使うBP
  FEED_AMOUNT: 30,

  // 卵が孵化するまでの日数（全部終わらせた日を数える）
  EGG_DAYS: 3,

  // 姿の段階。minLv 以上で その段階になる。Lvは下がらないので、退化もしない（12/11 決定。区切りの数字は仮）
  STAGES: [
    { id: 'egg', name: '卵', minLv: 0 },
    { id: 'baby', name: '幼体', minLv: 1 },
    { id: 'adult', name: '成体', minLv: 6 },
    { id: 'final', name: '最終形態', minLv: 15 },
    { id: 'complete', name: '完全体', minLv: 25 },
  ] as Stage[],

  // 最終形態まで育てると「卒業」して、新しい卵がもらえる（12/11 決定）。
  // 卒業したキャラは「なかま」に入り、モンスター変更でいつでも戻せる。戻して育てつづけると完全体になる
  GRADUATE_STAGE: 'final' as StageId,

  // 親密度（12/11 決定: サボってもLvは下げず、親密度が下がる。0になると愛想をつかしていなくなる）（数字は仮）
  AFFECTION_MAX: 100,
  AFFECTION_START: 100, // うまれたときの親密度
  AFFECTION_UP: 10, // 全部終わらせた日に上がる
  AFFECTION_DOWN_BASE: 20, // サボった日に下がる（基本）
  AFFECTION_DOWN_PER_ITEM: 10, // サボった日に、残した1つごとに さらに下がる
  // 例: 2つ残す日が続くと −40 ずつ → 3日目でいなくなる。1つなら −30 ずつ → 4日目

  // 決まったタグ（自分では作れない）。12/11 決定: 決まったタグ＋「その他」
  TAGS: ['仕事', '運動', '勉強', '生活', '家事', '買い物', '趣味', 'その他'],

  // キャラの種類（Figma「キャラデザまとめ（5キャラ・進化）」）。絵は public/images/chara/<id>/
  // 何が生まれるかはランダム（ルーレットの演出で卵が選ばれる。12/11 決定）
  CHARA_KINDS: [
    { id: 'mochidora', egg: '赤い卵', name: 'モチドラ', color: '#FF8F82' },
    { id: 'cookie', egg: '黄色い卵', name: 'クッキー', color: '#D9A066' },
    { id: 'mokumoku', egg: '青い卵', name: 'モクモク', color: '#5C9DEB' },
    { id: 'mochikko', egg: '緑の卵', name: 'もちっこ', color: '#5BBF95' },
    { id: 'tsunokko', egg: '紫の卵', name: 'ツノッコ', color: '#9C8CF0' },
  ] as CharaKind[],

  // 性格（12/11 決定: 同じキャラでも性格でセリフと驚き方が変わる）。卵ごとにランダム
  // セリフと動きは src/chara/serifs.ts
  PERSONALITIES: ['げんき', 'おっとり', 'ツンデレ', 'こわがり'],
};

// タグの色（Figma「画面案 v3実験」）。bg = 下地、fg = 文字
export const TAG_STYLE: Record<string, { bg: string; fg: string }> = {
  仕事: { bg: '#e3ecff', fg: '#2f5bd8' },
  運動: { bg: '#e1f5d8', fg: '#2e7d32' },
  勉強: { bg: '#eee6ff', fg: '#6b4bd6' },
  生活: { bg: '#fff0dc', fg: '#b26a00' },
  家事: { bg: '#dff4f2', fg: '#127a70' },
  買い物: { bg: '#ffe6ee', fg: '#b83c68' },
  趣味: { bg: '#fff5cc', fg: '#8a6a00' },
  その他: { bg: '#eceff4', fg: '#5b6475' },
  睡眠: { bg: '#e6e9ff', fg: '#4b57b5' }, // 前のタグ（もう選べないが、前に作ったタスクのため残す）
};

export function tagStyle(tag: string) {
  return TAG_STYLE[tag] ?? TAG_STYLE['その他'];
}
