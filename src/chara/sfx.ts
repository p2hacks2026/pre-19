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
// munch（もぐもぐ）は合う音がなかったので、作る音（ver2: かぶりつく音3回＋「おいしい♪」の2音に作り直した）
const SOUND_FILES: Partial<Record<SoundName, string>> = {
  pop: 'confirmation_001.mp3', // タスク完了（げんき）: ポン↑
  big: 'confirmation_002.mp3', // タスク完了（ツンデレ・こわがりの大きな驚き）: キラキラ↑
  hmm: 'question_002.mp3', // 首をかしげる・ぷいっ・そっけない
  boop: 'pluck_002.mp3', // 小さく跳ねる・ゆらゆら・転がってくる
  wobble: 'drop_002.mp3', // 卵がゆれる・いやいや
  sad: 'jingles_PIZZI09.mp3', // できなかった・好感度が下がった（悲しすぎない、2音だけ下がる）
  party: 'jingles_STEEL10.mp3', // 全部達成: 上がっていく明るいメロディ（卒業・帰ってきたとき）
  allDone: 'all-done.mp3', // 今日のやることが全部終わった画面のファンファーレ（ver7: チームが用意した音）
  levelup: 'level-up.mp3', // Lvが1上がるごと（ver6: チームが用意した音）
  // ver5: チームが用意した音（Notion「デバッグ・改善点ver5」に添付）。進化するほど長く豪華になる
  hatch: 'hatch.mp3', // 卵から生まれた
  evolve1: 'evolve-baby.mp3', // 幼体になった（生まれた音のすぐあと）
  evolve: 'evolve-adult.mp3', // 成体になった
  evolve2: 'evolve-complete.mp3', // 完全体になった
  evolve3: 'evolve-final.mp3', // 最終形態になった
  eggGet: 'egg-get.mp3', // 新しい卵が届いた（ルーレットが止まった・夜空の卵）
  runaway: 'runaway.mp3', // 愛想をつかして逃げられた・卵が割れた（ver6）
  streak: 'new-day.mp3', // 次の日に「〇日連続！」が出るとき（ver6: 次の日になった瞬間から ここに移した）
  vanish: 'jingles_PIZZI11.mp3', // 卒業して見えなくなる: 下がっていく
  // ver4: チームが えらんだ音（Notion「デバック・改善点ver4」に添付。Pixabay の無料素材）
  taskDone: 'task-done.mp3', // タスク・ルーティン完了（soundshelfstudio「UI chime notification sound」）
  taskFail: 'task-failed.mp3', // できなかった（lucadialessandro「alert sound」）
};

// [音の高さ(Hz), 長さ(秒)] の並び。高さ 0 は休み。ファイルがない音はこれで鳴らす
const SYNTH = {
  hmm: [[520, 0.07], [600, 0.1]],
  pop: [[660, 0.07], [990, 0.12]],
  big: [[523, 0.08], [784, 0.08], [1046, 0.2]],
  party: [[523, 0.07], [659, 0.07], [784, 0.07], [1046, 0.07], [784, 0.07], [1046, 0.22]],
  allDone: [[523, 0.1], [523, 0.1], [523, 0.1], [784, 0.4]],
  sad: [[440, 0.16], [370, 0.16], [311, 0.3]],
  munch: [[240, 0.05], [0, 0.04], [220, 0.05], [0, 0.04], [260, 0.06]],
  levelup: [[523, 0.07], [659, 0.07], [784, 0.07], [1046, 0.25]],
  evolve: [[523, 0.09], [659, 0.09], [784, 0.09], [1046, 0.09], [1318, 0.09], [1568, 0.35]],
  streak: [[784, 0.08], [988, 0.08], [1175, 0.2]],
  wobble: [[300, 0.05], [0, 0.05], [320, 0.05]],
  hatch: [[392, 0.06], [523, 0.06], [784, 0.06], [1046, 0.06], [1318, 0.28]],
  vanish: [[523, 0.12], [440, 0.12], [349, 0.12], [262, 0.4]],
  boop: [[330, 0.08]],
  evolve1: [[523, 0.08], [784, 0.08], [1046, 0.25]],
  eggGet: [[784, 0.08], [1175, 0.2]],
  runaway: [[880, 0.1], [660, 0.1], [440, 0.25]],
  evolve2: [[392, 0.08], [523, 0.08], [659, 0.08], [784, 0.08], [1046, 0.3]],
  evolve3: [[523, 0.09], [659, 0.09], [784, 0.09], [1046, 0.09], [784, 0.09], [1046, 0.09], [1318, 0.09], [1568, 0.4]],
  evolve4: [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.1], [1318, 0.1], [1568, 0.1], [2093, 0.5]],
  taskDone: [[880, 0.08], [1318, 0.2]],
  taskFail: [[392, 0.14], [330, 0.26]],
  crack: [[0, 0.01]], // 作る音（playCrack）
  poyo: [[0, 0.01]], // 作る音（playPoyo）
} satisfies Record<string, [number, number][]>;

export type SoundName = keyof typeof SYNTH;

let ctx: AudioContext | null = null;
const cache = new Map<string, HTMLAudioElement>();
const broken = new Set<string>();
let levelupAudio: HTMLAudioElement | null = null; // いま鳴っているLvアップの音

