// =============================================================
// RoutineTab.tsx  ルーティン＋習慣タブ
// 上で「ルーティン｜習慣」を切り替える
//
// ルーティン: 曜日ごとに決まってやること。登録した曜日のホームに自動で並ぶ
//   今日の曜日を大きく、前後1日を半透明で見せる。左右にスワイプで曜日を移動
//   この画面では閲覧と達成／できなかっただけ。追加・編集は各曜日の⚙から
// 習慣: いい習慣は＋、やめたい習慣は−（−は記録だけ。キャラは責めない）
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { ItemRow } from '../components/ItemRow';
import { Choice, Empty, Field, inputClass, MainButton, PageTitle, Sheet, SizePicker, TagDot, TagPicker } from '../components/ui';
import { CONFIG } from '../game/config';
import { addDays, WEEKDAYS, weekdayOf } from '../game/date';
import * as Rules from '../game/rules';
import type { GameState, Routine } from '../game/types';
import { act, useGame } from '../store';

type Mode = 'routine' | 'habit';

export function RoutineTab() {
  const [mode, setMode] = useState<Mode>('routine');
  return (
    <div className="space-y-4">
      <PageTitle>{mode === 'routine' ? 'ルーティン' : '習慣'}</PageTitle>
      <div className="relative grid grid-cols-2 rounded-full bg-card p-1 shadow-[var(--shadow-soft)]">
        {(['routine', 'habit'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`relative rounded-full py-2 font-black transition-colors ${mode === m ? 'text-white' : 'text-sub'}`}
          >
            {mode === m && (
              <motion.span
                layoutId="routine-mode"
                className={`absolute inset-0 rounded-full ${m === 'routine' ? 'bg-main' : 'bg-lavender'}`}
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative">{m === 'routine' ? 'ルーティン' : '習慣'}</span>
          </button>
        ))}
      </div>
      {mode === 'routine' ? <Routines /> : <Habits />}
    </div>
  );
}

// ---------- ルーティン ----------

function Routines() {
  const state = useGame();
  const today = Rules.today(state);
  const todayWd = weekdayOf(today);
  const [offset, setOffset] = useState(0); // 今日から何日ずらして見ているか（-3〜+3）
  const [dir, setDir] = useState(0);
  const [editDay, setEditDay] = useState<number | null>(null);

  const go = (d: number) => {
    const next = Math.max(-3, Math.min(3, offset + d));
    if (next === offset) return;
    setDir(d);
    setOffset(next);
  };
  const wd = (todayWd + offset + 7) % 7;

  return (
    <>
      <div className="relative flex items-stretch justify-center gap-2">
        <SideDay state={state} wd={(wd + 6) % 7} onClick={() => go(-1)} disabled={offset <= -3} />
        <div className="relative min-w-0 flex-[3]">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div
              key={offset}
              custom={dir}
              variants={{
                enter: (d: number) => ({ x: d * 60, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: d * -60, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.3}
              dragDirectionLock
              onDragEnd={(_, info) => {
                if (info.offset.x < -60) go(1);
                else if (info.offset.x > 60) go(-1);
              }}
              className="touch-pan-y"
            >
              <DayCard
                state={state}
                wd={wd}
                isToday={offset === 0}
                dateStr={addDays(today, offset)}
                onEdit={() => setEditDay(wd)}
              />
            </motion.div>
          </AnimatePresence>
        </div>
        <SideDay state={state} wd={(wd + 1) % 7} onClick={() => go(1)} disabled={offset >= 3} />
      </div>
      {offset !== 0 && (
        <button type="button" onClick={() => go(-offset)} className="mx-auto block rounded-full bg-card px-4 py-1.5 text-sm font-bold shadow-[var(--shadow-soft)]">
          今日にもどる
        </button>
      )}

      <Sheet open={editDay !== null} onClose={() => setEditDay(null)} title={`${WEEKDAYS[editDay ?? 0]}曜日のルーティン`}>
        {editDay !== null && <RoutineEditor wd={editDay} />}
      </Sheet>
    </>
  );
}

function routinesOn(state: GameState, wd: number) {
  return state.routines.filter((r) => r.days.includes(wd));
}

function SideDay({ state, wd, onClick, disabled }: { state: GameState; wd: number; onClick: () => void; disabled: boolean }) {
  const list = routinesOn(state, wd);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`${WEEKDAYS[wd]}曜日を見る`}
      className="flex w-12 flex-col items-center gap-2 rounded-3xl bg-card py-4 opacity-50 transition-opacity hover:opacity-80 disabled:invisible"
    >
      <span className="text-lg font-black">{WEEKDAYS[wd]}</span>
      <span className="tabular text-xs text-sub">{list.length}件</span>
      <span className="mt-auto flex flex-col gap-1">
        {list.slice(0, 5).map((r) => (
          <TagDot key={r.id} tag={r.tag} />
        ))}
      </span>
    </button>
  );
}

function DayCard({
  state,
  wd,
  isToday,
  dateStr,
  onEdit,
}: {
  state: GameState;
  wd: number;
  isToday: boolean;
  dateStr: string;
  onEdit: () => void;
}) {
  const list = routinesOn(state, wd);
  const log = state.routineLog[dateStr] ?? {};
  return (
    <section className="rounded-3xl bg-card p-4 shadow-[var(--shadow-soft)]">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-2xl font-black">{WEEKDAYS[wd]}曜日</span>
        {isToday && <span className="rounded-full bg-main-light px-2 py-0.5 text-xs font-black text-main-dark">今日</span>}
        <button
          type="button"
          onClick={onEdit}
          aria-label={`${WEEKDAYS[wd]}曜日のルーティンを編集`}
          className="ml-auto grid size-9 place-items-center rounded-full bg-bg text-lg hover:bg-line"
        >
          ⚙
        </button>
      </div>
      {list.length ? (
        <ul className="space-y-2">
          {list.map((r) => (
            <li key={r.id}>
              <ItemRow
                name={r.name}
                tag={r.tag}
                size={r.size}
                status={isToday ? (log[r.id] ?? 'todo') : 'todo'}
                meta={`${r.tag}・${dayLabel(r.days)}`}
                onStatus={isToday ? (next, rect) => act((s) => Rules.setStatus(s, { type: 'routine', id: r.id }, next), rect) : undefined}
              />
            </li>
          ))}
        </ul>
      ) : (
        <Empty>この曜日のルーティンはありません。⚙ から追加</Empty>
      )}
      {!isToday && list.length > 0 && <p className="mt-2 text-center text-xs text-sub">記録できるのは今日の分だけ</p>}
    </section>
  );
}

function dayLabel(days: number[]) {
  if (days.length === 7) return '毎日';
  if (days.join() === '1,2,3,4,5') return '平日';
  if (days.join() === '0,6') return '土日';
  return [...days].sort().map((d) => WEEKDAYS[d]).join('・');
}

function RoutineEditor({ wd }: { wd: number }) {
  const state = useGame();
  const [editing, setEditing] = useState<Routine | 'new' | null>(null);
  const list = routinesOn(state, wd);

  if (editing) {
    return <RoutineForm routine={editing === 'new' ? null : editing} wd={wd} onDone={() => setEditing(null)} />;
  }
  return (
    <div className="space-y-3">
      {list.length ? (
        <ul className="space-y-2">
          {list.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setEditing(r)}
                className="flex w-full items-center gap-3 rounded-2xl bg-bg px-4 py-3 text-left hover:bg-line"
              >
                <TagDot tag={r.tag} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{r.name}</span>
                  <span className="text-xs text-sub">
                    {dayLabel(r.days)}・驚き{CONFIG.SIZE_LABEL[r.size]}
                  </span>
                </span>
                <span className="text-sub">✎</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>まだありません</Empty>
      )}
      <MainButton className="w-full" onClick={() => setEditing('new')}>
        ＋ ルーティンを追加
      </MainButton>
    </div>
  );
}

function RoutineForm({ routine, wd, onDone }: { routine: Routine | null; wd: number; onDone: () => void }) {
  const [name, setName] = useState(routine?.name ?? '');
  const [days, setDays] = useState<number[]>(routine?.days ?? [wd]);
  const [tag, setTag] = useState(routine?.tag ?? CONFIG.TAGS[0]);
  const [size, setSize] = useState(routine?.size ?? 's');

  const toggle = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !days.length) return;
        const input = { name: name.trim(), days, tag, size };
        act((s) => {
          if (routine) Rules.updateRoutine(s, routine.id, input);
          else Rules.addRoutine(s, input);
        });
        onDone();
      }}
    >
      <Field label="なまえ">
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="例: 歯みがき" maxLength={40} autoFocus required />
      </Field>
      <Field label="やる曜日">
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => toggle(d)}
              aria-pressed={days.includes(d)}
              className={`grid size-10 place-items-center rounded-full font-black transition-colors ${
                days.includes(d) ? 'bg-main text-white' : 'bg-bg text-sub'
              }`}
            >
              {WEEKDAYS[d]}
            </button>
          ))}
        </div>
        <div className="flex gap-2 pt-1 text-xs">
          <button type="button" className="rounded-full bg-bg px-3 py-1 font-bold" onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])}>
            毎日
          </button>
          <button type="button" className="rounded-full bg-bg px-3 py-1 font-bold" onClick={() => setDays([1, 2, 3, 4, 5])}>
            平日
          </button>
        </div>
      </Field>
      <Field label="タグ">
        <TagPicker value={tag} onChange={setTag} />
      </Field>
      <Field label="驚きレベル">
        <SizePicker value={size} onChange={setSize} />
      </Field>
      <div className="flex gap-2 pt-2">
        <MainButton tone="sub" onClick={onDone}>
          もどる
        </MainButton>
        {routine && (
          <MainButton
            tone="danger"
            onClick={() => {
              if (!confirm(`「${routine.name}」を削除しますか？`)) return;
              act((s) => Rules.deleteRoutine(s, routine.id));
              onDone();
            }}
          >
            削除
          </MainButton>
        )}
        <MainButton type="submit" className="flex-1" disabled={!name.trim() || !days.length}>
          {routine ? '保存' : '追加'}
        </MainButton>
      </div>
    </form>
  );
}

