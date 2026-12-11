// =============================================================
// RoutineTab.tsx  ルーティンタブ
// 12/11: 習慣（＋／−）はUI案にないので作らない
//
// ルーティン（Figma「画面案 v3実験」の毎週のスケジュール）:
//   毎週くりかえすスケジュールを曜日ごとに組む。上の曜日を押すとその曜日の一覧（件数つき）
//   行は時刻つき（早い順）。行を押すと編集。点線の枠か「〇曜にルーティンを追加」で追加
//   「他の曜日からコピー」で、別の曜日の内容をこの曜日にも入れる
//   くりかえし（12/11 決定）: 毎日／毎週（1つの曜日）／カスタム（毎週 火・金 のように選ぶ）
//   達成の記録はホームの「タスク」シート（ルーティン）からと、ここ（今日の曜日だけ「できた」ボタン。12/11 決定）
//   完了のとりけしは、行を押した編集シートの「今日の完了をとりけす」から
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Icon } from '../components/icons';
import { Field, inputClass, MainButton, Segmented, Sheet, TagChip, TagPicker, TimeField } from '../components/ui';
import { CONFIG } from '../game/config';
import { timeKey, WEEKDAYS, weekdayOf } from '../game/date';
import * as Rules from '../game/rules';
import type { GameState, Routine } from '../game/types';
import { act, useGame } from '../store';

const WEEK = [1, 2, 3, 4, 5, 6, 0]; // 月曜はじまり
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

type Repeat = 'daily' | 'weekly' | 'custom';

function repeatOf(days: number[]): Repeat {
  if (days.length === 7) return 'daily';
  if (days.length === 1) return 'weekly';
  return 'custom';
}

/** 「毎日」「毎週 火曜」「毎週 火・金」 */
export function repeatLabel(days: number[]): string {
  if (days.length === 7) return '毎日';
  const sorted = WEEK.filter((d) => days.includes(d));
  if (sorted.join() === '1,2,3,4,5') return '平日';
  if (sorted.join() === '6,0') return '週末';
  if (sorted.length === 1) return `毎週 ${WEEKDAYS[sorted[0]]}曜`;
  return `毎週 ${sorted.map((d) => WEEKDAYS[d]).join('・')}`;
}

