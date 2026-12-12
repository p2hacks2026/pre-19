// =============================================================
// AllDoneScreen.tsx  今日のやることを全部終わらせたときのお祝い画面（ver7）
// 「今日、全部できたの！？ すごい！！」＋ファンファーレ。ボタンか、まわりを押すと閉じる。
// いつ出すかは chara/celebrate.ts
// 発表のルール: 点滅・急な画面の切り替えは使わない（ゆっくり出て、紙吹雪が落ちるだけ）。
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { celebrate, useCelebrate, type AllDoneInfo } from '../chara/celebrate';
import { CharaArt } from '../chara/CharaArt';
import { prefersReducedMotion } from '../chara/motionPref';
import { postUrl, todayAchievement } from '../game/share';
import { useGame } from '../store';
import { BangBadge } from './icons';
import { MainButton } from './ui';

const COLORS = ['#5BBF95', '#FF9F5A', '#9C8CF0', '#FFD66E', '#7CC6F2'];

export function AllDoneScreen() {
  const info = useCelebrate();
  return <AnimatePresence>{info && <Screen info={info} />}</AnimatePresence>;
}

function Screen({ info }: { info: AllDoneInfo }) {
  const state = useGame();
  const { chara } = state;
  const done = todayAchievement(state);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && celebrate.close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-[#1f2945]/55 px-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={celebrate.close}
    >
      <Confetti />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="今日のやることが全部終わった"
        className="relative flex w-full max-w-[330px] flex-col items-center rounded-[32px] border border-[#f2c14e] bg-gradient-to-b from-[#fff3c4] to-[#ffe0ec] px-6 pt-6 pb-5 text-center text-[#1f2945] shadow-[var(--shadow-lift)]"
        initial={{ scale: 0.8, y: 24 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-[length:calc(18px*var(--fs))] font-black">今日、全部できたの！？</p>
        <p className="mt-1 text-[length:calc(38px*var(--fs))] leading-tight font-black text-[#c2570c]">すごい！！</p>
        <motion.div
          className="my-2 w-[170px] origin-bottom"
          animate={prefersReducedMotion() ? {} : { y: [0, -18, 0, -18, 0], rotate: [0, -5, 0, 5, 0] }}
          transition={{ delay: 0.3, duration: 1.4, ease: 'easeInOut' }}
        >
          <CharaArt chara={chara} face="surprised" />
        </motion.div>
        <p className="text-[length:calc(15px*var(--fs))] font-bold">今日のやること {info.count}つ、全部完了！</p>
        {info.bp > 0 ? (
          <p className="mt-2 flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-[length:calc(14px*var(--fs))] font-bold">
            <BangBadge size={20} />
            ボーナス +{info.bp} BP
          </p>
        ) : (
          <p className="mt-1 text-[length:calc(13px*var(--fs))] text-[#5b6475]">卵も嬉しそうに揺れているよ</p>
        )}
        <MainButton tone="blue" className="mt-4 w-full" onClick={celebrate.close}>
          やったー！
        </MainButton>
        {/* Xの投稿画面を、文章とリンクが入った状態で開く（投稿するかは本人が決める） */}
        {done && (
          <a
            href={postUrl(chara, done)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 w-full rounded-full bg-[#14171c] px-5 py-3 text-[length:calc(14px*var(--fs))] font-black text-white transition-transform active:scale-[0.97]"
          >
            Xに投稿して、みんなも驚かせる
          </a>
        )}
      </motion.div>
    </motion.div>
  );
}

/** 画面の上から ゆっくり落ちる紙吹雪（1回だけ） */
function Confetti() {
  const [pieces] = useState(() =>
    prefersReducedMotion()
      ? []
      : Array.from({ length: 36 }, (_, i) => ({
          left: Math.random() * 100,
          x: (Math.random() - 0.5) * 120,
          color: COLORS[i % COLORS.length],
          delay: Math.random() * 1.2,
          dur: 2.4 + Math.random() * 1.4,
        })),
  );
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute top-0 h-3.5 w-2.5 rounded-[2px]"
          style={{ left: `${p.left}%`, background: p.color }}
          initial={{ y: -30, x: 0, rotate: 0 }}
          animate={{ y: '105dvh', x: p.x, rotate: 360 + p.x * 2 }}
          transition={{ delay: p.delay, duration: p.dur, ease: 'linear' }}
        />
      ))}
    </div>
  );
}