export function playSound(name: SoundName, force = false) {
  if (!force && !getState().settings.sound) return;
  // Lvアップの音は2秒あるので、続けてLvが上がる・進化するときは 前の音を止めて重ならないようにする（ver6）
  if (name === 'levelup' || name.startsWith('evolve')) levelupAudio?.pause();
  if (name === 'evolve4') {
    // 超最終形態（ver3）: 「シュワーン」と上がる音 → はなやかなメロディ → サックスのかけ上がり を重ねる、いちばん豪華な音
    playFile('jingles_HIT15.mp3', 'evolve4');
    setTimeout(() => playFile('jingles_STEEL07.mp3', 'evolve3'), 450);
    setTimeout(() => playFile('jingles_SAX02.mp3', 'evolve2'), 1500);
    return;
  }
  const file = SOUND_FILES[name];
  if (file && !broken.has(file)) {
    playFile(file, name);
    return;
  }
  playSynth(name);
}

// エサの玉がキャラにとどいたときの音（ver2: BPをあげたときの音が さみしかったので足した）
// 玉が1つとどくごとに、ド・レ・ミ・ソ・ラ… と高くなっていく（ガラスの「キン」を高さを変えて鳴らす）
const ORB_FILE = 'glass_002.mp3';
const ORB_SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2];

/** i 番目の玉がとどいた音 */
export function playOrb(i: number) {
  if (!getState().settings.sound) return;
  const rate = ORB_SCALE[Math.min(i, ORB_SCALE.length - 1)];
  if (broken.has(ORB_FILE)) {
    playSynthNotes([[1046 * rate, 0.12]], 'sine');
    return;
  }
  playFile(ORB_FILE, 'boop', rate);
}

function playFile(file: string, name: SoundName, rate = 1) {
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
    if (name === 'levelup') levelupAudio = a;
    if (rate !== 1) {
      // 速く鳴らして 音を高くする（高さを保つ機能を切る）
      a.preservesPitch = false;
      (a as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = false;
      a.playbackRate = rate;
    }
    a.play().catch((err: unknown) => {
      // 自動再生の制限（まだ画面にさわっていない）なら何もしない。読めなかったら作る音にする
      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'AbortError')) return; // AbortError = 鳴る前に止めた
      broken.add(file);
      playSynth(name);
    });
  } catch {
    playSynth(name);
  }
}

function playSynth(name: SoundName) {
  if (name === 'munch') return playMunch();
  if (name === 'crack') return playCrack();
  if (name === 'poyo') return playPoyo();
  playSynthNotes(SYNTH[name]);
}

function audio() {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function playSynthNotes(notes: [number, number][], type: OscillatorType = 'triangle') {
  try {
    const c = audio();
    let t = c.currentTime + 0.01;
    for (const [freq, dur] of notes) {
      if (freq > 0) tone(c, freq, t, dur, type);
      t += dur;
    }
  } catch {
    // 音が出せない環境では何もしない
  }
}

/** 卵の殻が割れる音（ver3）: 「パキッ… パキパキッ」と 短いノイズを何回か */
function playCrack(big = true) {
  try {
    const c = audio();
    let t = c.currentTime + 0.01;
    const hits = big ? [0, 0.16, 0.24, 0.3, 0.42] : [0, 0.12];
    for (const [i, dt] of hits.entries()) crackle(c, t + dt, 2200 + i * 500, i === hits.length - 1 ? 0.09 : 0.05);
  } catch {
    // 何もしない
  }
}

/** ノイズを高い音だけ通して、すぐ消す（殻のかけらの「パキッ」） */
function crackle(c: AudioContext, start: number, freq: number, dur: number) {
  const len = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 1.2;
  const g = c.createGain();
  g.gain.value = 0.9;
  src.connect(f).connect(g).connect(c.destination);
  src.start(start);
}

/** 小さく「パキッ」（卵にひびが入った日） */
export function playSmallCrack() {
  if (!getState().settings.sound) return;
  playCrack(false);
}

/** キャラをさわったときの「ぽよ」（ver3）: やわらかい音が ぽよんと上がって少し下がる、を2回 */
function playPoyo() {
  try {
    const c = audio();
    const t = c.currentTime + 0.01;
    boing(c, t, 330, 620, 470, 0.16);
    boing(c, t + 0.15, 400, 700, 560, 0.18);
  } catch {
    // 何もしない
  }
}

function boing(c: AudioContext, start: number, from: number, peak: number, end: number, dur: number) {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(peak, start + dur * 0.35);
  osc.frequency.exponentialRampToValueAtTime(end, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(c.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** もぐもぐ: 「はむっ」と かぶりつく音を3回 → 「おいしい♪」と2音上がる */
function playMunch() {
  try {
    const c = audio();
    let t = c.currentTime + 0.01;
    for (const [hi, lo] of [[420, 140], [380, 130], [460, 150]]) {
      chomp(c, hi, lo, t);
      t += 0.13;
    }
    t += 0.05;
    tone(c, 784, t, 0.1, 'sine');
    tone(c, 1175, t + 0.1, 0.22, 'sine');
    tone(c, 1568, t + 0.1, 0.22, 'triangle', 0.06); // キラッと重ねる
  } catch {
    // 何もしない
  }
}

/** 高い音から低い音へ一気に下がる、短い「はむっ」 */
function chomp(c: AudioContext, hi: number, lo: number, start: number) {
  const osc = c.createOscillator();
  const filter = c.createBiquadFilter();
  const gain = c.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(hi, start);
  osc.frequency.exponentialRampToValueAtTime(lo, start + 0.08);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.16, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
  osc.connect(filter).connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(start + 0.1);
}

function tone(ctx: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = 'triangle', vol = 0.18) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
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
