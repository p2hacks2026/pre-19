// =============================================================
// CharaStage.tsx  ホームのキャラと、リアクションの動き
//
// 使い方（Home.tsx から）:
//   await charaCtl.react('jump')   … 動きを1つ再生する（終わるまで待てる）
//   charaCtl.mark('！')            … 頭の上に文字をポンと出す
//   charaCtl.confetti()            … 紙吹雪
//
// 動きの名前（REACTIONS に書いてある）:
//   tilt（首かしげ）/ hop（小さく跳ねる）/ jump（びっくり）/ flip（ひっくり返る）
//   party（全部達成）/ droop（しょんぼり）/ shake（いやいや）/ munch（もぐもぐ）
//   spin（Lvアップ）/ pop（ぽんっと出てくる）/ wobble（卵がゆれる）
//   vanish（消える）/ rollIn（新しい卵が転がってくる）/ evolve（進化）/ hatch（孵化）/ sulk（好感度が低い）
//
// 発表のルール: 点滅・鮮やかな赤のフラッシュ・急な画面反転は使わない。
// =============================================================

import { animate, motion, type DOMKeyframesDefinition } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Chara } from '../game/types';
import { CharaArt, type Face } from './CharaArt';
import { fx } from './fx';
import { prefersReducedMotion, wait } from './motionPref';
import { playSound, type SoundName } from './sfx';

interface Reaction {
  sound?: SoundName;
  mark?: [string, MarkType?];
  confetti?: number;
  frames: DOMKeyframesDefinition;
  times: number[];
  duration: number; // 秒
  ease?: 'easeOut' | 'easeInOut' | 'easeIn';
  keep?: boolean; // 終わったあと、そのままの形で止めておく（消えたまま など）
}

