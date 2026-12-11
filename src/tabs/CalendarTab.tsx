// =============================================================
// CalendarTab.tsx  カレンダータブ（Figma「画面案 v3実験」のカレンダー）
//   上: 空とキャラ、「〇日連続！」
//   その日のやることを全部終わらせた日は黄色の帯。続いた日は帯でつなげる
//   今日は青い丸の枠、えらんだ日は緑の丸。下にその日の記録
//   その日の一覧はタスクとルーティンの両方。多くて見にくいときは、タスクを先に出す（12/11 決定）
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { CharaArt } from '../chara/CharaArt';
import { CheckCircle } from '../components/ItemRow';
import { Icon, InfinityMark } from '../components/icons';
import { useScene } from '../components/scene';
import { CONFIG } from '../game/config';
import { TagChip } from '../components/ui';
import { addDays, parseDate, toDateStr, WEEKDAYS } from '../game/date';
import * as Rules from '../game/rules';
import type { GameState, Status } from '../game/types';
import { useGame } from '../store';

export function CalendarTab() {
  const state = useGame();
  const today = Rules.today(state);
  const t = parseDate(today);
  const [month, setMonth] = useState({ y: t.getFullYear(), m: t.getMonth() });
  const [picked, setPicked] = useState<string>(today);
  const scene = useScene();

  const first = new Date(month.y, month.m, 1);
  const start = addDays(toDateStr(first), -first.getDay()); // 日曜はじまり
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const monthKey = `${month.y}-${String(month.m + 1).padStart(2, '0')}`;
  const visibleWeeks = weeks.filter((w) => w.some((d) => d.startsWith(monthKey)));
  const cleared = (d: string) => d.startsWith(monthKey) && isCleared(state, d);

  const move = (n: number) => {
    const d = new Date(month.y, month.m + n, 1);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
  };

  return (
    <div>
      {/* 空とキャラ */}
      <div className="scene-dim relative h-[230px] overflow-hidden" style={{ background: scene.sky.replace(/42%/g, '100%') }} aria-hidden="true">
        <img src={scene.src} alt="" className="absolute inset-x-0 top-[-20px] w-full opacity-90" draggable={false} />
        <div className="absolute top-[22px] left-1/2 w-[200px] -translate-x-1/2">
          <CharaArt chara={state.chara} face={state.streak > 0 ? 'surprised' : 'normal'} className="w-full" />
        </div>
      </div>

      <div className="relative -mt-[26px] rounded-t-[32px] bg-card px-5 pt-4">
        {/* 連続日数 */}
        <div className="flex items-center gap-3.5 rounded-[24px] border border-[#a9c8f2] bg-gradient-to-r from-[#fde6cf] via-[#f3ecf4] to-[#cfe2ff] px-4 py-3 shadow-[0_2px_8px_rgb(31_41_69/0.08)]">
          <span className="grid size-[52px] shrink-0 place-items-center rounded-full border border-[#d6e4f7] bg-white/80">
            <InfinityMark className="w-[30px]" />
          </span>
          <p className="text-[length:calc(26px*var(--fs))] font-black text-[#1f2945]">
            {state.streak > 0 ? (
              <>
                <span className="tabular">{state.streak}</span>日連続！
              </>
            ) : (
              <span className="text-xl">今日からスタート！</span>
            )}
          </p>
          {state.bestStreak > 0 && (
            <span className="ml-auto rounded-2xl bg-white/80 px-2.5 py-1 text-right text-[length:calc(12px*var(--fs))] leading-tight font-bold text-[#2f3a5c]">
              さいこう
              <br />
              <span className="tabular text-base font-black text-[#1f2945]">{state.bestStreak}</span>日
            </span>
          )}
        </div>

        {/* 月のカレンダー */}
        <section className="mt-3 rounded-[28px] border border-line bg-card px-4 pt-4 pb-3 shadow-[0_2px_8px_rgb(31_41_69/0.08)]">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-black">
              {month.y}年{month.m + 1}月
            </h2>
            <div className="flex">
              <button type="button" onClick={() => move(-1)} aria-label="前の月" className="grid size-9 place-items-center rounded-full text-ink2 hover:bg-bg">
                <Icon name="back" className="size-5" />
              </button>
              <button type="button" onClick={() => move(1)} aria-label="次の月" className="grid size-9 place-items-center rounded-full text-ink2 hover:bg-bg">
                <Icon name="next" className="size-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 pb-1 text-center text-[length:calc(11px*var(--fs))] font-bold text-mute">
            {WEEKDAYS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div className="space-y-0.5">
            {visibleWeeks.map((week) => (
              <div key={week[0]} className="grid grid-cols-7">
                {week.map((d, i) => {
                  const inMonth = d.startsWith(monthKey);
                  const on = cleared(d);
                  const left = on && i > 0 && cleared(week[i - 1]);
                  const right = on && i < 6 && cleared(week[i + 1]);
                  const isToday = d === today;
                  const isPicked = d === picked && !isToday;
                  const due = state.tasks.filter((x) => x.due === d && x.status === 'todo').length;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => inMonth && setPicked(d)}
                      disabled={!inMonth}
                      aria-pressed={d === picked}
                      aria-label={`${parseDate(d).getMonth() + 1}月${parseDate(d).getDate()}日${on ? '、全部できた日' : ''}${due ? `、期限 ${due}件` : ''}`}
                      className={`relative h-10 ${inMonth ? '' : 'invisible'}`}
                    >
                      {/* 全部できた日の帯（続いた日はつなげる） */}
                      {on && (
                        <span
                          className={`absolute inset-y-1 bg-streak ${left ? 'left-0' : 'left-0.5 rounded-l-full'} ${right ? 'right-0' : 'right-0.5 rounded-r-full'}`}
                        />
                      )}
                      <span
                        className={`tabular relative mx-auto grid size-8 place-items-center rounded-full text-[length:calc(13px*var(--fs))] font-bold transition-colors ${
                          isPicked
                            ? 'bg-ok text-white'
                            : isToday
                              ? 'border-2 border-blue text-blue'
                              : on
                                ? 'text-[#5c4a00]'
                                : d < today
                                  ? 'text-ink2'
                                  : 'text-mute'
                        }`}
                      >
                        {parseDate(d).getDate()}
                      </span>
                      {due > 0 && <span className="absolute bottom-0 left-1/2 size-1 -translate-x-1/2 rounded-full bg-blue" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="mt-2 flex items-center gap-3 text-[length:calc(11px*var(--fs))] text-mute">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-5 rounded-full bg-streak" />
              全部できた日
            </span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-blue" />
              タスクの期限
            </span>
          </p>
        </section>

        <AnimatePresence mode="wait">
          <motion.div key={picked} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <DayDetail state={state} date={picked} today={today} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function isCleared(state: GameState, d: string) {
  const r = state.days[d];
  return !!r && r.total > 0 && r.done === r.total;
}

interface Row {
  key: string;
  type: 'task' | 'routine' | 'login';
  name: string;
  tag: string;
  status: Status;
}

/** その日にやったこと・やることの一覧 */
function rowsOf(state: GameState, date: string, today: string): Row[] {
  if (date >= today) {
    return Rules.itemsForDay(state, date)
      .filter((i) => date === today || i.type === 'routine' || (i.type === 'task' && i.due === date))
      .map((i) => ({ key: `${i.type}-${i.id}`, type: i.type, name: i.name, tag: i.tag, status: i.status }))
      .sort(taskFirst);
  }
  const rows: Row[] = [];
  const log = state.routineLog[date] ?? {};
  for (const [id, status] of Object.entries(log)) {
    const r = state.routines.find((x) => x.id === id);
    if (r) rows.push({ key: `r-${id}`, type: 'routine', name: r.name, tag: r.tag, status });
  }
  if (date >= state.loginSince && date in state.logins) {
    rows.push({ key: 'login', type: 'login', name: CONFIG.LOGIN_NAME, tag: '生活', status: state.logins[date] ? 'done' : 'failed' });
  }
  for (const t of state.tasks) {
    if (t.doneDate === date) rows.push({ key: `t-${t.id}`, type: 'task', name: t.name, tag: t.tag, status: 'done' });
    else if (t.failedDate === date) rows.push({ key: `t-${t.id}`, type: 'task', name: t.name, tag: t.tag, status: 'failed' });
  }
  return rows.sort(taskFirst);
}

/** タスクを先に、そのあとルーティン、さいごにログイン（同じ種類の中では、できたものが先） */
const TYPE_ORDER = { task: 0, routine: 1, login: 2 } as const;
function taskFirst(a: Row, b: Row) {
  if (a.type !== b.type) return TYPE_ORDER[a.type] - TYPE_ORDER[b.type];
  return Number(a.status !== 'done') - Number(b.status !== 'done');
}

function DayDetail({ state, date, today }: { state: GameState; date: string; today: string }) {
  const [all, setAll] = useState(false);
  const d = parseDate(date);
  const rec = state.days[date];
  const rows = rowsOf(state, date, today);
  const shown = all ? rows : rows.slice(0, 3);

  let summary: React.ReactNode = null;
  if (date === today) {
    const items = Rules.itemsForDay(state, date);
    const done = items.filter((i) => i.status === 'done').length;
    summary = items.length ? (
      <span className={done === items.length ? 'text-ok' : 'text-ink2'}>
        今日 {done} / {items.length}
      </span>
    ) : null;
  } else if (rec && rec.total > 0) {
    summary =
      rec.done === rec.total ? (
        <span className="text-ok">
          全部できた！ {rec.done} / {rec.total}
        </span>
      ) : (
        <span className="text-ink2">
          {rec.done} / {rec.total} できた
        </span>
      );
  } else if (date > today) {
    summary = <span className="text-mute">これからの日</span>;
  }

  return (
    <section className="mt-3 mb-2 rounded-[28px] border border-line bg-card px-4 py-3.5 shadow-[0_2px_8px_rgb(31_41_69/0.08)]">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[length:calc(15px*var(--fs))] font-black">
          {d.getMonth() + 1}月{d.getDate()}日（{WEEKDAYS[d.getDay()]}）
        </h2>
        <span className="text-xs font-bold">{summary}</span>
      </div>
      {rows.length ? (
        <ul className="mt-2 space-y-1.5">
          {shown.map((r) => (
            <li key={r.key} className="flex items-center gap-2 text-[length:calc(13px*var(--fs))]">
              <span className="origin-left scale-[0.65]">
                <CheckCircle status={r.status} />
              </span>
              <span className={`-ml-2 min-w-0 truncate ${r.status === 'failed' ? 'text-mute line-through' : 'text-ink'}`}>{r.name}</span>
              <TagChip tag={r.tag} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[length:calc(13px*var(--fs))] text-mute">{date < today ? '記録はありません' : 'やることはまだありません'}</p>
      )}
      {rows.length > 3 && (
        <button type="button" onClick={() => setAll(!all)} className="mt-1.5 text-xs font-bold text-blue">
          {all ? 'たたむ' : `ほか${rows.length - 3}件 ›`}
        </button>
      )}
    </section>
  );
}
