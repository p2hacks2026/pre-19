// =============================================================
// sfx.ts  効果音とバイブ
//
// 効果音（12/11 決定: 無料の効果音ファイルを使う）
//   public/sounds/ に置いたファイルがあれば、それを鳴らす（SOUND_FILES）。
//   ファイルがない音は、ブラウザで作る音（Web Audio）を鳴らす（SYNTH）。
//   使っている音ファイルと出どころは public/sounds/README.md
//
// バイブ（Android の Chrome だけ。iPhone の Safari は対応していないので、何も起きない）
//   buzz(30) … 30ミリ秒ふるえる。buzz([40, 60, 40]) … ふるえる・休む・ふるえる
// =============================================================

import { getState } from '../store';

// ファイルで鳴らす音（public/sounds/ に置いたもの）
// 素材: Kenney「Interface Sounds」「Music Jingles」（CC0。クレジット表記なしで使える）を mp3 に変換したもの
// munch（もぐもぐ）は合う音がなかったので、作る音のまま
const SOUND_FILES: Partial<Record<SoundName, string>> = {
  pop: 'confirmation_001.mp3', // タスク完了（げんき）: ポン↑
  big: 'confirmation_002.mp3', // タスク完了（ツンデレ・こわがりの大きな驚き）: キラキラ↑
  hmm: 'question_002.mp3', // 首をかしげる・ぷいっ・そっけない
  boop: 'pluck_002.mp3', // 小さく跳ねる・ゆらゆら・転がってくる
  wobble: 'drop_002.mp3', // 卵がゆれる・いやいや
  sad: 'jingles_PIZZI09.mp3', // できなかった・好感度が下がった（悲しすぎない、2音だけ下がる）
  party: 'jingles_STEEL10.mp3', // 全部達成: 上がっていく明るいメロディ
  levelup: 'jingles_PIZZI10.mp3', // Lvアップ: レミファ#ソ↑
  evolve: 'jingles_STEEL02.mp3', // 進化: 高くまで駆け上がる、いちばん豪華な音
  hatch: 'jingles_PIZZI02.mp3', // 孵化: 音階を上がっていく
  streak: 'confirmation_004.mp3', // 「〇日連続！」: キラキラ
  vanish: 'jingles_PIZZI11.mp3', // いなくなる: 下がっていく
};

// [音の高さ(Hz), 長さ(秒)] の並び。高さ 0 は休み。ファイルがない音はこれで鳴らす
const SYNTH = {
  hmm: [[520, 0.07], [600, 0.1]],
  pop: [[660, 0.07], [990, 0.12]],
  big: [[523, 0.08], [784, 0.08], [1046, 0.2]],
  party: [[523, 0.07], [659, 0.07], [784, 0.07], [1046, 0.07], [784, 0.07], [1046, 0.22]],
  sad: [[440, 0.16], [370, 0.16], [311, 0.3]],
  munch: [[240, 0.05], [0, 0.04], [220, 0.05], [0, 0.04], [260, 0.06]],
  levelup: [[523, 0.07], [659, 0.07], [784, 0.07], [1046, 0.25]],
  evolve: [[523, 0.09], [659, 0.09], [784, 0.09], [1046, 0.09], [1318, 0.09], [1568, 0.35]],
  streak: [[784, 0.08], [988, 0.08], [1175, 0.2]],
  wobble: [[300, 0.05], [0, 0.05], [320, 0.05]],
  hatch: [[392, 0.06], [523, 0.06], [784, 0.06], [1046, 0.06], [1318, 0.28]],
  vanish: [[523, 0.12], [440, 0.12], [349, 0.12], [262, 0.4]],
  boop: [[330, 0.08]],
} satisfies Record<string, [number, number][]>;

export type SoundName = keyof typeof SYNTH;

let ctx: AudioContext | null = null;
const cache = new Map<string, HTMLAudioElement>();
const broken = new Set<string>();

export function playSound(name: SoundName, force = false) {
  if (!force && !getState().settings.sound) return;
  const file = SOUND_FILES[name];
  if (file && !broken.has(file)) {
    playFile(file, name);
    return;
  }
  playSynth(name);
}

function playFile(file: string, name: SoundName) {
  try {
    const src = `${import.meta.env.BASE_URL}sounds/${file}`;
    let base = cache.get(src);
    if (!base) {
      base = new Audio(src);
      base.preload = 'auto';
      cache.set(src, base);
    }
    const a = base.cloneNode(true) as HTMLAudioElement; // 同じ音が重なっても鳴るように
    a.volume = 0.7;
    a.play().catch((err: unknown) => {
      // 自動再生の制限（まだ画面にさわっていない）なら何もしない。読めなかったら作る音にする
      if (err instanceof DOMException && err.name === 'NotAllowedError') return;
      broken.add(file);
      playSynth(name);
    });
  } catch {
    playSynth(name);
  }
}

function playSynth(name: SoundName) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    let t = ctx.currentTime + 0.01;
    for (const [freq, dur] of SYNTH[name]) {
      if (freq > 0) tone(ctx, freq, t, dur);
      t += dur;
    }
  } catch {
    // 音が出せない環境では何もしない
  }
}

function tone(ctx: AudioContext, freq: number, start: number, dur: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.18, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** スマホをふるわせる（設定でオフにできる。対応していない端末では何もしない） */
export function buzz(pattern: number | number[]) {
  if (getState().settings.vibrate === false) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // 何もしない
  }
}

/** この端末でバイブが使えるか（設定画面の説明に使う） */
export const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;
