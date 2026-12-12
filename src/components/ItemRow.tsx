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
import { fx } from '../chara/fx';
import { Icon } from './icons';
import { Stars, TagChip } from './ui';

// ver2: ちょっとさわっただけで決まってしまうので、しっかり動かしたときだけ決まるようにした
// ver3: 右スワイプの反応が悪かったので、行が指にぴったりついてくるようにして、決まる距離を少し短くした
const SWIPE = 90; // これ以上動かしたら決定（px）。色が濃くなりきって、文字が大きくなったら決まる
const FLICK_MIN = 50; // はらって決めるときも、最低これだけは動かす（px）
const FLICK = 600; // これより速くはらったら決定（px/秒）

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
  rightOnly = false,
  priority = 0,
  hasMemo = false,
  onOpen,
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
  /** 右（完了）にしか動かせない（ログイン） */
  rightOnly?: boolean;
  /** 優先度（★の数 1〜3。ver6） */
  priority?: number;
  /** メモがある（小さいアイコンを出す。ver6） */
  hasMemo?: boolean;
  /** 行を押したとき。長い名前やメモを全部見るため（ver6） */
  onOpen?: () => void;
}) {
  const x = useMotionValue(0);
  const rowRef = useRef<HTMLDivElement>(null);
  // 動かした分だけ色が濃くなり、決まるところ（SWIPE）を越えると文字がポンと大きくなる
  const doneOpacity = useTransform(x, [0, SWIPE], [0.15, 1]);
  const failOpacity = useTransform(x, [-SWIPE, 0], [1, 0.15]);
  const doneScale = useTransform(x, [SWIPE - 12, SWIPE], [0.85, 1.12]);
  const failScale = useTransform(x, [-SWIPE, -SWIPE + 12], [1.12, 0.85]);
  const sliding = useRef(false);
  const dragged = useRef(false); // スワイプのあとの「押した」で 開かないように

  const done = status === 'done';
  const failed = status === 'failed';
  // 動かせる向き: まだ → 左右どちらも、できなかった → 右（完了）だけ、完了 → 動かせない
  const canRight = !!onStatus && !locked && !done;
  const canLeft = !!onStatus && !locked && !rightOnly && status === 'todo' && !late;
  // リアクション中（busy）も動かせるが、決まらずに もどる（「まってね」と出す。ver3: 反応しないと バグに見えるため）
  const canSwipe = canRight || canLeft;

  const fire = (next: Status) => {
    const el = rowRef.current;
    if (el && onStatus) onStatus(next, el.getBoundingClientRect());
  };

  // 決まったら、行が最後まですべっていってから 完了（できなかった）になり、もどってくる
  const slideAndFire = async (next: Status, dir: 1 | -1) => {
    sliding.current = true;
    const w = rowRef.current?.offsetWidth ?? 360;
    await animate(x, dir * w, { duration: 0.22, ease: [0.3, 0, 0.6, 1] });
    fire(next);
    await animate(x, 0, { type: 'spring', stiffness: 260, damping: 26 });
    sliding.current = false;
  };

  return (
    <div className={`relative ${late && !done ? 'grayscale' : ''}`}>
      {canSwipe && (
        <>
          <motion.div
            style={{ opacity: doneOpacity }}
            className="absolute inset-0 flex items-center rounded-[32px] bg-ok-strong pl-[18px] text-sm font-bold text-white"
            aria-hidden="true"
          >
            <motion.span style={{ scale: doneScale }} className="flex origin-left items-center gap-1.5">
              <Icon name="check" className="size-5" strokeWidth={2.2} />
              完了
            </motion.span>
          </motion.div>
          {canLeft && (
            <motion.div
              style={{ opacity: failOpacity }}
              className="absolute inset-0 flex items-center justify-end rounded-[32px] bg-ng pr-[18px] text-sm font-bold text-white"
              aria-hidden="true"
            >
              <motion.span style={{ scale: failScale }} className="flex origin-right items-center gap-1.5">
                できなかった
                <Icon name="x" className="size-[18px]" strokeWidth={2} />
              </motion.span>
            </motion.div>
          )}
        </>
      )}
      <motion.div
        ref={rowRef}
        drag={canSwipe ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: canLeft ? 1 : 0.08, right: canRight ? 1 : 0.08 }}
        dragMomentum={false}
        dragDirectionLock
        style={{ x }}
        onPointerDown={() => {
          dragged.current = false;
        }}
        onDragStart={() => {
          dragged.current = true;
        }}
        onDragEnd={() => {
          if (sliding.current) return;
          // 指の動きではなく、行が実際に動いた量で決める（ちょっとさわっただけでは決まらない）
          const dx = x.get();
          const v = x.getVelocity();
          if (busy) {
            if (Math.abs(dx) > 30 && rowRef.current) fx.floatText('リアクション中… ちょっと待ってね', rowRef.current.getBoundingClientRect());
            animate(x, 0, { type: 'spring', stiffness: 500, damping: 35 });
            return;
          }
          if (canRight && (dx > SWIPE || (dx > FLICK_MIN && v > FLICK))) void slideAndFire('done', 1);
          else if (canLeft && (dx < -SWIPE || (dx < -FLICK_MIN && v < -FLICK))) void slideAndFire('failed', -1);
          else animate(x, 0, { type: 'spring', stiffness: 500, damping: 35 });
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
        {onOpen && (
          <button type="button" className="sr-only" onClick={onOpen}>
            「{name}」を詳しく見る
          </button>
        )}
        <div
          className={`min-w-0 flex-1 ${onOpen ? 'cursor-pointer' : ''}`}
          onClick={() => {
            if (onOpen && !dragged.current && !sliding.current) onOpen();
          }}
        >
          <div className={`truncate text-[length:calc(15px*var(--fs))] font-bold ${done || failed ? 'text-mute line-through' : 'text-ink'}`}>{name}</div>
          <div className="mt-1 flex items-center gap-2 overflow-hidden">
            <TagChip tag={tag} />
            <Stars n={priority} />
            {meta && (
              <span className="flex min-w-0 items-center gap-[3px] text-[length:calc(11px*var(--fs))] text-mute">
                <Icon name="clock" className="size-3" />
                <span className="truncate">{meta}</span>
              </span>
            )}
            {hasMemo && (
              <span className="shrink-0 text-mute" role="img" aria-label="メモあり">
                <Icon name="note" className="size-3.5" />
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
