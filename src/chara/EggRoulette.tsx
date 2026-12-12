// =============================================================
// EggRoulette.tsx  卵のルーレット（12/11 決定: 何が生まれるかはランダム。ルーレットの演出で卵が選ばれる）
//
// 5色の卵が横にならんで流れていき、だんだんゆっくりになって、真ん中で止まった卵がとどく。
// 卵の模様の色が、生まれる種類のヒント（赤=モチドラ、黄=クッキー …）。
// 点滅はしない。横に流れて止まるだけ（発表の禁止表現に合わせる）。
// 12/12: とくべつな子（ホシマジョ）はルーレットに出ない。roulette.play('hoshimajo') のときは
//        かわりに「夜空の卵」の演出（StarEggScene）、ヒナタドリは「太陽の卵」の演出（SunEggScene）を出す。
//
// 使い方:
//   <EggReel kind="mochidora" onLanded={...} />   … 画面の中に置く（はじめて①）
//   await roulette.play('cookie')                  … ホームの上に重ねて出す（新しい卵のとき）
//   <RouletteOverlay /> をホームに置いておくと、roulette.play() で出てくる
// =============================================================

import { animate, AnimatePresence, motion, useMotionValue } from 'motion/react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { CONFIG } from '../game/config';
import { charaSrc } from './CharaArt';
import { prefersReducedMotion, wait } from './motionPref';
import { playSound } from './sfx';

const ITEM = 92; // 卵1つぶんの幅（px）
const LOOPS = 4; // 止まるまでに何周するか

