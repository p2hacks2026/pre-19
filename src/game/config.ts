// =============================================================
// config.ts  ゲームの数字・名前をまとめたファイル
// 仕様が決まったら、ここの数字を書き換えるだけで全体に反映される。
// 「仮」と書いてあるものは、まだチームで決まっていない数字。
// 仕様: Notion「アプリ仕様まとめ（キャラ育成Todo）」
// =============================================================

export type Size = 's' | 'm' | 'l';
export type StageId = 'egg' | 'baby' | 'adult' | 'final';

export interface Stage {
  id: StageId;
  name: string;
  minLv: number;
}

export interface CharaKind {
  id: string;
  name: string;
  color: string;
}

export const CONFIG = {
  // タスク1つで もらえるBP（驚きレベル 小・中・大）
  BP_BY_SIZE: { s: 10, m: 30, l: 60 } as Record<Size, number>,
  SIZE_LABEL: { s: '小', m: '中', l: '大' } as Record<Size, string>,

  // その日のやることを全部終わらせたときのボーナスBP
  ALL_DONE_BONUS: 50,

  // 習慣の「＋」1回で もらえるBP（「−」は記録だけ）
  HABIT_PLUS_BP: 5,

  // 1Lv上げるのに必要なEXP（仮）
  EXP_PER_LV: 100,

  // エサボタン1回で あげるBP
  FEED_AMOUNT: 40,

  // サボったときに下がるLv（仮）
  // 下がるLv = 終わらなかった個数 × PENALTY_PER_TASK × 連続でサボった日数
  PENALTY_PER_TASK: 5,

  // 卵が孵化するまでの日数（全部終わらせた日を数える）
  EGG_DAYS: 3,

  // 姿の段階。minLv 以上で その段階になる
  STAGES: [
    { id: 'egg', name: '卵', minLv: 0 },
    { id: 'baby', name: 'ベビー', minLv: 1 },
    { id: 'adult', name: 'おとな', minLv: 10 },
    { id: 'final', name: 'さいごの姿', minLv: 30 },
  ] as Stage[],

  // Lvが下がったとき、姿も前の段階に戻るか（仮）
  STAGE_GOES_BACK: true,

  // 決まったタグ（自分では作れない）。Figma「画面案 v3実験」のタグ
  TAGS: ['仕事', '運動', '勉強', '生活', '家事', '買い物', '趣味', 'その他'],

  // キャラの種類（仮）。絵ができたら public/images/chara/<id>/ に置く
  // 何が生まれるかは、いまは「卵からランダム」（仮）
  CHARA_KINDS: [
    { id: 'mochikko', name: 'もちっこ', color: '#8ED9B5' },
    { id: 'pomu', name: 'ぽむ', color: '#FFB48F' },
    { id: 'tsunorin', name: 'つのりん', color: '#B8ABF5' },
  ] as CharaKind[],

  // 性格（発表までは1〜2種類にしぼる予定）（仮）
  PERSONALITIES: ['げんき'],

  // ホームの「今日やること」に最初から見せる数。残りは「ほかN件」で折りたたむ（仮）
  HOME_VISIBLE_ITEMS: 4,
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
