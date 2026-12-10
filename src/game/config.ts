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
    { id: 'baby', name: '幼体', minLv: 1 },
    { id: 'adult', name: '成体', minLv: 10 },
    { id: 'final', name: '最終形態', minLv: 30 },
  ] as Stage[],

  // Lvが下がったとき、姿も前の段階に戻るか（仮）
  STAGE_GOES_BACK: true,

  // 決まったタグ（自分では作れない）（仮）
  TAGS: ['勉強', '生活', '運動', '睡眠', 'その他'],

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

// タグの色（タスクの左の印に使う）
export const TAG_COLORS: Record<string, string> = {
  勉強: '#7CC6F2',
  生活: '#5BBF95',
  運動: '#FF9F5A',
  睡眠: '#9C8CF0',
  その他: '#B9B3A8',
};