export function RoutineTab() {
  return (
    <div className="px-5 pt-[calc(env(safe-area-inset-top)+16px)]">
      <Routines />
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
  const [weekOpen, setWeekOpen] = useState(false);
  const list = routinesOn(state, wd);
  const isToday = wd === weekdayOf(today);
  const log = state.routineLog[today] ?? {};

  return (
    <>
      <h1 className="mb-3 text-[length:calc(22px*var(--fs))] font-black">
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
              <span className="text-[length:calc(17px*var(--fs))] font-black">{WEEKDAYS[d]}</span>
              <span className={`tabular text-[length:calc(11px*var(--fs))] font-bold ${on ? 'text-white/90' : 'text-ink2'}`}>{routinesOn(state, d).length}件</span>
            </button>
          );
        })}
      </div>

      <div className="relative mb-6 flex items-center justify-between">
        {/* ver3: 押しても反応しなかったので、1週間ぶんの予定をまとめて見られるボタンにした */}
        <button
          type="button"
          onClick={() => setWeekOpen(true)}
          className="flex h-8 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-xs font-bold text-ink shadow-[0_2px_6px_rgb(31_41_69/0.08)] active:scale-[0.97]"
        >
          <Icon name="routine" className="size-4 text-blue" />
          毎週
        </button>
        <button type="button" onClick={() => setCopyOpen(!copyOpen)} aria-expanded={copyOpen} className="flex items-center gap-1 text-[length:calc(13px*var(--fs))] font-bold text-blue">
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
                className="absolute top-full right-0 z-20 mt-2 w-[240px] rounded-[20px] border-[0.5px] border-line bg-card p-3 shadow-[var(--shadow-lift)]"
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
              <motion.li key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative">
                <button
                  type="button"
                  onClick={() => setEditing(r)}
                  className={`flex h-[54px] w-full items-center gap-3 rounded-full border border-line bg-card pl-5 text-left shadow-[0_2px_4px_rgb(31_41_69/0.08)] transition-colors hover:bg-bg ${
                    isToday ? 'pr-[96px]' : 'pr-5'
                  }`}
                >
                  <span className="tabular w-[46px] shrink-0 text-[length:calc(15px*var(--fs))] font-black text-blue-strong">{r.time ?? '—'}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-base leading-tight ${st ? 'text-mute line-through' : 'text-ink'}`}>{r.name}</span>
                    <span className="block text-[length:calc(11px*var(--fs))] leading-tight font-bold text-mute">{repeatLabel(r.days)}</span>
                  </span>
                  <TagChip tag={r.tag} />
                  {!isToday && st === 'done' && <Icon name="check" className="size-4 text-ok" strokeWidth={2.4} />}
                </button>
                {isToday && (
                  // ver4: 押す前は白い枠のボタン、押したら緑（はじめから緑だと「もう終わってる？」と迷うため）
                  <button
                    type="button"
                    disabled={st === 'done'}
                    onClick={(e) => act((s) => Rules.setStatus(s, { type: 'routine', id: r.id }, 'done'), e.currentTarget.getBoundingClientRect())}
                    aria-label={st === 'done' ? `「${r.name}」はできた` : `「${r.name}」をできたにする`}
                    aria-pressed={st === 'done'}
                    className={`absolute top-1/2 right-2 flex h-[38px] -translate-y-1/2 items-center gap-1 rounded-full px-3 text-xs font-bold transition-colors active:scale-[0.97] ${
                      st === 'done'
                        ? 'bg-ok text-white shadow-[0_2px_6px_rgb(46_158_85/0.35)]'
                        : 'border-2 border-line bg-card text-ink2 shadow-[0_1px_3px_rgb(31_41_69/0.08)] hover:border-ok hover:text-ok'
                    }`}
                  >
                    {st === 'done' && <Icon name="check" className="size-4" strokeWidth={2.4} />}
                    できた
                  </button>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
        {/* ver4: 1件でもあるときは、文字のない点線の枠を出さない */}
        {list.length === 0 && (
          <li>
            <button
              type="button"
              onClick={() => setEditing('new')}
              aria-label={`${WEEKDAYS[wd]}曜にルーティンを追加`}
              className="h-[54px] w-full rounded-full border-2 border-dashed border-[#c9ceda] text-sm font-bold text-mute hover:bg-bg"
            >
              まだありません。ここを押して追加
            </button>
          </li>
        )}
      </ul>

      <MainButton className="mt-8 flex w-full items-center justify-center gap-1.5" onClick={() => setEditing('new')}>
        <Icon name="plus" className="size-5" strokeWidth={2.6} />
        {WEEKDAYS[wd]}曜にルーティンを追加
      </MainButton>
      <p className="mt-3 text-center text-[length:calc(11px*var(--fs))] text-mute">今日の曜日は「できた」で記録できます（ホームの「タスク」→「ルーティン」からも）</p>

      <Sheet open={weekOpen} onClose={() => setWeekOpen(false)} title="毎週のスケジュール">
        {weekOpen && (
          <WeekOverview
            state={state}
            today={weekdayOf(today)}
            onPick={(d) => {
              setWd(d);
              setWeekOpen(false);
            }}
          />
        )}
      </Sheet>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'ルーティンを追加' : 'ルーティンを編集'}>
        {editing !== null && (
          <RoutineForm routine={editing === 'new' ? null : editing} wd={wd} doneToday={editing !== 'new' && log[editing.id] === 'done'} onDone={() => setEditing(null)} />
        )}
      </Sheet>
    </>
  );
}

/** 1週間ぶんのルーティン（曜日を押すと その曜日へ） */
function WeekOverview({ state, today, onPick }: { state: GameState; today: number; onPick: (d: number) => void }) {
  return (
    <ul className="max-h-[60vh] space-y-2 overflow-y-auto pb-2">
      {WEEK.map((d) => {
        const list = routinesOn(state, d);
        return (
          <li key={d}>
            <button
              type="button"
              onClick={() => onPick(d)}
              className={`flex w-full items-start gap-3 rounded-[18px] border px-3.5 py-2.5 text-left hover:bg-bg ${d === today ? 'border-blue-strong' : 'border-line'}`}
            >
              <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-black ${d === today ? 'bg-blue-strong text-white' : 'bg-bg text-ink'}`}>
                {WEEKDAYS[d]}
              </span>
              <span className="min-w-0 flex-1 py-1">
                {list.length ? (
                  list.map((r) => (
                    <span key={r.id} className="flex items-center gap-2 text-sm leading-snug">
                      <span className="tabular w-[42px] shrink-0 text-xs font-bold text-blue-strong">{r.time ?? '—'}</span>
                      <span className="truncate">{r.name}</span>
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-mute">なし</span>
                )}
              </span>
              <span className="tabular shrink-0 py-1 text-xs font-bold text-sub">{list.length}件</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function RoutineForm({ routine, wd, doneToday, onDone }: { routine: Routine | null; wd: number; doneToday?: boolean; onDone: () => void }) {
  const [name, setName] = useState(routine?.name ?? '');
  const [days, setDays] = useState<number[]>(routine?.days ?? [wd]);
  const [repeat, setRepeat] = useState<Repeat>(() => repeatOf(routine?.days ?? [wd]));
  // カスタムに切りかえたときに戻せるように、前に選んでいた曜日をおぼえておく
  const [lastPick, setLastPick] = useState<number[]>(routine && routine.days.length < 7 ? routine.days : [wd]);

  const changeRepeat = (r: Repeat) => {
    setRepeat(r);
    if (r === 'daily') setDays(ALL_DAYS);
    if (r === 'weekly') setDays([lastPick.includes(wd) ? wd : lastPick[0] ?? wd]);
    if (r === 'custom') setDays(lastPick); // 選んでいた曜日から足したり減らしたりする
  };
  const pickDays = (next: number[]) => {
    setDays(next);
    setLastPick(next);
  };
  const [tag, setTag] = useState(routine?.tag ?? CONFIG.TAGS[0]);
  const [time, setTime] = useState(routine?.time ?? '');

  const toggle = (d: number) => {
    if (repeat === 'weekly') return pickDays([d]);
    pickDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort());
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !days.length) return;
        const input = { name: name.trim(), days, tag, time: time || null };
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
      <Field label="くりかえし">
        <Segmented
          id="routine-repeat"
          value={repeat}
          onChange={changeRepeat}
          options={[
            { value: 'daily', label: '毎日' },
            { value: 'weekly', label: '毎週' },
            { value: 'custom', label: 'カスタム' },
          ]}
        />
        {repeat !== 'daily' && (
          <>
            <p className="text-xs text-sub">{repeat === 'weekly' ? '何曜日にやる？' : 'やる曜日を ぜんぶ えらんでね'}</p>
            <div className="flex justify-between gap-1" role={repeat === 'weekly' ? 'radiogroup' : 'group'}>
              {WEEK.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggle(d)}
                  role={repeat === 'weekly' ? 'radio' : undefined}
                  aria-checked={repeat === 'weekly' ? days.includes(d) : undefined}
                  aria-pressed={repeat === 'custom' ? days.includes(d) : undefined}
                  aria-label={`${WEEKDAYS[d]}曜日`}
                  className={`grid size-10 place-items-center rounded-full text-sm font-black transition-colors ${
                    days.includes(d) ? 'bg-blue-strong text-white' : 'bg-bg text-ink2'
                  }`}
                >
                  {WEEKDAYS[d]}
                </button>
              ))}
            </div>
            {repeat === 'custom' && (
              <div className="flex gap-2 text-xs">
                <button type="button" className="rounded-full bg-bg px-3 py-1 font-bold text-ink2" onClick={() => pickDays([1, 2, 3, 4, 5])}>
                  平日
                </button>
                <button type="button" className="rounded-full bg-bg px-3 py-1 font-bold text-ink2" onClick={() => pickDays([0, 6])}>
                  週末
                </button>
              </div>
            )}
          </>
        )}
        <p className="rounded-xl bg-blue-light px-3 py-2 text-sm font-bold text-blue-strong" aria-live="polite">
          {days.length ? `${repeatLabel(days)} くりかえす` : '曜日をえらんでね'}
        </p>
      </Field>
      <TimeField value={time} onChange={setTime} />
      <MainButton type="submit" className="w-full" disabled={!name.trim() || !days.length}>
        {routine ? '保存する' : '追加する'}
      </MainButton>
      {routine && doneToday && (
        <button
          type="button"
          onClick={() => {
            act((s) => Rules.setStatus(s, { type: 'routine', id: routine.id }, 'todo', undefined, true));
            onDone();
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-full border border-line py-2.5 text-sm font-bold text-ink2"
        >
          <Icon name="back" className="size-4" />
          今日の完了をとりけす（もらったBPも返す）
        </button>
      )}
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
