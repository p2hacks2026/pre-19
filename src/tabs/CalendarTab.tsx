// =============================================================
// CalendarTab.tsx  カレンダータブ
// その日のやることを全部終わらせた日は色を変える。
// 続いた日は帯でつなげて、連続日数がわかるようにする。
// タスクの期限をカレンダーに出す（ルーティンは出さない）。
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Card, PageTitle, TagDot } from '../components/ui';
import { addDays, formatDate, parseDate, toDateStr, WEEKDAYS } from '../game/date';
import * as Rules from '../game/rules';
import type { GameState } from '../game/types';
import { useGame } from '../store';

export function CalendarTab() {
  const state = useGame();
  const today = Rules.today(state);
  const t = parseDate(today);
  const [month, setMonth] = useState({ y: t.getFullYear(), m: t.getMonth() });
  const [picked, setPicked] = useState<string>(today);

  const first = new Date(month.y, month.m, 1);
  const start = addDays(toDateStr(first), -first.getDay()); // 日曜はじまり
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const monthKey = `${month.y}-${String(month.m + 1).padStart(2, '0')}`;
  const visibleWeeks = weeks.filter((w) => w.some((d) => d.startsWith(monthKey)));

  const cleared = (d: string) => isCleared(state, d);
  const dueOn = (d: string) => state.tasks.filter((x) => x.due === d);

  const move = (n: number) => {
    const d = new Date(month.y, month.m + n, 1);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
  };

  const clearedCount = Object.keys(state.days).filter((d) => d.startsWith(monthKey) && cleared(d)).length;

  return (
    <div className="space-y-4">
      <PageTitle>カレンダー</PageTitle>
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <button type="button" onClick={() => move(-1)} aria-label="前の月" className="grid size-9 place-items-center rounded-full hover:bg-bg">
            ‹
          </button>
          <div className="text-center">
            <div className="text-lg font-black">
              {month.y}年 {month.m + 1}月
            </div>
            <div className="text-xs text-sub">全部できた日 {clearedCount}日</div>
          </div>
          <button type="button" onClick={() => move(1)} aria-label="次の月" className="grid size-9 place-items-center rounded-full hover:bg-bg">
            ›
          </button>
        </div>

        <div className="grid grid-cols-7 text-center text-xs font-bold text-sub">
          {WEEKDAYS.map((w, i) => (
            <div key={w} className={`py-1 ${i === 0 ? 'text-coral' : ''}`}>
              {w}
            </div>
          ))}
        </div>

        <div className="space-y-1">
          {visibleWeeks.map((week) => (
            <div key={week[0]} className="grid grid-cols-7">
              {week.map((d, i) => {
                const inMonth = d.startsWith(monthKey);
                const on = cleared(d);
                const left = on && i > 0 && cleared(week[i - 1]);
                const right = on && i < 6 && cleared(week[i + 1]);
                const rec = state.days[d];
                const skipped = rec && rec.total > 0 && rec.done < rec.total;
                const due = dueOn(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setPicked(d)}
                    aria-label={`${formatDate(d)}${on ? '、全部できた日' : ''}${due.length ? `、期限 ${due.length}件` : ''}`}
                    className={`relative h-12 ${inMonth ? '' : 'opacity-30'}`}
                  >
                    {/* 続いた日をつなぐ帯 */}
                    {on && (
                      <span
                        className={`absolute inset-y-1.5 bg-orange-light ${left ? 'left-0' : 'left-1 rounded-l-full'} ${
                          right ? 'right-0' : 'right-1 rounded-r-full'
                        }`}
                      />
                    )}
                    <span
                      className={`relative mx-auto grid size-9 place-items-center rounded-full text-sm font-bold ${
                        on ? 'bg-orange text-white' : ''
                      } ${d === today ? 'ring-2 ring-ink ring-offset-2 ring-offset-card' : ''} ${
                        d === picked && d !== today ? 'ring-2 ring-main' : ''
                      }`}
                    >
                      {parseDate(d).getDate()}
                    </span>
                    <span className="absolute inset-x-0 bottom-0 flex justify-center gap-0.5">
                      {due.slice(0, 3).map((x) => (
                        <span key={x.id} className={`size-1.5 rounded-full ${x.status === 'done' ? 'bg-main' : 'bg-coral'}`} />
                      ))}
                      {skipped && !due.length && <span className="size-1.5 rounded-full bg-line" />}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-sub">
          <span className="flex items-center gap-1">
            <span className="size-3 rounded-full bg-orange" />
            全部できた日
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-coral" />
            タスクの期限
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-main" />
            終わったタスク
          </span>
        </div>
      </Card>

      <AnimatePresence mode="wait">
        <motion.div key={picked} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <DayDetail state={state} date={picked} today={today} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function isCleared(state: GameState, d: string) {
  const r = state.days[d];
  return !!r && r.total > 0 && r.done === r.total;
}

function DayDetail({ state, date, today }: { state: GameState; date: string; today: string }) {
  const rec = state.days[date];
  const due = state.tasks.filter((t) => t.due === date);
  let summary = '';
  if (date === today) {
    const items = Rules.itemsForDay(state, date);
    summary = `今日: ${items.filter((i) => i.status === 'done').length} / ${items.length} 終わった`;
  } else if (rec) {
    summary = rec.total === 0 ? 'やることがなかった日' : `${rec.done} / ${rec.total} 終わった${rec.done === rec.total ? ' 🎉' : ''}`;
  } else if (date > today) {
    summary = 'これからの日';
  } else {
    summary = '記録なし';
  }

  return (
    <Card>
      <div className="flex items-baseline justify-between">
        <h2 className="font-black">{formatDate(date)}</h2>
        <span className="text-sm text-sub">{summary}</span>
      </div>
      {due.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {due.map((t) => (
            <li key={t.id} className="flex items-center gap-2 text-sm">
              <TagDot tag={t.tag} />
              <span className={`flex-1 truncate font-bold ${t.status === 'failed' ? 'text-sub line-through' : ''}`}>{t.name}</span>
              <span className="text-xs text-sub">{t.status === 'done' ? '✓ できた' : t.status === 'failed' ? 'できなかった' : '期限'}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
