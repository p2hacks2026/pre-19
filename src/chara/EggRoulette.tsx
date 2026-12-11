// =============================================================
// EggRoulette.tsx  卵のルーレット（12/11 決定: 何が生まれるかはランダム。ルーレットの演出で卵が選ばれる）
//
// 5色の卵が横にならんで流れていき、だんだんゆっくりになって、真ん中で止まった卵がとどく。
// 卵の模様の色が、生まれる種類のヒント（赤=モチドラ、黄=クッキー …）。
// 点滅はしない。横に流れて止まるだけ（発表の禁止表現に合わせる）。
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
  const kinds = CONFIG.CHARA_KINDS;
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
      playSound('pop');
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
    <div className={`relative h-[120px] overflow-hidden ${className}`} style={{ width: ITEM * 3 }} role="img" aria-label={`${kinds[target].egg}がとどいた`}>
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

  return (
    <AnimatePresence>
      {req && kind && (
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
            <p className="text-lg font-black">新しい卵を えらんでいるよ…</p>
            <p className="mt-1 text-xs text-sub">卵の模様の色が、生まれる子のヒント</p>
            <EggReel
              kind={kind.id}
              className="mx-auto mt-4"
              onLanded={async () => {
                await wait(900);
                const r = current;
                set(null);
                r?.resolve();
              }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
