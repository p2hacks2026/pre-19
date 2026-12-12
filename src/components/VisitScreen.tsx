// =============================================================
// VisitScreen.tsx  Xの投稿のリンクを開いたときの画面
//   1. 「だれかの頑張りが届いたよ」＋ ゆれる「！」。押すと…
//   2. 投稿した人のキャラが飛び出す。アプリを使っている人は、自分の子も驚く
//   3. ボタンで アプリへ（はじめての人は、卵がとどく説明へ）
// 先に1回押してもらうのは、押したあとでないと ブラウザが音を鳴らせないため。
// 発表のルール: 点滅・急な画面の切り替えは使わない
// =============================================================

import { motion } from 'motion/react';
import { useState } from 'react';
import { charaSrc, CharaArt } from '../chara/CharaArt';
import { prefersReducedMotion } from '../chara/motionPref';
import { doneLine, persona, steady } from '../chara/serifs';
import { buzz, playSound } from '../chara/sfx';
import { charaName, eggDaysOf } from '../game/rules';
import { formName, type Visit } from '../game/share';
import { useGame } from '../store';
import { BangBadge } from './icons';
import { MainButton } from './ui';

export function VisitScreen({ visit, isUser, onClose }: { visit: Visit; isUser: boolean; onClose: () => void }) {
  const [opened, setOpened] = useState(false);
  const { chara } = useGame();
  const [myLine] = useState(() => (chara.hatched ? doneLine(chara) : '（卵がぐらぐら揺れている…！）'));
  const still = prefersReducedMotion();
  const name = formName(visit.kind, visit.stage.id);
  const line = visit.personality ? steady(persona({ personality: visit.personality }).allDone) : '（ぐらぐら…！ 中で驚いているみたい）';

  return (
    <div className="relative mx-auto grid min-h-dvh max-w-[430px] place-items-center overflow-hidden px-6 py-8 text-center text-[#1f2945]" style={{ background: 'linear-gradient(to bottom, #bcdcff, #fff0db)' }}>
      {!opened ? (
        <motion.button
          key="closed"
          type="button"
          className="flex flex-col items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
          onClick={() => {
            setOpened(true);
            playSound('allDone');
            buzz([40, 60, 40, 60, 120]);
          }}
        >
          <span className="text-[length:calc(20px*var(--fs))] font-black">だれかの頑張りが届いたよ</span>
          <motion.span
            className="my-8 block drop-shadow-lg"
            animate={still ? {} : { rotate: [0, -7, 7, -4, 0], y: [0, -8, 0] }}
            transition={{ duration: 1.3, repeat: Infinity, repeatDelay: 0.6, ease: 'easeInOut' }}
          >
            <BangBadge size={168} />
          </motion.span>
          <span className="rounded-full bg-blue-strong px-9 py-3.5 text-[length:calc(16px*var(--fs))] font-black text-white shadow-[0_4px_10px_rgb(10_94_217/0.3)]">開けてみる</span>
        </motion.button>
      ) : (
        <motion.div key="opened" className="flex w-full flex-col items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
          <p className="relative rounded-[22px] bg-white px-5 py-3 text-[length:calc(16px*var(--fs))] font-bold shadow-[var(--shadow-soft)]">
            {line}
            <span className="absolute -bottom-1.5 left-1/2 size-3.5 -translate-x-1/2 rotate-45 bg-white" aria-hidden="true" />
          </p>
          <motion.img
            src={charaSrc(visit.kind.id, visit.stage.id, 'surprised', eggDaysOf(visit.kind.id))}
            alt={name}
            draggable={false}
            className="my-3 aspect-square w-[min(250px,34dvh)] origin-bottom object-contain"
            initial={still ? false : { scale: 0.2, y: 120 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 13 }}
          />
          <div className="w-full rounded-[28px] bg-white p-5 shadow-[var(--shadow-lift)]">
            <p className="text-[length:calc(13px*var(--fs))] text-[#5b6475]">{name}を育てている人が</p>
            <p className="mt-1 text-[length:calc(16px*var(--fs))] font-bold">今日のやること{visit.count > 0 && `${visit.all ? ' ' : 'を'}${visit.count}つ`}、</p>
            <p className="text-[length:calc(28px*var(--fs))] leading-tight font-black text-[#c2570c]">{visit.all && '全部'}やったモン！</p>

            {isUser ? (
              <motion.div
                className="mt-4 flex items-center gap-3 rounded-[20px] bg-[#f3f5f9] p-3 text-left"
                initial={still ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1, duration: 0.35 }}
              >
                <motion.div className="w-[72px] shrink-0 origin-bottom" animate={still ? {} : { y: [0, -12, 0, -6, 0] }} transition={{ delay: 1.4, duration: 0.9 }}>
                  <CharaArt chara={chara} face="surprised" />
                </motion.div>
                <div>
                  <p className="text-[length:calc(12px*var(--fs))] text-[#5b6475]">{charaName(chara)}も驚いた！</p>
                  <p className="text-[length:calc(14px*var(--fs))] font-bold">{myLine}</p>
                </div>
              </motion.div>
            ) : (
              <p className="mt-3 text-[length:calc(13px*var(--fs))] leading-relaxed text-[#5b6475]">
                「やったモン！」は、やることを終わらせて
                <br />
                キャラを驚かせるTodoアプリだよ
              </p>
            )}
            <MainButton tone="blue" className="mt-4 w-full" onClick={onClose}>
              {isUser ? '自分も驚かせる' : '卵をもらって始める'}
            </MainButton>
          </div>
        </motion.div>
      )}
    </div>
  );
}
