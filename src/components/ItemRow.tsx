// =============================================================
// ItemRow.tsx  やること1行（ホームのシート・タスクで使う）
// 見た目は Figma「画面案 v3実験」のタスク行
//   右にスワイプ → 完了（緑）／ 左にスワイプ → できなかった（赤）
//   12/11 決定:
//     完了はスワイプだけ（左の丸は押しても変わらない。キーボードでは見えないボタンで完了できる）
//     一度完了にしたら、スワイプでは戻せない（「…」のメニューから戻す）
//     「できなかった」にしたものは、右にスワイプすればいつでも完了にできる
//     期限切れのものは白黒で出す（late）
//     キャラがリアクションしている間は動かせない（busy）
// =============================================================

import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import type { Status } from '../game/types';
import { Icon } from './icons';
import { TagChip } from './ui';

const SWIPE = 56; // これ以上動かしたら決定（px）
const FLICK = 450; // これより速くはらっても決定（px/秒）

export function ItemRow({
  name,
  tag,
  status,
  meta,
  onStatus,
  trailing,
  late = false,
  busy = false,
  locked = false,
}: {
  name: string;
  tag: string;
  status: Status;
  /** 時計のアイコンの横に出す文字（「今日まで」など） */
  meta?: ReactNode;
  /** status を変える。rect は押した場所（+BP の文字を出す） */
  onStatus?: (status: Status, rect: DOMRect) => void;
  trailing?: ReactNode;
  /** 期限切れ（白黒で出す。完了にはできる） */
  late?: boolean;
  /** キャラのリアクション中（終わるまで動かせない） */
  busy?: boolean;
  /** いつも変えられない（ログインなど） */
  locked?: boolean;
}) {
  const x = useMotionValue(0);
  const rowRef = useRef<HTMLDivElement>(null);
  const doneOpacity = useTransform(x, [0, 24], [0, 1]);
  const failOpacity = useTransform(x, [-24, 0], [1, 0]);

  const done = status === 'done';
  const failed = status === 'failed';
  // 動かせる向き: まだ → 左右どちらも、できなかった → 右（完了）だけ、完了 → 動かせない
  const canRight = !!onStatus && !locked && !done;
  const canLeft = !!onStatus && !locked && status === 'todo' && !late;
  const canSwipe = (canRight || canLeft) && !busy;

  const fire = (next: Status) => {
    const el = rowRef.current;
    if (el && onStatus) onStatus(next, el.getBoundingClientRect());
  };

  return (
    <div className={`relative ${late && !done ? 'grayscale' : ''}`}>
      {canSwipe && (
        <>
          <motion.div
            style={{ opacity: doneOpacity }}
            className="absolute inset-0 flex items-center gap-1.5 rounded-[32px] bg-ok-strong pl-[18px] text-sm font-bold text-white"
            aria-hidden="true"
          >
            <Icon name="check" className="size-5" strokeWidth={2.2} />
            完了
          </motion.div>
          {canLeft && (
            <motion.div
              style={{ opacity: failOpacity }}
              className="absolute inset-0 flex items-center justify-end gap-1.5 rounded-[32px] bg-ng pr-[18px] text-sm font-bold text-white"
              aria-hidden="true"
            >
              できなかった
              <Icon name="x" className="size-[18px]" strokeWidth={2} />
            </motion.div>
          )}
        </>
      )}
      <motion.div
        ref={rowRef}
        drag={canSwipe ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: canLeft ? 0.9 : 0.08, right: canRight ? 0.9 : 0.08 }}
        dragMomentum={false}
        dragDirectionLock
        style={{ x }}
        onDragEnd={(_, info) => {
          const dx = info.offset.x;
          const v = info.velocity.x;
          if (canRight && (dx > SWIPE || (dx > 20 && v > FLICK))) fire('done');
          else if (canLeft && (dx < -SWIPE || (dx < -20 && v < -FLICK))) fire('failed');
          animate(x, 0, { type: 'spring', stiffness: 500, damping: 35 });
        }}
        className={`relative flex min-h-[63px] touch-pan-y items-center gap-3 rounded-[32px] border border-line px-4 py-3 shadow-[0_2px_4px_rgb(31_41_69/0.1)] ${
          canSwipe ? 'cursor-grab active:cursor-grabbing' : ''
        } ${failed || late ? 'bg-bg' : 'bg-card'} ${done ? 'opacity-75' : ''}`}
      >
        <CheckCircle status={status} />
        {/* キーボード・読み上げ用（スワイプできない人のため。見た目には出さない） */}
        {canRight && !busy && (
          <button type="button" className="sr-only" onClick={() => fire('done')}>
            「{name}」を完了にする
          </button>
        )}
        {canLeft && !busy && (
          <button type="button" className="sr-only" onClick={() => fire('failed')}>
            「{name}」をできなかったにする
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className={`truncate text-[length:calc(15px*var(--fs))] font-bold ${done || failed ? 'text-mute line-through' : 'text-ink'}`}>{name}</div>
          <div className="mt-1 flex items-center gap-2 overflow-hidden">
            <TagChip tag={tag} />
            {meta && (
              <span className="flex min-w-0 items-center gap-[3px] text-[length:calc(11px*var(--fs))] text-mute">
                <Icon name="clock" className="size-3" />
                <span className="truncate">{meta}</span>
              </span>
            )}
          </div>
        </div>
        {done && !locked && <Icon name="lock" className="size-4 shrink-0 text-mute" />}
        {trailing}
      </motion.div>
    </div>
  );
}

export function CheckCircle({ status }: { status: Status }) {
  if (status === 'done') {
    return (
      <motion.span
        initial={{ scale: 0.6 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 600, damping: 18 }}
        className="grid size-[26px] shrink-0 place-items-center rounded-full bg-ok text-white"
      >
        <Icon name="check" className="size-4" strokeWidth={2.2} />
      </motion.span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-coral-light text-ng">
        <Icon name="x" className="size-3.5" strokeWidth={2.4} />
      </span>
    );
  }
  return <span className="block size-[26px] shrink-0 rounded-full border-2 border-[#a0a6b4]" />;
}
