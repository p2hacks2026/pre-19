// =============================================================
// RoutineTab.tsx  ルーティン＋習慣タブ
// 上で「ルーティン｜習慣」を切り替える
//
// ルーティン（Figma「画面案 v3実験」の毎週のスケジュール）:
//   毎週くりかえすスケジュールを曜日ごとに組む。上の曜日を押すとその曜日の一覧（件数つき）
//   行は時刻つき（早い順）。行を押すと編集。点線の枠か「〇曜にルーティンを追加」で追加
//   「他の曜日からコピー」で、別の曜日の内容をこの曜日にも入れる
//   達成の記録はホームの「タスク」シート（ルーティン）から
// 習慣: いい習慣は＋、やめたい習慣は−（−は記録だけ。キャラは責めない）
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Icon } from '../components/icons';
import { Choice, Empty, Field, inputClass, MainButton, Segmented, Sheet, SizePicker, TagChip, TagPicker, TimeField } from '../components/ui';
import { CONFIG } from '../game/config';
import { timeKey, WEEKDAYS, weekdayOf } from '../game/date';
import * as Rules from '../game/rules';
import type { GameState, Routine } from '../game/types';
import { act, useGame } from '../store';

type Mode = 'routine' | 'habit';
const WEEK = [1, 2, 3, 4, 5, 6, 0]; // 月曜はじまり

export function RoutineTab() {
  const [mode, setMode] = useState<Mode>('routine');
  return (
    <div className="px-5 pt-[calc(env(safe-area-inset-top)+16px)]">
      <div className="mb-5">
        <Segmented
          id="routine-mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'routine', label: 'ルーティン' },
            { value: 'habit', label: '習慣' },
          ]}
        />
      </div>
      {mode === 'routine' ? <Routines /> : <Habits />}
    </div>
  );
}

// ---------- ルーティン ----------

function routinesOn(state: GameState, wd: number) {
  return state.routines.filter((r) => r.days.includes(wd)).sort((a, b) => timeKey(a.time).localeCompare(timeKey(b.time)));
}

