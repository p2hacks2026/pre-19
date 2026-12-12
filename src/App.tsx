// =============================================================
// App.tsx  アプリ全体
// タブの切り替えと、下のタブバー（Figma「画面案 v3実験」）
//   並び: タスク／ルーティン／ホーム（まん中）／カレンダー／その他
// はじめて開いたときだけ、卵がとどく説明（Onboarding）を出す
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { FxLayer } from './chara/fx';
import { AllDoneScreen } from './components/AllDoneScreen';
import { Icon, type IconName } from './components/icons';
import { isOnboarded, markOnboarded, Onboarding } from './components/Onboarding';
import { useTheme } from './components/theme';
import { VisitScreen } from './components/VisitScreen';
import { parseVisit } from './game/share';
import { checkDate, useGame } from './store';
import { CalendarTab } from './tabs/CalendarTab';
import { Home, HOME_TAB_EVENT } from './tabs/Home';
import { Other, OTHER_TAB_EVENT } from './tabs/Other';
import { RoutineTab } from './tabs/RoutineTab';
import { Tasks } from './tabs/Tasks';

export type TabId = 'home' | 'tasks' | 'routine' | 'calendar' | 'other';

const TABS: { id: TabId; label: string; icon: IconName }[] = [
  { id: 'tasks', label: 'タスク', icon: 'task' },
  { id: 'routine', label: 'ルーティン', icon: 'routine' },
  { id: 'home', label: 'ホーム', icon: 'home' },
  { id: 'calendar', label: 'カレンダー', icon: 'calendar' },
  { id: 'other', label: 'その他', icon: 'gear' },
];

export function App() {
  const [tab, setTab] = useState<TabId>('home');
  const [onboarded, setOnboarded] = useState(isOnboarded);
  const [visit, setVisit] = useState(() => parseVisit(window.location)); // Xの投稿のリンクから開いたとき
  useTheme(useGame()); // 設定の見た目（ダークモード・色・文字の大きさ）

  // 開いたとき・アプリに戻ってきたとき、日付が変わっていたら判定する
  // ver3: 「ログインが完了しない」ことがあったので、ホーム画面のアプリから戻ったとき（pageshow・focus）と、
  //       開いたまま日付をまたいだとき（30秒ごと）にも確かめる
  useEffect(() => {
    checkDate();
    const onVisible = () => document.visibilityState === 'visible' && checkDate();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onVisible);
    window.addEventListener('focus', onVisible);
    const id = setInterval(onVisible, 30_000);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onVisible);
      window.removeEventListener('focus', onVisible);
      clearInterval(id);
    };
  }, []);

  // タブを変えたら、いちばん上から見せる
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  if (visit) {
    return (
      <VisitScreen
        visit={visit}
        isUser={onboarded}
        onClose={() => {
          window.history.replaceState(null, '', './'); // 読み直したとき、もう一度出ないように
          setVisit(null);
        }}
      />
    );
  }

  if (!onboarded) {
    return (
      <Onboarding
        onDone={() => {
          markOnboarded();
          setOnboarded(true);
          setTab('home');
        }}
      />
    );
  }

  return (
    <div className="relative mx-auto min-h-dvh max-w-[430px] bg-card shadow-[0_0_40px_rgb(31_41_69/0.06)]">
      <main className={tab === 'home' ? '' : 'pb-[calc(env(safe-area-inset-bottom)+104px)]'}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {tab === 'home' && <Home />}
            {tab === 'tasks' && <Tasks />}
            {tab === 'routine' && <RoutineTab />}
            {tab === 'calendar' && <CalendarTab />}
            {tab === 'other' && (
              <Other
                goHome={() => setTab('home')}
                restart={() => {
                  setOnboarded(false);
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* 下のタブバー */}
      <nav
        aria-label="タブ"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[430px] justify-between border-t border-line bg-card px-2.5 pt-1.5 pb-[calc(env(safe-area-inset-bottom)+12px)] shadow-[0_-2px_10px_rgb(31_41_69/0.08)]"
      >
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                // ホームにいるときに「ホーム」を押したら、開いているシートや成長画面をしまう
                if (t.id === 'home' && tab === 'home') window.dispatchEvent(new Event(HOME_TAB_EVENT));
                // ver4: その他タブ（設定の中など）にいるときに「その他」を押したら、その他の最初の画面に戻る
                if (t.id === 'other' && tab === 'other') window.dispatchEvent(new Event(OTHER_TAB_EVENT));
                setTab(t.id);
              }}
              aria-current={active ? 'page' : undefined}
              className={`relative flex h-14 w-[72px] flex-col items-center justify-center gap-[3px] text-[length:calc(10px*var(--fs))] transition-colors ${
                active ? 'font-bold text-blue' : 'text-ink2'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="tab-pill"
                  className="absolute inset-0 rounded-[30px] bg-card shadow-[0_1px_6px_rgb(0_0_0/0.1)]"
                  transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                />
              )}
              <Icon name={t.icon} className="relative size-[22px]" />
              <span className="relative">{t.label}</span>
            </button>
          );
        })}
      </nav>

      <FxLayer />

      {/* 今日のやることが全部終わったときのお祝い（ver7。どのタブでも出る） */}
      <AllDoneScreen />
    </div>
  );
}