export function EggReel({ kind, onLanded, className = '' }: { kind: string; onLanded?: () => void; className?: string }) {
  const kinds = CONFIG.CHARA_KINDS.filter((k) => !k.special);
  const target = Math.max(0, kinds.findIndex((k) => k.id === kind));
  // 何周かぶん並べて、最後に止まる卵が target になるようにする
  const strip = Array.from({ length: LOOPS * kinds.length + target + 2 }, (_, i) => kinds[i % kinds.length]);
  const stopAt = LOOPS * kinds.length + target;
  const x = useMotionValue(0);
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const reduce = prefersReducedMotion();
    const to = -stopAt * ITEM;
    x.set(reduce ? to : 0);
    const controls = reduce ? null : animate(x, to, { duration: 2.8, ease: [0.12, 0.65, 0.2, 1] });
    void (async () => {
      if (controls) await controls;
      if (cancelled) return;
      setLanded(true);
      playSound('eggGet');
      await wait(700);
      if (!cancelled) onLanded?.();
    })();
    return () => {
      cancelled = true;
      controls?.stop();
    };
    // kind が変わったときだけ回し直す
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  return (
    <div className={`relative h-[120px] overflow-hidden ${className}`} style={{ width: ITEM * 3 }} role="img" aria-label={`${kinds[target].egg}が届いた`}>
      {/* 真ん中のわく */}
      <div className="absolute inset-y-1 left-1/2 w-[96px] -translate-x-1/2 rounded-[28px] border-[3px] border-blue-strong/70 bg-white/50" />
      <motion.div className="absolute top-0 left-0 flex h-full" style={{ x, paddingLeft: ITEM }}>
        {strip.map((k, i) => (
          <motion.img
            key={i}
            src={charaSrc(k.id, 'egg', 'normal', 0)}
            alt=""
            draggable={false}
            className="h-full shrink-0 object-contain p-2"
            style={{ width: ITEM }}
            animate={landed && i === stopAt ? { scale: [1, 1.18, 1], y: [0, -10, 0] } : { scale: landed ? 0.85 : 1, opacity: landed ? 0.45 : 1 }}
            transition={{ duration: 0.5 }}
          />
        ))}
      </motion.div>
      {/* 左右をうすくして、真ん中に目がいくように */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-white/80 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white/80 to-transparent" />
    </div>
  );
}

// ---------- ホームの上に重ねて出す ----------

type Req = { kind: string; resolve: () => void } | null;
let current: Req = null;
const listeners = new Set<() => void>();
function set(r: Req) {
  current = r;
  for (const l of listeners) l();
}

export const roulette = {
  /** ルーレットを出して、卵がとどいたら終わる */
  play(kind: string): Promise<void> {
    return new Promise((resolve) => set({ kind, resolve }));
  },
};

export function RouletteOverlay() {
  const req = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
  const kind = CONFIG.CHARA_KINDS.find((k) => k.id === req?.kind);

  const done = async () => {
    const r = current;
    set(null);
    r?.resolve();
  };

  return (
    <AnimatePresence>
      {req && kind?.special === 'sun' && <SunEggScene key="sun" kindId={kind.id} onDone={done} />}
      {req && kind?.special === 'star' && <StarEggScene key="star" kindId={kind.id} onDone={done} />}
      {req && kind && !kind.special && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-[#1f2945]/30 px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            className="w-full max-w-[340px] rounded-[32px] bg-card px-5 pt-6 pb-5 text-center shadow-[var(--shadow-float)]"
            initial={{ y: 24, scale: 0.96 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 24, scale: 0.96 }}
          >
            <p className="text-lg font-black">新しい卵を選んでいるよ…</p>
            <p className="mt-1 text-xs text-sub">卵の模様の色が、生まれる子のヒント</p>
            <EggReel
              kind={kind.id}
              className="mx-auto mt-4"
              onLanded={async () => {
                await wait(900);
                await done();
              }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------- 夜空の卵（12/12: とくべつな子） ----------

/** 夜空の小さな星（決まった位置。点滅はしない。最初に ゆっくり あらわれるだけ） */
const SKY_STARS = [
  [12, 14, 3], [28, 8, 2], [44, 20, 2], [63, 10, 3], [82, 16, 2], [90, 34, 2], [8, 40, 2], [22, 58, 3],
  [76, 52, 2], [92, 66, 3], [14, 78, 2], [36, 86, 2], [58, 80, 3], [84, 88, 2], [50, 4, 2], [70, 30, 2],
];

/**
 * 5種類ぜんぶを 完全体まで育てたときだけ出る 演出。
 * 1. 画面が ゆっくり 夜の色になる（1.2秒かけて。急に暗くしない）
 * 2. 流れ星が1つ、右上から ななめに すーっと落ちてくる
 * 3. 着いたところで 夜空の卵が ふわっと あらわれる（光らせない・点滅しない）
 */
function StarEggScene({ kindId, onDone }: { kindId: string; onDone: () => void }) {
  const [phase, setPhase] = useState<'fall' | 'landed'>('fall');
  const reduce = prefersReducedMotion();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await wait(reduce ? 300 : 1300 + 1500);
      if (cancelled) return;
      setPhase('landed');
      playSound('eggGet');
      await wait(3200);
      if (!cancelled) onDone();
    })();
    return () => {
      cancelled = true;
    };
    // 1回だけ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-50 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #120e33 0%, #2a1c5c 60%, #4a2c7a 100%)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.2, ease: 'easeInOut' }}
      role="dialog"
      aria-label="夜空から卵が届いた"
    >
      {SKY_STARS.map(([x, y, r], i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-[#fff6c8]"
          style={{ left: `${x}%`, top: `${y}%`, width: r * 2, height: r * 2 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.85 }}
          transition={{ delay: 0.6 + i * 0.05, duration: 1 }}
        />
      ))}

      {/* 流れ星（右上 → まん中） */}
      {!reduce && (
        <motion.div
          className="absolute top-[38%] left-1/2"
          initial={{ x: 220, y: -320, opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: phase === 'landed' ? 0 : 1 }}
          transition={{ delay: 1.3, duration: 1.5, ease: [0.25, 0.6, 0.3, 1], opacity: { duration: 0.4 } }}
        >
          <div className="relative -translate-x-1/2 -translate-y-1/2">
            <span
              className="absolute top-1/2 left-1/2 h-[6px] w-[150px] origin-left -translate-y-1/2 rounded-full"
              style={{ rotate: '-55.5deg', background: 'linear-gradient(90deg, rgb(255 236 140 / 0.95), rgb(255 236 140 / 0))' }}
            />
            <svg viewBox="-10 -10 20 20" className="relative size-9" aria-hidden="true">
              <path d="M0 -9 L2.6 -2.8 L9 -2.8 L3.8 1.4 L5.6 8 L0 4.2 L-5.6 8 L-3.8 1.4 L-9 -2.8 L-2.6 -2.8 Z" fill="#ffe66d" />
            </svg>
          </div>
        </motion.div>
      )}

      {/* 夜空の卵 */}
      <div className="absolute inset-x-0 top-[38%] grid -translate-y-1/2 place-items-center">
        <motion.div
          className="relative grid size-[280px] place-items-center"
          initial={{ opacity: 0, scale: 0.4, y: 10 }}
          animate={phase === 'landed' ? { opacity: 1, scale: 1, y: [10, -12, 0] } : { opacity: 0, scale: 0.4, y: 10 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        >
          <span className="absolute inset-4 rounded-full bg-[radial-gradient(circle,rgb(255_230_140/0.35),transparent_70%)]" />
          <img src={charaSrc(kindId, 'egg', 'normal', 0)} alt="夜空の卵" draggable={false} className="relative size-full object-contain" />
        </motion.div>
      </div>

      <div className="absolute inset-x-0 top-[60%] px-8 text-center text-white">
        <AnimatePresence mode="wait">
          {phase === 'fall' ? (
            <motion.p key="a" className="text-lg font-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.8, duration: 0.8 }}>
              夜空から何かが落ちてくる…
            </motion.p>
          ) : (
            <motion.div key="b" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
              <p className="text-xl font-black">夜空の卵が届いた！</p>
              <p className="mt-2 text-sm text-white/80">5体みんなを育てたあなたにだけ届く、特別な卵</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ---------- 太陽の卵（12/12: ホシマジョと対になる とくべつな子） ----------

/**
 * ホシマジョを 完全体まで育てたときだけ出る 演出（夜空の卵の つづきで、夜が明ける）。
 * 1. 夜空から はじまって、3秒かけて ゆっくり 朝の色になる（急に明るくしない）
 * 2. 地平線から 太陽が ゆっくり のぼってくる
 * 3. のぼりきったところで、太陽の中に 卵が ふわっと あらわれる（点滅しない・光の線も回さない）
 */
function SunEggScene({ kindId, onDone }: { kindId: string; onDone: () => void }) {
  const [phase, setPhase] = useState<'rise' | 'landed'>('rise');
  const reduce = prefersReducedMotion();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await wait(reduce ? 300 : 1300 + 3000);
      if (cancelled) return;
      setPhase('landed');
      playSound('eggGet');
      await wait(3200);
      if (!cancelled) onDone();
    })();
    return () => {
      cancelled = true;
    };
    // 1回だけ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slow = { delay: reduce ? 0 : 1.2, duration: reduce ? 0 : 3, ease: 'easeInOut' as const };
  return (
    <motion.div
      className="fixed inset-0 z-50 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #120e33 0%, #2a1c5c 60%, #4a2c7a 100%)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.2, ease: 'easeInOut' }}
      role="dialog"
      aria-label="朝日と一緒に卵が届いた"
    >
      {SKY_STARS.map(([x, y, r], i) => (
        <span key={i} className="absolute rounded-full bg-[#fff6c8] opacity-85" style={{ left: `${x}%`, top: `${y}%`, width: r * 2, height: r * 2 }} />
      ))}
      {/* 朝の空（夜空の上に、ゆっくり重なる） */}
      <motion.div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, #7a6bb8 0%, #f0a58a 32%, #ffcf87 58%, #ffe9bd 100%)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={slow}
      />

      {/* のぼってくる太陽と、太陽の卵 */}
      <motion.div className="absolute inset-x-0 top-[38%] grid place-items-center" initial={{ y: reduce ? 0 : '75vh' }} animate={{ y: 0 }} transition={{ ...slow, ease: 'easeOut' }}>
        <div className="relative grid size-[280px] -translate-y-1/2 place-items-center">
          <svg viewBox="-140 -140 280 280" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <path key={i} d="M0 -112 C15 -124 13 -140 3 -156 C-13 -142 -15 -126 0 -112 Z" transform={`rotate(${i * 22.5})`} fill={i % 2 ? '#ffb02e' : '#ff8a3c'} />
            ))}
            <circle r="102" fill="#ffe680" />
            <circle r="102" fill="none" stroke="#ffc53d" strokeWidth="6" />
          </svg>
          <motion.img
            src={charaSrc(kindId, 'egg', 'normal', 0)}
            alt="太陽の卵"
            draggable={false}
            className="relative size-full object-contain"
            initial={{ opacity: 0, scale: 0.4, y: 10 }}
            animate={phase === 'landed' ? { opacity: 1, scale: 1, y: [10, -12, 0] } : { opacity: 0, scale: 0.4, y: 10 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        </div>
      </motion.div>

      <div className="absolute inset-x-0 top-[64%] px-8 text-center">
        <AnimatePresence mode="wait">
          {phase === 'rise' ? (
            <motion.p
              key="a"
              className="mx-auto w-fit rounded-full bg-[#1d1645]/75 px-5 py-2 text-lg font-black text-white"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.8, duration: 0.8 }}
            >
              夜が明けていく…
            </motion.p>
          ) : (
            <motion.div key="b" className="text-[#5a2a00]" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
              <p className="text-xl font-black">太陽の卵が届いた！</p>
              <p className="mt-2 text-sm font-bold">夜空の子を育てたあなたにだけ届く、特別な卵</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
