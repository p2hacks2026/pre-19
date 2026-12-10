// =============================================================
// Home.tsx  ホームタブ
// キャラ・セリフ・今日のやること（達成／できなかった）・エサ
//
// キャラのリアクションの流れ:
//   1. どこかのタブでボタンが押される → store.act() がルールを実行
//   2. 返ってきたイベントが「順番待ち」（chara/stage.ts）に入る
//   3. ホームが表示されているとき、playEvent() で1つずつ セリフ＋動き を再生する
// 動きの中身は chara/CharaStage.tsx、セリフは chara/serifs.ts にある。
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Face } from '../chara/CharaArt';
import { CharaStage, charaCtl } from '../chara/CharaStage';
import { fx } from '../chara/fx';
import { wait } from '../chara/motionPref';
import { greeting, SERIFS } from '../chara/serifs';
import { stage, useStage, type Queued } from '../chara/stage';
import { ItemRow } from '../components/ItemRow';
import { Card, Empty, MainButton } from '../components/ui';
import { CONFIG } from '../game/config';
import { daysBetween, formatDate } from '../game/date';
import * as Rules from '../game/rules';
import type { Chara, GameState } from '../game/types';
import { act, getState, useGame } from '../store';

export function Home() {
  const state = useGame();
  const st = useStage();
  const [face, setFace] = useState<Face>('normal');
  const [showAll, setShowAll] = useState(false);
  const alive = useRef(false);

  const today = Rules.today(state);
  const look = st.look ?? state.chara; // 再生中は少し前の姿を見せる
  const items = Rules.itemsForDay(state, today);
  const doneCount = items.filter((i) => i.status === 'done').length;
  // まだのものを上に
  const sorted = [...items].sort((a, b) => Number(a.status !== 'todo') - Number(b.status !== 'todo'));
  const visible = showAll ? sorted : sorted.slice(0, CONFIG.HOME_VISIBLE_ITEMS);
  const hidden = sorted.length - visible.length;

  // ---------- 再生 ----------
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (st.playing || !st.queue.length) return;
    void (async () => {
      stage.setPlaying(true);
      let current = structuredClone(stage.get().look ?? getState().chara);
      let lastFace: Face = 'normal';
      while (alive.current) {
        const q = stage.shift();
        if (!q) break;
        try {
          lastFace = await playEvent(q, current, (c, f) => {
            current = c;
            stage.setLook(structuredClone(c));
            setFace(f);
          });
        } catch (e) {
          console.error(e);
        }
        await wait(350);
      }
      stage.setPlaying(false);
      if (!alive.current || stage.get().queue.length) return; // ほかのタブに行った。戻ってきたら続きから
      stage.setLook(null);
      // 少しして、いつもの顔にもどる
      if (lastFace !== 'normal') {
        await wait(2200);
        if (alive.current && !stage.get().playing) setFace('normal');
      }
    })();
  }, [st.playing, st.queue.length]);

  const message = st.message || reminder(state) || greeting(state.chara);
  const hatched = state.chara.hatched;

  return (
    <div className="space-y-4">
      {/* キャラと吹き出し */}
      <section className="relative pt-2">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            aria-live="polite"
            className="relative mx-auto mb-6 w-fit max-w-[92%] rounded-3xl bg-card px-5 py-3 text-center font-bold shadow-[var(--shadow-soft)] after:absolute after:-bottom-2 after:left-1/2 after:size-4 after:-translate-x-1/2 after:rotate-45 after:bg-card"
          >
            {message}
          </motion.div>
        </AnimatePresence>

        <CharaStage
          chara={look}
          face={face}
          onTap={() => {
            if (!stage.get().playing) stage.enqueue([{ type: 'talk' }], structuredClone(state.chara), null);
          }}
        />

        <div className="mt-2 flex items-center justify-center gap-2">
          <span className="text-lg font-black">{Rules.charaName(look)}</span>
          <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-bold text-sub">{Rules.stageOf(look).name}</span>
        </div>

        {/* Lv、または うまれるまで */}
        <div className="mx-auto mt-3 max-w-[300px]">
          {look.hatched ? (
            <div className="flex items-center gap-3">
              <span className="tabular w-14 text-right font-black">Lv.{look.lv}</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-card">
                <motion.div
                  className="h-full rounded-full bg-orange"
                  animate={{ width: `${(look.exp / CONFIG.EXP_PER_LV) * 100}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                />
              </div>
              <span className="tabular w-14 text-xs text-sub">あと{CONFIG.EXP_PER_LV - look.exp}</span>
            </div>
          ) : (
            <div className="text-center">
              <div className="flex justify-center gap-2">
                {Array.from({ length: CONFIG.EGG_DAYS }, (_, i) => (
                  <span
                    key={i}
                    className={`grid size-8 place-items-center rounded-full text-sm font-black ${
                      i < look.eggDays ? 'bg-orange text-white' : 'bg-card text-sub'
                    }`}
                  >
                    {i + 1}
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-sub">全部終わらせた日が{CONFIG.EGG_DAYS}日続くと うまれる</p>
            </div>
          )}
        </div>
      </section>

      <MainButton
        className="w-full text-lg"
        disabled={!hatched}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          act((s) => Rules.feed(s, CONFIG.FEED_AMOUNT), rect);
        }}
      >
        🍙 エサをあげる（{CONFIG.FEED_AMOUNT}BP）
      </MainButton>

      <Card>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-black">今日やること</h2>
          <span className="tabular text-sm font-bold text-sub">
            {doneCount} / {items.length}
          </span>
        </div>
        {items.length ? (
          <motion.ul layout className="space-y-2">
            <AnimatePresence initial={false}>
              {visible.map((i) => (
                <motion.li key={`${i.type}-${i.id}`} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <ItemRow
                    name={i.name}
                    tag={i.tag}
                    size={i.size}
                    status={i.status}
                    meta={
                      i.type === 'routine'
                        ? `${i.tag}・ルーティン`
                        : `${i.tag}・${i.due! < today ? `期限切れ ${formatDate(i.due!)}` : '今日まで'}`
                    }
                    onStatus={(next, rect) => act((s) => Rules.setStatus(s, i, next), rect)}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        ) : (
          <Empty>今日のやることはまだありません。タスクかルーティンを追加しよう</Empty>
        )}
        {(hidden > 0 || showAll) && sorted.length > CONFIG.HOME_VISIBLE_ITEMS && (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="mt-2 w-full rounded-2xl py-2 text-sm font-bold text-sub hover:bg-bg"
          >
            {showAll ? 'たたむ' : `ほか${hidden}件`}
          </button>
        )}
        {items.length > 0 && <p className="mt-2 text-center text-[11px] text-sub">右にスワイプで達成・左でできなかった</p>}
      </Card>
    </div>
  );
}

/** 期限が近いタスクがあれば、キャラが知らせる（いちばん近いもの1つ） */
function reminder(state: GameState): string | null {
  const today = Rules.today(state);
  const near = state.tasks
    .filter((t) => t.status === 'todo' && t.due && t.due >= today && daysBetween(today, t.due) <= 1)
    .sort((a, b) => a.due!.localeCompare(b.due!))[0];
  if (!near || !state.chara.hatched) return null;
  return SERIFS.deadline(near.name, daysBetween(today, near.due!));
}

/** Lvは変えるが、姿（段階）は変えない。段階が変わる分は次の evolve / devolve で */
function setLvKeepStage(look: Chara, lv: number): Chara & { pendingLv: number } {
  const before = Rules.stageOf(look);
  const after = Rules.stageOf({ ...look, lv, maxLv: Math.max(look.maxLv, lv) });
  let shownLv = lv;
  if (after.id !== before.id) shownLv = lv > look.lv ? after.minLv - 1 : before.minLv; // 境目の手前で止める
  return { ...look, lv: shownLv, pendingLv: lv };
}

/**
 * イベント1つぶんの セリフ・顔・動き
 * show(look, face) で見た目を変える。最後の顔を返す
 */
async function playEvent(
  q: Queued,
  look: Chara & { pendingLv?: number },
  show: (look: Chara, face: Face) => void,
): Promise<Face> {
  const e = q.event;
  const say = (t: string) => stage.setMessage(t);

  switch (e.type) {
    case 'done':
      say(SERIFS.done[e.size]);
      if (e.size === 's') {
        show(look, 'normal');
        await charaCtl.react('tilt');
        show(look, 'surprised');
        await wait(300);
      } else {
        show(look, 'surprised');
        await charaCtl.react(e.size === 'l' ? 'flip' : 'jump');
      }
      return 'surprised';
    case 'failed':
      say(SERIFS.failed);
      show(look, 'sad');
      await charaCtl.react('droop');
      return 'sad';
    case 'allDone':
      say(SERIFS.allDone);
      show(look, 'surprised');
      await charaCtl.react('party');
      return 'surprised';
    case 'habitPlus':
      say(SERIFS.habitPlus);
      show(look, 'surprised');
      await charaCtl.react('hop');
      return 'surprised';
    case 'habitMinus':
      say(SERIFS.habitMinus);
      show(look, 'normal');
      await charaCtl.react('tilt');
      return 'normal';
    case 'fed':
      say(SERIFS.fed);
      show(look, 'normal');
      await fx.orbs(q.rect, 5);
      await charaCtl.react('munch');
      return 'normal';
    case 'levelUp': {
      const next = setLvKeepStage(look, e.lv);
      next.exp = Math.min(look.exp, CONFIG.EXP_PER_LV - 1);
      say(SERIFS.levelUp(e.lv));
      show(next, 'surprised');
      charaCtl.mark(`Lv.${e.lv}`, 'lv');
      await charaCtl.react('spin');
      return 'surprised';
    }
    case 'evolve':
      say(SERIFS.evolve(e.stage));
      show({ ...look, lv: look.pendingLv ?? look.lv }, 'surprised');
      charaCtl.confetti(14);
      await charaCtl.react('pop');
      return 'surprised';
    case 'devolve':
      say(SERIFS.devolve(e.stage));
      show({ ...look, lv: look.pendingLv ?? look.lv }, 'sad');
      await charaCtl.react('droop');
      return 'sad';
    case 'cantFeedEgg':
      say(SERIFS.cantFeedEgg);
      show(look, 'normal');
      await charaCtl.react('wobble');
      return 'normal';
    case 'noBp':
      say(SERIFS.noBp);
      show(look, 'sad');
      await charaCtl.react('shake');
      return 'sad';
    case 'eggCrack':
      say(SERIFS.eggCrack(e.eggDays));
      show({ ...look, eggDays: e.eggDays }, 'normal');
      await charaCtl.react('wobble');
      return 'normal';
    case 'hatch': {
      say(SERIFS.hatchBefore);
      show(look, 'normal');
      await charaCtl.react('wobble');
      await charaCtl.react('wobble');
      say(SERIFS.hatch);
      show({ ...look, hatched: true, lv: 1, maxLv: 1, exp: 0 }, 'surprised');
      charaCtl.mark('！');
      charaCtl.confetti(16);
      await charaCtl.react('pop');
      return 'surprised';
    }
    case 'dayClear':
      say(SERIFS.dayClear);
      show(look, 'surprised');
      await charaCtl.react('jump');
      return 'surprised';
    case 'lvDown': {
      const next = setLvKeepStage(look, Math.max(0, look.lv - e.drop));
      say(SERIFS.lvDown(e.drop, e.unfinished));
      show(next, 'sad');
      charaCtl.mark(`Lv −${e.drop}`, 'down');
      await charaCtl.react('droop');
      return 'sad';
    }
    case 'eggBroken':
    case 'died': {
      say(e.type === 'died' ? SERIFS.died(e.name) : SERIFS.eggBroken);
      show(look, 'sad');
      await wait(700);
      await charaCtl.react('vanish');
      await wait(500);
      const egg = getState().chara;
      show({ ...egg, hatched: false, eggDays: 0, lv: 0, exp: 0 }, 'normal');
      say(SERIFS.newEgg);
      await charaCtl.react('rollIn');
      return 'normal';
    }
    case 'talk':
      say(greeting(look));
      show(look, look.hatched ? 'surprised' : 'normal');
      await charaCtl.react(look.hatched ? 'hop' : 'wobble');
      return look.hatched ? 'surprised' : 'normal';
  }
}
