// =============================================================
// ItemRow.tsx  やること1行（ホーム・タスク・ルーティンで使う）
// 右にスワイプで達成、左にスワイプでできなかった（ボタンでもできる）
// もう一度同じボタンを押すと取り消し
// =============================================================

import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import { CONFIG, type Size } from '../game/config';
import type { Status } from '../game/types';
import { TagDot } from './ui';

const SWIPE = 80; // これ以上動かしたら決定（px）

export function ItemRow({
  name,
  tag,
  size,
  status,
  meta,
  onStatus,
  swipe = true,
  trailing,
}: {
  name: string;
  tag: string;
  size: Size;
  status: Status;
  meta?: ReactNode;
  /** status を変える。rect は押した場所（+BP の文字を出す） */
  onStatus?: (status: Status, rect: DOMRect) => void;
  swipe?: boolean;
  trailing?: ReactNode;
}) {
  const x = useMotionValue(0);
  const rowRef = useRef<HTMLDivElement>(null);
  const doneOpacity = useTransform(x, [0, SWIPE], [0, 1]);
  const failOpacity = useTransform(x, [-SWIPE, 0], [1, 0]);

  const press = (next: Status, el: HTMLElement) => {
    onStatus?.(status === next ? 'todo' : next, el.getBoundingClientRect());
  };

  const canSwipe = swipe && !!onStatus;

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {canSwipe && (
        <>
          <motion.div
            style={{ opacity: doneOpacity }}
            className="absolute inset-0 flex items-center rounded-2xl bg-main-light pl-5 font-black text-main-dark"
          >
            ✓ できた！
          </motion.div>
          <motion.div
            style={{ opacity: failOpacity }}
            className="absolute inset-0 flex items-center justify-end rounded-2xl bg-line pr-5 font-black text-sub"
          >
            できなかった ✕
          </motion.div>
        </>
      )}
      <motion.div
        ref={rowRef}
        drag={canSwipe ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.6}
        dragDirectionLock
        style={{ x }}
        onDragEnd={(_, info) => {
          const el = rowRef.current;
          if (!el) return;
          if (info.offset.x > SWIPE && status !== 'done') onStatus?.('done', el.getBoundingClientRect());
          else if (info.offset.x < -SWIPE && status !== 'failed') onStatus?.('failed', el.getBoundingClientRect());
          animate(x, 0, { type: 'spring', stiffness: 500, damping: 35 });
        }}
        className={`relative flex touch-pan-y items-center gap-3 rounded-2xl px-3 py-3 transition-colors ${
          status === 'done' ? 'bg-main-light' : status === 'failed' ? 'bg-bg' : 'bg-card ring-2 ring-line ring-inset'
        }`}
      >
        <TagDot tag={tag} />
        <div className="min-w-0 flex-1">
          <div
            className={`truncate font-bold ${status === 'done' ? 'text-main-dark' : ''} ${
              status === 'failed' ? 'text-sub line-through' : ''
            }`}
          >
            {name}
          </div>
          {meta && <div className="truncate text-xs text-sub">{meta}</div>}
        </div>
        <span className="tabular shrink-0 text-xs font-bold text-orange">+{CONFIG.BP_BY_SIZE[size]}</span>
        {onStatus && (
          <>
            <button
              type="button"
              aria-label={status === 'done' ? '達成を取り消す' : '達成'}
              aria-pressed={status === 'done'}
              onClick={(e) => press('done', e.currentTarget)}
              className={`grid size-9 shrink-0 place-items-center rounded-full text-lg font-black transition-colors ${
                status === 'done' ? 'bg-main text-white' : 'bg-main-light text-main-dark hover:bg-main hover:text-white'
              }`}
            >
              ✓
            </button>
            <button
              type="button"
              aria-label={status === 'failed' ? 'できなかったを取り消す' : 'できなかった'}
              aria-pressed={status === 'failed'}
              onClick={(e) => press('failed', e.currentTarget)}
              className={`grid size-9 shrink-0 place-items-center rounded-full text-base font-black transition-colors ${
                status === 'failed' ? 'bg-sub text-white' : 'bg-bg text-sub hover:bg-line'
              }`}
            >
              ✕
            </button>
          </>
        )}
        {trailing}
      </motion.div>
    </div>
  );
}