// リアクションの中身。動きを足したいときは、ここに1つ追加する
// frames の各値と times は同じ数にそろえる（times は 0〜1 のどの時点か）
const REACTIONS = {
  tilt: {
    sound: 'hmm',
    mark: ['？', 'small'],
    frames: { rotate: [0, -14, -14, 0] },
    times: [0, 0.25, 0.75, 1],
    duration: 0.9,
  },
  hop: {
    sound: 'boop',
    frames: { y: [0, -12, 0, 0], scaleX: [1, 0.97, 1.03, 1], scaleY: [1, 1.03, 0.97, 1] },
    times: [0, 0.4, 0.8, 1],
    duration: 0.45,
  },
  jump: {
    sound: 'pop',
    mark: ['！'],
    frames: { y: [0, 4, -36, 0, 0], scaleX: [1, 1.12, 0.92, 1.08, 1], scaleY: [1, 0.86, 1.1, 0.92, 1] },
    times: [0, 0.15, 0.45, 0.75, 1],
    duration: 0.7,
  },
  flip: {
    sound: 'big',
    mark: ['！！', 'big'],
    frames: { y: [0, 6, -50, 18, 18, -10, 0], rotate: [0, 0, -30, -95, -95, 10, 0] },
    times: [0, 0.1, 0.3, 0.5, 0.72, 0.88, 1],
    duration: 1.6,
    ease: 'easeInOut',
  },
  party: {
    sound: 'party',
    mark: ['！！！', 'big'],
    confetti: 22,
    frames: { y: [0, -30, 0, -30, 0, -40, 0], rotate: [0, -6, 0, 6, 0, 0, 0], scale: [1, 1, 1, 1, 1, 1.06, 1] },
    times: [0, 0.18, 0.33, 0.5, 0.66, 0.84, 1],
    duration: 1.6,
  },
  droop: {
    sound: 'sad',
    frames: { y: [0, 10, 10, 0], scaleX: [1, 1.06, 1.06, 1], scaleY: [1, 0.88, 0.88, 1] },
    times: [0, 0.35, 0.8, 1],
    duration: 1.5,
    ease: 'easeInOut',
  },
  shake: {
    sound: 'wobble',
    frames: { x: [0, -8, 8, -5, 0] },
    times: [0, 0.2, 0.45, 0.7, 1],
    duration: 0.5,
  },
  munch: {
    sound: 'munch',
    frames: { scaleX: [1, 1.06, 1, 1.06, 1, 1], scaleY: [1, 0.92, 1, 0.92, 1, 1] },
    times: [0, 0.2, 0.4, 0.6, 0.8, 1],
    duration: 0.8,
  },
  spin: {
    sound: 'levelup',
    frames: { y: [0, -28, 0], rotate: [0, 180, 360], scale: [1, 1.08, 1] },
    times: [0, 0.5, 1],
    duration: 0.9,
    ease: 'easeInOut',
  },
  pop: {
    sound: 'hatch',
    frames: { scale: [0.2, 1.18, 0.94, 1], opacity: [0, 1, 1, 1] },
    times: [0, 0.55, 0.8, 1],
    duration: 0.8,
  },
  wobble: {
    sound: 'wobble',
    frames: { rotate: [0, -10, 10, -8, 6, 0] },
    times: [0, 0.15, 0.35, 0.55, 0.75, 1],
    duration: 0.9,
    ease: 'easeInOut',
  },
  vanish: {
    sound: 'vanish',
    frames: { y: [0, -10, -40], scale: [1, 0.9, 0.6], opacity: [1, 0.6, 0] },
    times: [0, 0.5, 1],
    duration: 1.6,
    ease: 'easeIn',
    keep: true,
  },
  // ---- 性格ごとの動き（serifs.ts の PERSONAS で使う） ----
  sway: {
    // おっとり: ゆら〜り
    sound: 'boop',
    mark: ['〜', 'small'],
    frames: { rotate: [0, -7, 6, -4, 0], y: [0, -6, -6, -3, 0] },
    times: [0, 0.3, 0.6, 0.85, 1],
    duration: 1.8,
    ease: 'easeInOut',
  },
  pui: {
    // ツンデレ: ぷいっと そっぽを向く
    sound: 'hmm',
    mark: ['ぷいっ', 'small'],
    frames: { scaleX: [1, -1, -1, 1], x: [0, 10, 10, 0], rotate: [0, 6, 6, 0] },
    times: [0, 0.2, 0.8, 1],
    duration: 1.2,
  },
  jolt: {
    // こわがり: びくっ！ ぷるぷる
    sound: 'big',
    mark: ['！？', 'big'],
    frames: { y: [0, -26, 0, 0, 0, 0], x: [0, 0, -4, 4, -3, 0], scaleY: [1, 1.08, 0.94, 1, 1, 1] },
    times: [0, 0.25, 0.45, 0.6, 0.8, 1],
    duration: 0.9,
  },
  evolve: {
    // 進化: ぐっとためて、くるっと回って大きく（いちばん豪華）
    sound: 'evolve',
    mark: ['！！！', 'big'],
    confetti: 26,
    frames: {
      y: [0, 8, -46, -46, 0, -14, 0],
      rotate: [0, 0, 0, 360, 360, 360, 360],
      scale: [1, 0.9, 1.15, 1.2, 1, 1.06, 1],
    },
    times: [0, 0.12, 0.35, 0.6, 0.78, 0.9, 1],
    duration: 1.9,
    ease: 'easeInOut',
  },
  hatch: {
    // 卵がかえる: ぽんっ
    sound: 'hatch',
    frames: { scale: [0.2, 1.18, 0.94, 1], opacity: [0, 1, 1, 1] },
    times: [0, 0.55, 0.8, 1],
    duration: 0.8,
  },
  sulk: {
    // 好感度が低いとき: ちらっと見るだけ（反応がうすい）
    sound: 'hmm',
    mark: ['…', 'small'],
    frames: { rotate: [0, 8, 8, 0], y: [0, 3, 3, 0] },
    times: [0, 0.3, 0.75, 1],
    duration: 1.1,
    ease: 'easeInOut',
  },
  rollIn: {
    sound: 'boop',
    frames: { x: [-160, 10, 0], rotate: [-360, 10, 0], opacity: [0, 1, 1], y: [0, 0, 0], scale: [1, 1, 1] },
    times: [0, 0.8, 1],
    duration: 1.1,
  },
} satisfies Record<string, Reaction>;

export type ReactionName = keyof typeof REACTIONS;
type MarkType = 'small' | 'big' | 'lv' | 'down' | 'heart';

interface Mark {
  id: number;
  text: string;
  type?: MarkType;
}

// ---------- 外から呼ぶもの ----------

let api: {
  react: (name: ReactionName, opts?: ReactOpts) => Promise<void>;
  mark: (text: string, type?: MarkType) => void;
  confetti: (count?: number) => void;
} | null = null;

/** sound: 動きの音のかわりに鳴らす音（null = 鳴らさない） */
interface ReactOpts {
  sound?: SoundName | null;
}

export const charaCtl = {
  react: (name: ReactionName, opts?: ReactOpts) => api?.react(name, opts) ?? Promise.resolve(),
  mark: (text: string, type?: MarkType) => api?.mark(text, type),
  confetti: (count?: number) => api?.confetti(count),
};

// ---------- 表示 ----------

const MARK_STYLE: Record<MarkType | 'normal', string> = {
  normal: 'text-5xl text-orange',
  small: 'text-4xl text-sub',
  big: 'text-6xl text-orange',
  lv: 'text-3xl text-main-dark bg-white/90 rounded-full px-3',
  down: 'text-2xl text-sub bg-white/90 rounded-full px-3',
  heart: 'text-4xl text-[#ff6f8a]',
};

