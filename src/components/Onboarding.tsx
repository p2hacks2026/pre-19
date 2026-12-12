// =============================================================
// Onboarding.tsx  はじめて開いたときだけ出る説明（Figma「画面案 v3実験」のはじめて①〜③）
//   ① 卵がとどく（ルーレットで卵がえらばれる）→ ② 3日チャレンジ（さいしょのタスクを入れる）→ ③ さあ、はじめよう
// 見たかどうかは localStorage に別に残す（ゲームのデータとは分ける）
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { CharaArt } from '../chara/CharaArt';
import { EggReel } from '../chara/EggRoulette';
import { CONFIG } from '../game/config';
import * as Rules from '../game/rules';
import { act, useGame } from '../store';
import { TaskForm } from '../tabs/Tasks';
import { SCENE_SRC } from './icons';
import { inputClass, MainButton, Sheet } from './ui';

const KEY = 'bikkuri-onboarded';

export function isOnboarded() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
}

export function markOnboarded() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* 保存できなくても先に進む */
  }
}

export function resetOnboarding() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* なにもしない */
  }
}

export function Onboarding({ onDone }: { onDone: () => void }) {
  const state = useGame();
  const [step, setStep] = useState(0);
  const [adding, setAdding] = useState(false);
  const [landed, setLanded] = useState(false);
  const [userName, setUserName] = useState(state.settings.userName ?? '');
  const today = Rules.today(state);
  const egg = state.chara;

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-[430px] flex-col overflow-hidden bg-card">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          className="flex flex-1 flex-col"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.2 }}
        >
          {step === 0 && (
            <SceneStep
              art={
                landed ? (
                  <div className="relative">
                    <Sparkle className="top-2 -left-6" />
                    <Sparkle className="top-10 -right-8" />
                    <Sparkle className="-top-6 right-2" />
                    <CharaArt chara={egg} className="w-[150px]" />
                  </div>
                ) : (
                  <EggReel kind={egg.kind} onLanded={() => setLanded(true)} className="rounded-[28px] bg-white/40" />
                )
              }
              title={landed ? `${Rules.kindOf(egg).egg}が届いたよ！` : 'どの卵が届くかな…？'}
              disabled={!landed}
              text={
                <>
                  この卵は、あなたが頑張ると育ちます。
                  <br />
                  {CONFIG.EGG_DAYS}日続けて、その日のタスクを
                  <br />
                  全部終わらせると…？
                </>
              }
              step={0}
              button="受け取る"
              onNext={() => setStep(1)}
            />
          )}

          {step === 1 && (
            <div className="flex flex-1 flex-col px-6 pt-[calc(env(safe-area-inset-top)+28px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
              <p className="text-right text-xs font-bold text-mute">2 / 3</p>
              <h1 className="mt-2 mb-5 text-[length:calc(24px*var(--fs))] font-black">{CONFIG.EGG_DAYS}日続けたら生まれる！</h1>
              <ol className="space-y-2.5">
                {['卵が届く', 'ひびが入る', 'もうすぐ…！'].map((t, i) => (
                  <li key={t} className="flex items-center gap-3 rounded-[20px] border border-line bg-card px-4 py-3 shadow-[0_2px_6px_rgb(31_41_69/0.08)]">
                    <CharaArt chara={{ ...egg, hatched: false, eggDays: i }} className="w-11 shrink-0" />
                    <span>
                      <span className="block text-[length:calc(11px*var(--fs))] font-bold text-blue">{i + 1}日目</span>
                      <span className="block font-black">{t}</span>
                      <span className="block text-[length:calc(11px*var(--fs))] text-mute">その日のタスクを全部完了</span>
                    </span>
                  </li>
                ))}
              </ol>
              <div className="mt-4 rounded-[20px] bg-orange-light px-4 py-3 text-[length:calc(13px*var(--fs))]">
                <p className="font-black text-[#b26a00]">卵の間にサボると…？</p>
                <p className="mt-1 text-ink2">
                  卵が割れて、新しい卵からやり直し。
                  <br />
                  生まれたあとも、サボると好感度が下がって、
                  <br />
                  何日も続くと愛想をつかしていなくなっちゃう。
                </p>
              </div>
              <div className="mt-auto pt-6">
                <Dots step={1} />
                <MainButton tone="blue" className="mt-4 w-full" onClick={() => setAdding(true)}>
                  最初のタスクを入れる
                </MainButton>
                <button type="button" onClick={() => setStep(2)} className="mt-3 w-full text-center text-xs font-bold text-mute">
                  後で入れる
                </button>
              </div>
              <Sheet open={adding} onClose={() => setAdding(false)} title="タスクを追加">
                {adding && (
                  <TaskForm
                    task={null}
                    today={today}
                    onDone={() => {
                      setAdding(false);
                      setStep(2);
                    }}
                  />
                )}
              </Sheet>
            </div>
          )}

          {step === 2 && (
            <SceneStep
              art={
                <div className="relative">
                  <span className="absolute -top-10 left-[110px] rounded-full bg-card px-3 py-1 text-xs font-bold whitespace-nowrap shadow-[var(--shadow-float)]">
                    コトコト…
                  </span>
                  <div className="origin-bottom animate-[egg-rock_2.4s_ease-in-out_infinite]">
                    <CharaArt chara={egg} className="w-[150px]" />
                  </div>
                </div>
              }
              title="さあ、始めよう！"
              text={
                <>
                  やることを終わらせるたびに、卵が温まっていくよ。
                  <br />
                  {Rules.needsStarterRoutines(state) ? (
                    <>
                      {CONFIG.STARTER_ROUTINES.map((r) => `「${r.name}」`).join('')}は
                      <br />
                      毎日のルーティンに入れておいたよ。
                    </>
                  ) : (
                    'まずは今日のやることを1つ終わらせてみよう。'
                  )}
                </>
              }
              chips={
                <div className="flex justify-center gap-1.5">
                  {Array.from({ length: CONFIG.EGG_DAYS }, (_, i) => (
                    <span
                      key={i}
                      className={`rounded-full px-3 py-1 text-[length:calc(11px*var(--fs))] font-bold ${i === 0 ? 'bg-blue-strong text-white' : 'bg-bg text-mute'}`}
                    >
                      {i + 1}日目{i === 0 ? '・今日' : ''}
                    </span>
                  ))}
                </div>
              }
              extra={
                // ver3: 一番はじめに 自分の名前をつける（キャラが呼んでくれる。あとから設定で変えられる）
                <label className="mt-4 block text-left">
                  <span className="mb-1 block text-xs font-bold text-sub">あなたの名前（後から設定で変えられます）</span>
                  <input
                    className={inputClass}
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="例：たろう"
                    maxLength={12}
                    aria-label="あなたの名前"
                  />
                </label>
              }
              step={2}
              button="始める"
              disabled={!userName.trim()}
              onNext={() => {
                act((s) => {
                  Rules.addStarterRoutines(s);
                  s.settings.userName = userName.trim();
                });
                onDone();
              }}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function SceneStep({
  art,
  title,
  text,
  chips,
  extra,
  step,
  button,
  onNext,
  disabled,
}: {
  art: ReactNode;
  title: string;
  text: ReactNode;
  chips?: ReactNode;
  extra?: ReactNode;
  step: number;
  button: string;
  onNext: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-1 flex-col bg-[#cdebc2]">
      <div className="relative min-h-[380px] flex-1 overflow-hidden bg-gradient-to-b from-[#bcdcff] to-[#fff0db]">
        <img src={SCENE_SRC} alt="" aria-hidden="true" className="absolute inset-x-0 bottom-[-46%] w-full" draggable={false} />
        <div className="absolute inset-x-0 bottom-[14%] flex justify-center">{art}</div>
      </div>
      <div className="relative -mt-8 rounded-t-[32px] bg-card px-6 pt-7 pb-[calc(env(safe-area-inset-bottom)+24px)] text-center">
        <h1 className="text-[length:calc(22px*var(--fs))] font-black">{title}</h1>
        <p className="mt-2 text-[length:calc(13px*var(--fs))] leading-relaxed text-sub">{text}</p>
        {chips && <div className="mt-4">{chips}</div>}
        {extra}
        <Dots step={step} className="mt-5" />
        <MainButton tone="blue" className="mt-4 w-full" onClick={onNext} disabled={disabled}>
          {button}
        </MainButton>
      </div>
    </div>
  );
}

function Dots({ step, className = '' }: { step: number; className?: string }) {
  return (
    <div className={`flex justify-center gap-1.5 ${className}`} aria-label={`${step + 1} / 3`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-5 bg-blue-strong' : 'w-1.5 bg-line'}`} />
      ))}
    </div>
  );
}

function Sparkle({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`absolute size-4 text-[#3a4aa8] ${className}`} aria-hidden="true">
      <path d="M10 1c.6 4.8 3.2 7.6 9 9-5.8 1.4-8.4 4.2-9 9-.6-4.8-3.2-7.6-9-9 5.8-1.4 8.4-4.2 9-9z" fill="currentColor" />
    </svg>
  );
}