// ---------- 習慣 ----------

function Habits() {
  const state = useGame();
  const today = Rules.today(state);
  const log = state.habitLog[today] ?? {};
  const [adding, setAdding] = useState(false);

  return (
    <>
      <p className="text-sm text-sub">
        いい習慣は「＋」（1回 +{CONFIG.HABIT_PLUS_BP}BP）、やめたい習慣は「−」を押して記録。−を押してもキャラは責めません。
      </p>
      {state.habits.length ? (
        <ul className="space-y-2">
          {state.habits.map((h) => {
            const rec = log[h.id] ?? { plus: 0, minus: 0 };
            const good = h.type === 'good';
            return (
              <li key={h.id} className="flex items-center gap-3 rounded-2xl bg-card px-3 py-3 shadow-[var(--shadow-soft)]">
                <button
                  type="button"
                  aria-label={`「${h.name}」を${good ? '＋' : '−'}1`}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    act((s) => Rules.countHabit(s, h.id, good ? 'plus' : 'minus'), rect);
                  }}
                  className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl font-black text-white transition-transform active:scale-90 ${
                    good ? 'bg-lavender' : 'bg-sub'
                  }`}
                >
                  {good ? '＋' : '−'}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{h.name}</div>
                  <div className="text-xs text-sub">{good ? 'いい習慣' : 'やめたい習慣'}</div>
                </div>
                <motion.span
                  key={good ? rec.plus : rec.minus}
                  initial={{ scale: 1.4 }}
                  animate={{ scale: 1 }}
                  className="tabular text-xl font-black"
                >
                  {good ? rec.plus : rec.minus}
                  <span className="text-xs text-sub">回</span>
                </motion.span>
                <button
                  type="button"
                  aria-label={`「${h.name}」を削除`}
                  onClick={() => confirm(`「${h.name}」を削除しますか？`) && act((s) => Rules.deleteHabit(s, h.id))}
                  className="grid size-8 place-items-center rounded-full text-sm text-sub hover:bg-bg"
                >
                  ✕
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>習慣はまだありません</Empty>
      )}
      <MainButton className="w-full !bg-lavender !shadow-[0_4px_0_#7c6cd0]" onClick={() => setAdding(true)}>
        ＋ 習慣を追加
      </MainButton>
      <Sheet open={adding} onClose={() => setAdding(false)} title="習慣を追加">
        {adding && <HabitForm onDone={() => setAdding(false)} />}
      </Sheet>
    </>
  );
}

function HabitForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [type, setType] = useState<'good' | 'bad'>('good');
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        act((s) => {
          Rules.addHabit(s, { name: name.trim(), type });
        });
        onDone();
      }}
    >
      <Field label="なまえ">
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="例: 水を飲む／夜ふかし" maxLength={40} autoFocus required />
      </Field>
      <Field label="種類">
        <Choice
          options={['good', 'bad'] as const}
          value={type}
          onChange={setType}
          render={(t) => (t === 'good' ? '＋ いい習慣' : '− やめたい習慣')}
        />
      </Field>
      <MainButton type="submit" className="w-full" disabled={!name.trim()}>
        追加
      </MainButton>
    </form>
  );
}
