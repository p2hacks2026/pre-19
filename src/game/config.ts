// =============================================================
// config.ts  ゲームの数字・名前をまとめたファイル
// 仕様が決まったら、ここの数字を書き換えるだけで全体に反映される。
// 「仮」と書いてあるものは、まだチームで決まっていない数字。
// 仕様: Notion「アプリ仕様まとめ（キャラ育成Todo）」
// =============================================================

export type StageId = 'egg' | 'baby' | 'adult' | 'final' | 'complete' | 'ultimate';

export interface Stage {
  id: StageId;
  name: string;
  minLv: number;
  /** ひみつの段階。成長画面のロードマップには出さない（図鑑では「？？？」） */
  secret?: boolean;
}

export interface CharaKind {
  id: string;
  name: string;
  color: string; // アプリのメインカラー（Figma「キャラデザまとめ」）
  egg: string; // 卵の呼び方（模様の色が、生まれる種類のヒント）
  /** 姿ごとの名前（Figma「キャラデザまとめ v2」。図鑑に出す。2段階目からの名前は仮） */
  forms: Partial<Record<StageId, string>>;
}

export const CONFIG = {
  // タスク・ルーティン・ログイン 1つで もらえるBP（卵の間はもらえない。12/11 決定）（仮）
  BP_PER_ITEM: 20,

  // その日のやることを全部終わらせたときのボーナスBP（ログインだけの日はもらえない）（仮）
  ALL_DONE_BONUS: 50,

  // 次のLvに必要なBP = EXP_BASE + EXP_STEP × いまのLv（Lvが高いほど多くいる）（仮）
  //   12/11 夜 変更: 50＋10×Lv だと 1日7〜10個やる人が1週間くらいで卒業してしまうので 2倍にした
  //   例: Lv1→2 は 120、Lv10→11 は 300、Lv20→21 は 500
  //   1日10個（250BP）やると、孵化から 約3日で成体（Lv6・合計800BP）、約2週間で卒業（Lv15・3,500BP）、
  //   約1か月で最終形態（Lv25・8,400BP）
  EXP_BASE: 100,
  EXP_STEP: 20,

  // 卵が孵化するまでの日数（全部終わらせた日を数える）
  EGG_DAYS: 3,

  // 毎日かならず付く「ログイン」タスクの名前（アプリを開くと自動で達成。12/11 決定）
  LOGIN_NAME: 'アプリをひらく',

  // 姿の段階。minLv 以上で その段階になる。Lvは下がらないので、退化もしない（区切りの数字は仮）
  // 12/11 決定: 3段階目が「完全体」、いちばん豪華な4段階目が「最終形態」
  STAGES: [
    { id: 'egg', name: '卵', minLv: 0 },
    { id: 'baby', name: '幼体', minLv: 1 },
    { id: 'adult', name: '成体', minLv: 6 },
    { id: 'complete', name: '完全体', minLv: 15 },
    { id: 'final', name: '最終形態', minLv: 25 },
    // ver3: Figma「キャラデザまとめ v2」の Lv50案。ひみつの姿（ロードマップには出さず、図鑑では「？？？」）
    { id: 'ultimate', name: '超最終形態', minLv: 50, secret: true },
  ] as Stage[],

  // 3段階目（完全体）まで育てると「卒業」して、新しい卵がもらえる（12/11 決定）。
  // 卒業したキャラは「なかま」に入り、モンスター変更でいつでも戻せる。戻して育てつづけると最終形態になる
  GRADUATE_STAGE: 'complete' as StageId,

  // 好感度（12/11 決定: サボってもLvは下げず、好感度が下がる。0になると愛想をつかしていなくなる）（数字は仮）
  AFFECTION_MAX: 100,
  AFFECTION_START: 100, // うまれたときの好感度
  AFFECTION_UP: 10, // 全部終わらせた日に上がる
  AFFECTION_LATE: 5, // 期限切れのタスクを あとから終わらせたときに上がる（BPはもらえない）
  // サボった日に下がる量 = AFFECTION_DOWN_MAX × （終わらなかった数 ÷ その日のやることの数）
  //   例: 4つのうち1つ残す → −10、半分残す → −20、1つもやらない → −40
  AFFECTION_DOWN_MAX: 40,
  // 1つもやらない日（アプリも開かない日）がこの日数つづくと、好感度に関係なく いなくなる
  LEAVE_AFTER_ZERO_DAYS: 2,
  // いなくなった子は「家出」して、ぜんぶ終わらせた日がこの日数たまると 改心して帰ってくる（なかまに入る。ver3）
  RETURN_AFTER_CLEAR_DAYS: 7,
  AFFECTION_RETURN: 50, // 帰ってきたときの好感度

  // 連続日数の「きりのいい数字」（12/11 決定: もっと褒める）。この日数になった日は 特別な演出とセリフ
  // ここにない数でも、100日ごとは きりのいい数字にする
  STREAK_MILESTONES: [3, 5, 7, 10, 14, 20, 30, 50, 77, 100, 365],

  // 決まったタグ（自分では作れない）。12/11 決定: 決まったタグ＋「その他」
  TAGS: ['仕事', '運動', '勉強', '生活', '家事', '買い物', '趣味', 'その他'],

  // キャラの種類（Figma「キャラデザまとめ（5キャラ・進化）」）。絵は public/images/chara/<id>/
  // 何が生まれるかはランダム（ルーレットの演出で卵が選ばれる。12/11 決定）
  CHARA_KINDS: [
    {
      id: 'mochidora', egg: '赤い卵', name: 'モチドラ', color: '#FF8F82',
      forms: { baby: 'モチドラ', adult: 'モチドラゴ', complete: 'モチドラゴン', final: 'モチリュウオウ', ultimate: 'モチリュウテイ' },
    },
    {
      id: 'cookie', egg: '黄色い卵', name: 'クッキー', color: '#D9A066',
      forms: { baby: 'クッキー', adult: 'アイシー', complete: 'プリンスクッキー', final: 'キングクッキー', ultimate: 'エンペラークッキー' },
    },
    {
      id: 'mokumoku', egg: '青い卵', name: 'モクモク', color: '#5C9DEB',
      forms: { baby: 'モクモク', adult: 'モクモックン', complete: 'ニジモック', final: 'テンクウモック', ultimate: 'テンカイモック' },
    },
    {
      id: 'mochikko', egg: '緑の卵', name: 'もちっこ', color: '#5BBF95',
      forms: { baby: 'もちっこ', adult: 'はっぱっこ', complete: 'はなっこ', final: 'もりのぬし', ultimate: 'せかいじゅのぬし' },
    },
    {
      id: 'tsunokko', egg: '紫の卵', name: 'ツノッコ', color: '#9C8CF0',
      forms: { baby: 'ツノッコ', adult: 'ツノリン', complete: 'ユニツノ', final: 'ペガツノ', ultimate: 'セイントペガツノ' },
    },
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
