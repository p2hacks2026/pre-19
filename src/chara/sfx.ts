// =============================================================
// sfx.ts  効果音
// 音のファイルを使わず、ブラウザの音を作る機能（Web Audio）で短い音を鳴らす。
// 音を変えたいときは SOUNDS の数字（音の高さ Hz と長さ 秒）を変える。
// =============================================================

import { getState } from '../store';

// [音の高さ(Hz), 長さ(秒)] の並び。高さ 0 は休み
const SOUNDS = {
  hmm: [[520, 0.07], [600, 0.1]],
  pop: [[660, 0.07], [990, 0.12]],
  big: [[523, 0.08], [784, 0.08], [1046, 0.2]],
  party: [[523, 0.07], [659, 0.07], [784, 0.07], [1046, 0.07], [784, 0.07], [1046, 0.22]],
  sad: [[440, 0.16], [370, 0.16], [311, 0.3]],
  munch: [[240, 0.05], [0, 0.04], [220, 0.05], [0, 0.04], [260, 0.06]],
  levelup: [[523, 0.07], [659, 0.07], [784, 0.07], [1046, 0.25]],
  wobble: [[300, 0.05], [0, 0.05], [320, 0.05]],
  hatch: [[392, 0.06], [523, 0.06], [784, 0.06], [1046, 0.06], [1318, 0.28]],
  vanish: [[523, 0.12], [440, 0.12], [349, 0.12], [262, 0.4]],
  boop: [[330, 0.08]],
} satisfies Record<string, [number, number][]>;

export type SoundName = keyof typeof SOUNDS;

let ctx: AudioContext | null = null;

export function playSound(name: SoundName, force = false) {
  if (!force && !getState().settings.sound) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    let t = ctx.currentTime + 0.01;
    for (const [freq, dur] of SOUNDS[name]) {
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