const CONFETTI_COLORS = ['#5BBF95', '#FF9F5A', '#9C8CF0', '#FFD66E', '#7CC6F2'];

export function CharaStage({
  chara,
  face,
  onTap,
  className = 'mx-auto size-52',
}: {
  chara: Chara;
  face: Face;
  onTap?: () => void;
  /** 大きさと置き場所（ふだんは size-52） */
  className?: string;
}) {
  const moverRef = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [confetti, setConfetti] = useState<{ id: number; left: number; x: number; color: string; dur: number }[]>([]);
  const idRef = useRef(1);

  useEffect(() => {
    fx.setTarget(moverRef.current);

    const mark = (text: string, type?: MarkType) => {
      const id = idRef.current++;
      setMarks((m) => [...m, { id, text, type }]);
    };

    const confettiFn = (count = 22) => {
      if (prefersReducedMotion()) return;
      const pieces = Array.from({ length: count }, (_, i) => ({
        id: idRef.current++,
        left: 10 + Math.random() * 80,
        x: (Math.random() - 0.5) * 120,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        dur: 1.4 + Math.random() * 0.7,
      }));
      setConfetti((c) => [...c, ...pieces]);
    };

    api = {
      mark,
      confetti: confettiFn,
      async react(name, opts) {
        const r: Reaction = REACTIONS[name];
        const sound = opts && 'sound' in opts ? opts.sound : r.sound;
        if (sound) playSound(sound);
        if (r.mark) mark(r.mark[0], r.mark[1]);
        if (r.confetti) confettiFn(r.confetti);
        const el = moverRef.current;
        if (!el) return;
        if (prefersReducedMotion()) {
          // 動きは省いて、終わりの形だけにする
          if (r.keep) el.style.opacity = '0';
          else el.style.opacity = '1';
          return wait(Math.min(r.duration * 1000, 300));
        }
        el.style.opacity = '';
        // ver3（ラグ対策）: 画面が止まっていても、動きの長さ＋少しで かならず先に進む
        const anim = animate(el, r.frames, { duration: r.duration, times: r.times, ease: r.ease ?? 'easeOut' });
        await Promise.race([anim, wait(r.duration * 1000 + 600)]);
        try {
          anim.complete(); // 終わっていなければ、終わりの形にする
        } catch {
          // 何もしない
        }
        if (!r.keep) {
          // 次の動きのために、もとの形にもどす
          el.style.transform = '';
          el.style.opacity = '';
        }
      },
    };
    return () => {
      api = null;
      fx.setTarget(null);
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      {/* 紙吹雪（ふわっと落ちるだけ。点滅しない） */}
      <div className="pointer-events-none absolute inset-x-[-40px] top-[-20px] h-0" aria-hidden="true">
        {confetti.map((c) => (
          <motion.span
            key={c.id}
            className="absolute h-3 w-2 rounded-[2px]"
            style={{ left: `${c.left}%`, background: c.color }}
            initial={{ y: -20, x: 0, rotate: 0, opacity: 0 }}
            animate={{ y: [-20, 0, 190], x: [0, c.x * 0.3, c.x], rotate: [0, 90, 400 + c.x * 2], opacity: [0, 1, 0] }}
            transition={{ duration: c.dur, times: [0, 0.15, 1], ease: [0.2, 0.6, 0.4, 1] }}
            onAnimationComplete={() => setConfetti((list) => list.filter((x) => x.id !== c.id))}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onTap}
        aria-label="キャラに話しかける"
        className="block size-full rounded-full focus-visible:outline-offset-8"
      >
        <div ref={moverRef} className="size-full origin-bottom">
          <div className="size-full origin-bottom animate-[idle-bob_3.2s_ease-in-out_infinite]">
            <CharaArt chara={chara} face={face} className="size-full" />
          </div>
        </div>
      </button>

      {/* 頭の上の「！」「？」「Lv.5」 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center" aria-hidden="true">
        {marks.map((m) => (
          <motion.div
            key={m.id}
            className={`absolute top-0 font-black tabular drop-shadow-sm ${MARK_STYLE[m.type ?? 'normal']}`}
            initial={{ y: 12, scale: 0.3, opacity: 0 }}
            animate={{ y: [12, -8, 0, -4, -16], scale: [0.3, 1.15, 1, 1, 1], opacity: [0, 1, 1, 1, 0] }}
            transition={{ duration: prefersReducedMotion() ? 1 : 1.5, times: [0, 0.2, 0.35, 0.8, 1], ease: 'easeOut' }}
            onAnimationComplete={() => setMarks((list) => list.filter((x) => x.id !== m.id))}
          >
            {m.text}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
