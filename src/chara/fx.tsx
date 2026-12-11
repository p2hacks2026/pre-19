// =============================================================
// fx.tsx  画面全体に出す小さな演出
//   fx.floatText('+30 BP', ボタンの位置) … 押した場所から文字が浮かぶ
//   await fx.orbs(ボタンの位置)          … BPの玉がキャラに飛んでいく（エサ）
// <FxLayer /> を App に1つ置いておく
// =============================================================

import { motion } from 'motion/react';
import { useSyncExternalStore } from 'react';
import { prefersReducedMotion } from './motionPref';

type Particle =
  | { id: number; kind: 'text'; text: string; x: number; y: number; big?: boolean }
  | { id: number; kind: 'orb'; x: number; y: number; dx: number; dy: number; bend: number; delay: number };

let particles: Particle[] = [];
let nextId = 1;
let target: HTMLElement | null = null; // エサの玉が飛んでいく先（キャラ）
const listeners = new Set<() => void>();
const doneCallbacks = new Map<number, () => void>();

function set(next: Particle[]) {
  particles = next;
  for (const l of listeners) l();
}

function remove(id: number) {
  set(particles.filter((p) => p.id !== id));
  doneCallbacks.get(id)?.();
  doneCallbacks.delete(id);
}

export const fx = {
  setTarget(el: HTMLElement | null) {
    target = el;
  },

  floatText(text: string, rect: DOMRect, big = false) {
    set([...particles, { id: nextId++, kind: 'text', text, x: rect.left + rect.width / 2, y: rect.top, big }]);
  },

  /** BPの玉をキャラに向かって飛ばす。全部とどいたら終わる。onArrive(i) は i 番目の玉がとどいたとき（音を鳴らす） */
  orbs(from: DOMRect | null, count = 5, onArrive?: (i: number) => void): Promise<void> {
    if (!target || prefersReducedMotion()) return new Promise((r) => setTimeout(r, 300));
    const t = target.getBoundingClientRect();
    const tx = t.left + t.width / 2;
    const ty = t.top + t.height * 0.55;
    const fx0 = from ? from.left + from.width / 2 : tx;
    const fy0 = from ? from.top + from.height / 2 : ty + 200;
    const added: Particle[] = [];
    const promises: Promise<void>[] = [];
    for (let i = 0; i < count; i++) {
      const id = nextId++;
      added.push({
        id,
        kind: 'orb',
        x: fx0,
        y: fy0,
        dx: tx - fx0,
        dy: ty - fy0,
        bend: (i % 2 ? 1 : -1) * (40 + Math.random() * 40),
        delay: i * 0.11,
      });
      promises.push(new Promise<void>((r) => doneCallbacks.set(id, r)).then(() => onArrive?.(i)));
    }
    set([...particles, ...added]);
    return Promise.all(promises).then(() => undefined);
  },
};

export function FxLayer() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => particles,
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-50" aria-hidden="true">
      {list.map((p) =>
        p.kind === 'text' ? (
          <motion.span
            key={p.id}
            className={`absolute -translate-x-1/2 rounded-full font-black whitespace-nowrap shadow-[var(--shadow-soft)] ${
              p.big ? 'bg-[#ffd66e] px-3.5 py-1 text-base text-[#5a3b00]' : 'bg-white/90 px-2 py-0.5 text-sm text-main-dark'
            }`}
            style={{ left: p.x, top: p.y }}
            initial={{ y: 0, opacity: 0, scale: p.big ? 0.7 : 1 }}
            animate={
              p.big
                ? { y: [0, -14, -30, -50], opacity: [0, 1, 1, 0], scale: [0.7, 1.1, 1, 1] }
                : { y: [0, -14, -46], opacity: [0, 1, 0] }
            }
            transition={{ duration: p.big ? 2 : 1.1, times: p.big ? [0, 0.15, 0.75, 1] : [0, 0.2, 1], ease: 'easeOut' }}
            onAnimationComplete={() => remove(p.id)}
          >
            {p.text}
          </motion.span>
        ) : (
          <motion.span
            key={p.id}
            className="absolute size-4 rounded-full bg-sun shadow-[0_0_0_4px_rgb(255_214_110/0.35)]"
            style={{ left: p.x - 8, top: p.y - 8 }}
            initial={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
            animate={{
              x: [0, p.dx * 0.4 + p.bend, p.dx],
              y: [0, p.dy * 0.5, p.dy],
              scale: [0.4, 1, 0.5],
              opacity: [0, 1, 0.9],
            }}
            transition={{ duration: 0.65, delay: p.delay, times: [0, 0.45, 1], ease: [0.3, 0.1, 0.3, 1] }}
            onAnimationComplete={() => remove(p.id)}
          />
        ),
      )}
    </div>
  );
}
