// =============================================================
// ItemRow.tsx  やること1行（ホームのシート・タスクで使う）
// 見た目は Figma「画面案 v3実験」のタスク行
//   左の丸を押す → 完了（もう一度押すと取り消し）
//   右にスワイプ → 完了（緑）／ 左にスワイプ → できなかった（赤）
// =============================================================

import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useRef, type ReactNode } from 'react';
import type { Status } from '../game/types';
import { Icon } from './icons';
import { TagChip } from './ui';

const SWIPE = 80; // これ以上動かしたら決定（px）

export function ItemRow({
  name,
  tag,
  status,
  meta,
  onStatus,
  swipe = true,
  trailing,
}: {
  name: string;
  tag: string;
  status: Status;
  /** 時計のアイコンの横に出す文字（「今日まで」など） */
  meta?: ReactNode;
  /** status を変える。rect は押した場所（+BP の文字を出す） */
  onStatus?: (status: Status, rect: DOMRect) => void;
  swipe?: boolean;
  trailing?: ReactNode;
}) {
  const x = useMotionValue(0);
  const rowRef = useRef<HTMLDivElement>(null);
  const doneOpacity = useTransform(x, [0, 24], [0, 1]);
  const failOpacity = useTransform(x, [-24, 0], [1, 0]);

  const canSwipe = swipe && !!onStatus;
  const done = status === 'done';
  const failed = status === 'failed';

  return (
    <div className="relative">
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
          <motion.div
            style={{ opacity: failOpacity }}
            className="absolute inset-0 flex items-center justify-end gap-1.5 rounded-[32px] bg-ng pr-[18px] text-sm font-bold text-white"
            aria-hidden="true"
          >
            できなかった
            <Icon name="x" className="size-[18px]" strokeWidth={2} />
          </motion.div>
        </>
      )}
      <motion.div
        ref={rowRef}
        drag={canSwipe ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.7}
        dragDirectionLock
        style={{ x }}
        onDragEnd={(_, info) => {
          const el = rowRef.current;
          if (!el) return;
          if (info.offset.x > SWIPE && !done) onStatus?.('done', el.getBoundingClientRect());
          else if (info.offset.x < -SWIPE && !failed) onStatus?.('failed', el.getBoundingClientRect());
          animate(x, 0, { type: 'spring', stiffness: 500, damping: 35 });
        }}
        className={`relative flex min-h-[63px] touch-pan-y items-center gap-3 rounded-[32px] border border-line px-4 py-3 shadow-[0_2px_4px_rgb(31_41_69/0.1)] ${
          failed ? 'bg-bg' : 'bg-card'
        }`}
      >
        {onStatus ? (
          <button
            type="button"
            aria-label={done ? `「${name}」の完了を取り消す` : failed ? `「${name}」のできなかったを取り消す` : `「${name}」を完了にする`}
            aria-pressed={done}
            onClick={(e) => onStatus(done || failed ? 'todo' : 'done', e.currentTarget.getBoundingClientRect())}
            className="-m-2 grid shrink-0 place-items-center p-2"
          >
            <CheckCircle status={status} />
          </button>
        ) : (
          <CheckCircle status={status} />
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
        className="grid size-[26px] place-items-center rounded-full bg-ok text-white"
      >
        <Icon name="check" className="size-4" strokeWidth={2.2} />
      </motion.span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="grid size-[26px] place-items-center rounded-full bg-coral-light text-ng">
        <Icon name="x" className="size-3.5" strokeWidth={2.4} />
      </span>
    );
  }
  return <span className="block size-[26px] rounded-full border-2 border-[#a0a6b4]" />;
}
