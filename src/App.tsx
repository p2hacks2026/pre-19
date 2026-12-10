// =============================================================
// App.tsx  アプリ全体
// 上の帯（日付・連続日数・BP・デモ用ボタン）、タブの切り替え、下のタブバー
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { FxLayer } from './chara/fx';
import { formatDate } from './game/date';
import * as Rules from './game/rules';
import { checkDate, nextDay, useGame } from './store';
import { CalendarTab } from './tabs/CalendarTab';
import { Home } from './tabs/Home';
import { Other } from './tabs/Other';
import { RoutineTab } from './tabs/RoutineTab';
import { Tasks } from './tabs/Tasks';

export type TabId = 'home' | 'tasks' | 'routine' | 'calendar' | 'other';

const TABS: { id: TabId; label: string; icon: ReactNode }[] = [
  { id: 'home', label: 'ホーム', icon: <path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1z" /> },
  {
    id: 'tasks',
    label: 'タスク',
    icon: (
      <>
        <rect x="4.5" y="4" width="15" height="17" rx="3" />
        <path d="m8.5 10.5 2 2 4-4M8.5 16.5h7" />
      </>
    ),
  },
  {
    id: 'routine',
    label: 'ルーティン',
    icon: (
      <>
        <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
        <path d="M19.5 4.5v3.5H16" />
        <path d="M12 8.5V12l2.5 1.5" />
      </>
    ),
  },
  {
    id: 'calendar',
    label: 'カレンダー',
    icon: (
      <>
        <rect x="4" y="5.5" width="16" height="15" rx="3" />
        <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
      </>
    ),
  },
  {
    id: 'other',
    label: 'その他',
    icon: (
      <>
        <circle cx="12" cy="9" r="3.5" />
        <path d="M5.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" />
      </>
    ),
  },
];

export function App() {
  const state = useGame();
  const [tab, setTab] = useState<TabId>('home');

  // 開いたとき・アプリに戻ってきたとき、日付が変わっていたら判定する
  useEffect(() => {
    checkDate();
    const onVisible = () => document.visibilityState === 'visible' && checkDate();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const today = Rules.today(state);

  return (
    <div className="mx-auto min-h-dvh max-w-[430px] px-4 pb-[calc(env(safe-area-inset-bottom)+96px)]">
      {/* 上の帯 */}
      <header className="sticky top-0 z-30 -mx-4 flex items-center gap-2 bg-bg/90 px-4 pt-[calc(env(safe-area-inset-top)+10px)] pb-2.5 backdrop-blur">
        <div className="text-lg font-black whitespace-nowrap">{formatDate(today)}</div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="tabular rounded-full bg-orange-light px-2.5 py-1 text-sm font-black whitespace-nowrap text-orange">
            🔥 {state.streak}日
          </span>
          <span className="tabular rounded-full bg-main-light px-2.5 py-1 text-sm font-black whitespace-nowrap text-main-dark">
            {state.bp} BP
          </span>
          <button
            type="button"
            onClick={() => {
              nextDay();
              setTab('home');
            }}
            title="発表のデモ用。アプリの中の日付を1日進める"
            className="rounded-full border-2 border-dashed border-sub/50 px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-sub hover:bg-card"
          >
            次の日へ ▶
          </button>
        </div>
      </header>

      <main className="pt-2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            {tab === 'home' && <Home />}
            {tab === 'tasks' && <Tasks />}
            {tab === 'routine' && <RoutineTab />}
            {tab === 'calendar' && <CalendarTab />}
            {tab === 'other' && <Other goHome={() => setTab('home')} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* 下のタブバー */}
      <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[430px] justify-around rounded-t-3xl bg-card px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+8px)] shadow-[0_-4px_20px_rgb(47_52_65/0.08)]">
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex w-16 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-bold transition-colors ${
                active ? 'text-main-dark' : 'text-sub'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="tab-pill"
                  className="absolute inset-0 rounded-2xl bg-main-light"
                  transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                />
              )}
              <svg
                viewBox="0 0 24 24"
                className="relative size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {t.icon}
              </svg>
              <span className="relative">{t.label}</span>
            </button>
          );
        })}
      </nav>

      <FxLayer />
    </div>
  );
}