function Routines() {
  const state = useGame();
  const today = Rules.today(state);
  const [wd, setWd] = useState(() => weekdayOf(today));
  const [editing, setEditing] = useState<Routine | 'new' | null>(null);
  const [copyOpen, setCopyOpen] = useState(false);
  const list = routinesOn(state, wd);
  const isToday = wd === weekdayOf(today);
  const log = state.routineLog[today] ?? {};

  return (
    <>
      <h1 className="mb-3 text-[22px] font-black">
        {WEEKDAYS[wd]}曜日 <span className="text-base font-bold text-ink2">・{list.length}件</span>
      </h1>

      {/* 曜日 */}
      <div className="mb-5 flex justify-between gap-1.5" role="tablist" aria-label="曜日">
        {WEEK.map((d) => {
          const on = d === wd;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setWd(d)}
              className={`flex h-[62px] flex-1 flex-col items-center justify-center rounded-2xl border transition-colors ${
                on ? 'border-blue-strong bg-blue-strong text-white shadow-[0_4px_10px_rgb(10_94_217/0.3)]' : 'border-line bg-card text-ink shadow-[0_2px_6px_rgb(31_41_69/0.08)]'
              }`}
            >
              <span className="text-[17px] font-black">{WEEKDAYS[d]}</span>
              <span className={`tabular text-[11px] font-bold ${on ? 'text-white/90' : 'text-ink2'}`}>{routinesOn(state, d).length}件</span>
            </button>
          );
        })}
      </div>

      <div className="relative mb-6 flex items-center justify-between">
        <span className="flex h-8 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-xs font-bold text-ink shadow-[0_2px_6px_rgb(31_41_69/0.08)]">
          <Icon name="routine" className="size-4 text-blue" />
          毎週
        </span>
        <button type="button" onClick={() => setCopyOpen(!copyOpen)} aria-expanded={copyOpen} className="flex items-center gap-1 text-[13px] font-bold text-blue">
          <Icon name="copy" className="size-4" />
          他の曜日からコピー
        </button>
        <AnimatePresence>
          {copyOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setCopyOpen(false)} />
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute top-full right-0 z-20 mt-2 w-[240px] rounded-[20px] border-[0.5px] border-[#e3e5ed] bg-card p-3 shadow-[var(--shadow-lift)]"
              >
                <p className="mb-2 text-xs font-bold text-sub">どの曜日のルーティンを{WEEKDAYS[wd]}曜にも入れる？</p>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK.filter((d) => d !== wd).map((d) => {
                    const n = routinesOn(state, d).filter((r) => !r.days.includes(wd)).length;
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={n === 0}
                        onClick={() => {
                          act((s) => {
                            for (const r of s.routines) if (r.days.includes(d) && !r.days.includes(wd)) r.days = [...r.days, wd].sort();
                          });
                          setCopyOpen(false);
                        }}
                        className="rounded-full bg-bg px-3 py-1.5 text-sm font-bold disabled:opacity-35"
                      >
                        {WEEKDAYS[d]} <span className="text-xs text-mute">{n}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      <ul className="space-y-3">
        <AnimatePresence initial={false}>
          {list.map((r) => {
            const st = isToday ? log[r.id] : undefined;
            return (
              <motion.li key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <button
                  type="button"
                  onClick={() => setEditing(r)}
                  className="flex h-[54px] w-full items-center gap-3 rounded-full border border-line bg-card px-5 text-left shadow-[0_2px_4px_rgb(31_41_69/0.08)] transition-colors hover:bg-[#fafbfd]"
                >
                  <span className="tabular w-[46px] shrink-0 text-[15px] font-black text-blue-strong">{r.time ?? '—'}</span>
                  <span className={`min-w-0 flex-1 truncate text-base ${st ? 'text-mute line-through' : 'text-ink'}`}>{r.name}</span>
                  <TagChip tag={r.tag} />
                  {st === 'done' && <Icon name="check" className="size-4 text-ok" strokeWidth={2.4} />}
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
        <li>
          <button
            type="button"
            onClick={() => setEditing('new')}
            aria-label={`${WEEKDAYS[wd]}曜にルーティンを追加`}
            className="h-[54px] w-full rounded-full border-2 border-dashed border-[#c9ceda] text-sm font-bold text-mute hover:bg-bg"
          >
            {list.length ? '' : 'まだありません。ここを押して追加'}
          </button>
        </li>
      </ul>

      <MainButton className="mt-8 flex w-full items-center justify-center gap-1.5" onClick={() => setEditing('new')}>
        <Icon name="plus" className="size-5" strokeWidth={2.6} />
        {WEEKDAYS[wd]}曜にルーティンを追加
      </MainButton>
      <p className="mt-3 text-center text-[11px] text-mute">終わったかどうかは、ホームの「タスク」→「ルーティン」で記録</p>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'ルーティンを追加' : 'ルーティンを編集'}>
        {editing !== null && <RoutineForm routine={editing === 'new' ? null : editing} wd={wd} onDone={() => setEditing(null)} />}
      </Sheet>
    </>
  );
}

function RoutineForm({ routine, wd, onDone }: { routine: Routine | null; wd: number; onDone: () => void }) {
  const [name, setName] = useState(routine?.name ?? '');
  const [days, setDays] = useState<number[]>(routine?.days ?? [wd]);
  const [tag, setTag] = useState(routine?.tag ?? CONFIG.TAGS[0]);
  const [size, setSize] = useState(routine?.size ?? 's');
  const [time, setTime] = useState(routine?.time ?? '');

  const toggle = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort()));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !days.length) return;
        const input = { name: name.trim(), days, tag, size, time: time || null };
        act((s) => {
          if (routine) Rules.updateRoutine(s, routine.id, input);
          else Rules.addRoutine(s, input);
        });
        onDone();
      }}
    >
      <Field label="内容">
        <input
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例：朝のストレッチ"
          maxLength={40}
          autoFocus={!routine}
          required
        />
      </Field>
      <Field label="タグ（テンプレ）">
        <TagPicker value={tag} onChange={setTag} />
      </Field>
      <Field label="くりかえす曜日">
        <div className="flex justify-between gap-1">
          {WEEK.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => toggle(d)}
              aria-pressed={days.includes(d)}
              className={`grid size-10 place-items-center rounded-full text-sm font-black transition-colors ${
                days.includes(d) ? 'bg-ink text-white' : 'bg-bg text-ink2'
              }`}
            >
              {WEEKDAYS[d]}
            </button>
          ))}
        </div>
        <div className="flex gap-2 text-xs">
          <button type="button" className="rounded-full bg-bg px-3 py-1 font-bold text-ink2" onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])}>
            毎日
          </button>
          <button type="button" className="rounded-full bg-bg px-3 py-1 font-bold text-ink2" onClick={() => setDays([1, 2, 3, 4, 5])}>
            平日
          </button>
        </div>
        <TimeField value={time} onChange={setTime} />
      </Field>
      <Field label="驚きレベル">
        <SizePicker value={size} onChange={setSize} />
      </Field>
      <MainButton type="submit" className="w-full" disabled={!name.trim() || !days.length}>
        {routine ? '保存する' : '追加する'}
      </MainButton>
      {routine && (
        <button
          type="button"
          onClick={() => {
            act((s) => Rules.deleteRoutine(s, routine.id));
            onDone();
          }}
          className="flex items-center gap-1.5 text-sm font-bold text-[#a3485a]"
        >
          <Icon name="trash" className="size-4" />
          このルーティンを削除
        </button>
      )}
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
      <h1 className="mb-1 text-[22px] font-black">習慣</h1>
      <p className="mb-4 text-sm text-sub">
        いい習慣は「＋」（1回 +{CONFIG.HABIT_PLUS_BP}BP）、やめたい習慣は「−」で記録。−を押してもキャラは責めません。
      </p>
      {state.habits.length ? (
        <ul className="space-y-2.5">
          {state.habits.map((h) => {
            const rec = log[h.id] ?? { plus: 0, minus: 0 };
            const good = h.type === 'good';
            return (
              <li key={h.id} className="flex items-center gap-3 rounded-[32px] border border-line bg-card py-2.5 pr-3 pl-2.5 shadow-[0_2px_4px_rgb(31_41_69/0.08)]">
                <button
                  type="button"
                  aria-label={`「${h.name}」を${good ? '＋' : '−'}1`}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    act((s) => Rules.countHabit(s, h.id, good ? 'plus' : 'minus'), rect);
                  }}
                  className={`grid size-11 shrink-0 place-items-center rounded-full text-2xl font-black transition-transform active:scale-90 ${
                    good ? 'bg-lime text-ink' : 'bg-line2 text-ink2'
                  }`}
                >
                  {good ? '＋' : '−'}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-bold">{h.name}</div>
                  <div className="text-[11px] text-mute">{good ? 'いい習慣' : 'やめたい習慣'}・今日</div>
                </div>
                <motion.span key={good ? rec.plus : rec.minus} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="tabular text-xl font-black">
                  {good ? rec.plus : rec.minus}
                  <span className="text-xs text-sub">回</span>
                </motion.span>
                <button
                  type="button"
                  aria-label={`「${h.name}」を削除`}
                  onClick={() => confirm(`「${h.name}」を削除しますか？`) && act((s) => Rules.deleteHabit(s, h.id))}
                  className="grid size-8 place-items-center rounded-full text-mute hover:bg-bg"
                >
                  <Icon name="x" className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>習慣はまだありません</Empty>
      )}
      <MainButton className="mt-6 flex w-full items-center justify-center gap-1.5" onClick={() => setAdding(true)}>
        <Icon name="plus" className="size-5" strokeWidth={2.6} />
        習慣を追加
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
      <Field label="内容">
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="例：水を飲む／夜ふかし" maxLength={40} autoFocus required />
      </Field>
      <Field label="種類">
        <Choice options={['good', 'bad'] as const} value={type} onChange={setType} render={(t) => (t === 'good' ? '＋ いい習慣' : '− やめたい習慣')} />
      </Field>
      <MainButton type="submit" className="w-full" disabled={!name.trim()}>
        追加する
      </MainButton>
    </form>
  );
}
