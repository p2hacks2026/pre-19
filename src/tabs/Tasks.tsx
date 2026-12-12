// =============================================================
// Tasks.tsx  タスクタブ（Figma「画面案 v3実験」のタスク一覧・追加・編集シート）
// 1回だけのTodo（毎週などの繰り返しはルーティンへ）
//   上に「タスク」と残り件数、右上に「並べ替え」（今日まで／全て／期限なし／終わった）
//   タグは一列に並べて、増えたら横にスライド
//   期限ごとにグループ分けして、今日やるものが一番上
//   行を押すと、長い名前の全文とメモを見られる（ver6）
//   ver6: 優先度（★1〜3）とメモを付けられる。「並べ替え」で 期限順／優先度順、★での絞り込みもできる
//   行の「…」で「編集する」「削除する」（完了したものは「完了をとりけす」も）。右下の＋で追加シート
//   12/11 決定: 期限切れ（前の日に できなかった）は消さずに白黒で残す。あとで完了すると 好感度だけ上がる
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { Icon } from '../components/icons';
import { ItemRow } from '../components/ItemRow';
import { Choice, Empty, Fab, Field, GrowInput, inputClass, MainButton, Menu, MenuItem, Sheet, Stars, TagChip, TagPicker, TimeField } from '../components/ui';
import { CONFIG } from '../game/config';
import { addDays, daysBetween, formatDate, parseDate, WEEKDAYS } from '../game/date';
import * as Rules from '../game/rules';
import type { Task } from '../game/types';
import { act, useGame } from '../store';

type Sort = '期限順' | '優先度順';
type Star = 0 | 1 | 2 | 3; // 絞り込みの★（0 = 全て）
const starText = (n: number) => '★'.repeat(n);

type Show = '今日まで' | '全て' | '期限なし' | '終わった';
const SHOWS: Show[] = ['全て', '今日まで', '期限なし', '終わった'];

export function Tasks() {
  const state = useGame();
  const today = Rules.today(state);
  const [tag, setTag] = useState<string>('全てのタグ');
  const [show, setShow] = useState<Show>('全て');
  const [sort, setSort] = useState<Sort>('期限順');
  const [star, setStar] = useState<Star>(0);
  const [viewing, setViewing] = useState<string | null>(null); // 行を押して開いたタスクの id
  const [sortOpen, setSortOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [editing, setEditing] = useState<Task | 'new' | null>(null);

  // 今日より前に終わったものは「終わった」でだけ見せる（期限切れでまだのものは残す）
  const finishedBefore = (t: Task) => t.status === 'done' && t.doneDate! < today;
  const isLate = (t: Task) => t.status === 'failed' && t.failedDate! < today;

  let list = state.tasks.filter((t) => tag === '全てのタグ' || t.tag === tag);
  if (show === '終わった') list = list.filter((t) => t.status === 'done' || (t.status === 'failed' && !isLate(t)));
  else list = list.filter((t) => !finishedBefore(t));
  if (show === '今日まで') list = list.filter((t) => t.due && t.due <= today);
  if (show === '期限なし') list = list.filter((t) => !t.due);

  if (star) list = list.filter((t) => t.priority === star);
  const filtering = star > 0 || tag !== '全てのタグ' || show !== '全て';
  const viewingTask = state.tasks.find((t) => t.id === viewing);

  const left = state.tasks.filter((t) => t.status === 'todo').length;
  const groups = sort === '優先度順' ? groupByPriority(list) : groupByDue(list, today, show === '終わった');
  // 選んでいるものを「並べ替え」ボタンに出す
  const picked = [sort !== '期限順' && sort, show !== '全て' && show, star > 0 && starText(star)].filter(Boolean).join('・');
  const tags = ['全てのタグ', ...CONFIG.TAGS];

  return (
    <div className="px-5 pt-[calc(env(safe-area-inset-top)+20px)]">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-[length:calc(26px*var(--fs))] font-black">
          タスク <span className="text-sm font-bold text-mute">残り{left}件</span>
        </h1>
        <div className="relative">
          <button
            type="button"
            onClick={() => setSortOpen(!sortOpen)}
            aria-expanded={sortOpen}
            className="flex h-[30px] items-center gap-1 rounded-full border border-line bg-card pr-3.5 pl-3 text-xs font-bold text-blue shadow-[var(--shadow-soft)]"
          >
            <Icon name="sort" className="size-4" />
            {picked || '並べ替え'}
          </button>
          <AnimatePresence>
            {sortOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setSortOpen(false)} />
                <Menu className="right-0 w-[296px]">
                  <div className="space-y-3.5 p-2.5">
                    <Field label="並べ替え">
                      <Choice label="並べ替え" options={['期限順', '優先度順'] as const} value={sort} onChange={setSort} />
                    </Field>
                    <Field label="絞り込み">
                      <Choice label="絞り込み" options={SHOWS} value={show} onChange={setShow} />
                    </Field>
                    <Field label="優先度で絞り込み">
                      <Choice label="優先度で絞り込み" options={[0, 3, 2, 1] as Star[]} value={star} onChange={setStar} render={(n) => (n ? starText(n) : '全て')} />
                    </Field>
                  </div>
                </Menu>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* タグ（横にスライド） */}
      <div className="no-scrollbar -mx-5 mb-4 flex gap-1.5 overflow-x-auto px-5 pb-1">
        {tags.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTag(t)}
            aria-pressed={tag === t}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
              tag === t ? 'bg-blue-strong text-white' : 'bg-card text-ink2 hover:bg-bg'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {groups.length ? (
        <div className="space-y-2">
          {groups.map((g) => (
            <section key={g.key} className="space-y-2">
              <h2 className="flex items-baseline gap-1.5 pt-1">
                <span className={`text-[length:calc(13px*var(--fs))] font-black ${g.late ? 'text-ng' : 'text-ink2'}`}>{g.label}</span>
                <span className="text-xs text-mute">{g.key === 'today' ? `残り${g.left}件` : `${g.tasks.length}件`}</span>
              </h2>
              <motion.ul layout className="space-y-2">
                <AnimatePresence initial={false}>
                  {g.tasks.map((t) => (
                    <motion.li
                      key={t.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      className="relative"
                    >
                      <ItemRow
                        name={t.name}
                        tag={t.tag}
                        status={t.status}
                        meta={isLate(t) ? `期限切れ・完了すると ♥+${CONFIG.AFFECTION_LATE}` : dueText(t, today)}
                        late={isLate(t)}
                        priority={t.priority}
                        hasMemo={!!t.memo}
                        onOpen={() => setViewing(t.id)}
                        onStatus={(next, rect) => act((s) => Rules.setStatus(s, { type: 'task', id: t.id }, next), rect)}
                        trailing={
                          <button
                            type="button"
                            onClick={() => setMenuFor(menuFor === t.id ? null : t.id)}
                            aria-label={`「${t.name}」のメニュー`}
                            aria-expanded={menuFor === t.id}
                            className={`-mr-1 grid size-8 shrink-0 place-items-center rounded-full text-sub ${menuFor === t.id ? 'bg-bg' : 'hover:bg-bg'}`}
                          >
                            <Icon name="more" className="size-5" />
                          </button>
                        }
                      />
                      <AnimatePresence>
                        {menuFor === t.id && (
                          <>
                            <div className="fixed inset-0 z-10" onClick={() => setMenuFor(null)} />
                            <Menu className="right-2 top-[calc(100%-10px)]">
                              {t.status === 'done' && t.doneDate === today && (
                                <MenuItem
                                  icon="back"
                                  onClick={() => {
                                    setMenuFor(null);
                                    act((s) => Rules.setStatus(s, { type: 'task', id: t.id }, 'todo', undefined, true));
                                  }}
                                >
                                  完了を取り消す
                                </MenuItem>
                              )}
                              <MenuItem
                                icon="pencil"
                                onClick={() => {
                                  setMenuFor(null);
                                  setEditing(t);
                                }}
                              >
                                編集する
                              </MenuItem>
                              <div className="mx-3.5 h-px bg-line" />
                              <MenuItem
                                icon="trash"
                                danger
                                onClick={() => {
                                  setMenuFor(null);
                                  act((s) => Rules.deleteTask(s, t.id));
                                }}
                              >
                                削除する
                              </MenuItem>
                            </Menu>
                          </>
                        )}
                      </AnimatePresence>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </motion.ul>
            </section>
          ))}
          <p className="pt-2 text-center text-[length:calc(11px*var(--fs))] text-mute">右にスワイプで完了・左でできなかった・押すと詳しく見られる</p>
        </div>
      ) : (
        <Empty>{show === '終わった' ? '終わったタスクはまだありません' : filtering ? '当てはまるタスクはありません' : 'やることはありません。右下の ＋ から追加しよう'}</Empty>
      )}

      <Fab label="タスクを追加" onClick={() => setEditing('new')} />

      <Sheet open={!!viewingTask} onClose={() => setViewing(null)} title="タスクの内容">
        {viewingTask && (
          <TaskDetail
            task={viewingTask}
            today={today}
            onEdit={() => {
              setViewing(null);
              setEditing(viewingTask);
            }}
          />
        )}
      </Sheet>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'タスクを追加' : 'タスクを編集'}>
        {editing !== null && <TaskForm task={editing === 'new' ? null : editing} today={today} onDone={() => setEditing(null)} />}
      </Sheet>
    </div>
  );
}

/** 行を押したときに出す中身: 名前の全文・タグ・期限など（ホームのルーティンもこれ。ver6） */
export function ItemDetail({ name, tag, meta, priority = 0, children }: { name: string; tag: string; meta: string; priority?: number; children?: ReactNode }) {
  return (
    <div className="space-y-4">
      <p className="text-[length:calc(18px*var(--fs))] leading-snug font-bold break-words text-ink">{name}</p>
      <div className="flex flex-wrap items-center gap-2.5 text-[length:calc(13px*var(--fs))] text-sub">
        <TagChip tag={tag} />
        <Stars n={priority} className="!text-[length:calc(15px*var(--fs))]" />
        <span className="flex items-center gap-1">
          <Icon name="clock" className="size-3.5" />
          {meta}
        </span>
      </div>
      {children}
    </div>
  );
}

/** タスクの全文とメモ（タスクタブ・ホームで行を押したとき。ver6） */
export function TaskDetail({ task, today, onEdit }: { task: Task; today: string; onEdit: () => void }) {
  return (
    <ItemDetail name={task.name} tag={task.tag} meta={dueText(task, today)} priority={task.priority}>
      <Field label="メモ">
        <p className={`rounded-2xl bg-bg px-4 py-3 text-[length:calc(15px*var(--fs))] leading-relaxed break-words whitespace-pre-wrap ${task.memo ? 'text-ink' : 'text-mute'}`}>
          {task.memo || 'メモはありません'}
        </p>
      </Field>
      <MainButton tone="sub" className="flex w-full items-center justify-center gap-1.5" onClick={onEdit}>
        <Icon name="pencil" className="size-5" />
        編集する
      </MainButton>
    </ItemDetail>
  );
}

interface Group {
  key: string;
  label: string;
  late?: boolean;
  tasks: Task[];
  left: number;
}

/** 期限ごとに分ける: 期限切れ → 今日 → 明日まで → 12月12日（土）まで … → 期限なし */
function groupByDue(list: Task[], today: string, newestFirst: boolean): Group[] {
  const map = new Map<string, Group>();
  const keyOf = (t: Task) => (!t.due ? 'none' : t.due < today ? 'late' : t.due === today ? 'today' : t.due);
  for (const t of list) {
    const k = keyOf(t);
    if (!map.has(k)) {
      const label =
        k === 'none'
          ? '期限なし'
          : k === 'late'
            ? '期限切れ'
            : k === 'today'
              ? '今日'
              : k === addDays(today, 1)
                ? '明日まで'
                : `${longDate(k)}まで`;
      map.set(k, { key: k, label, late: k === 'late', tasks: [], left: 0 });
    }
    const g = map.get(k)!;
    g.tasks.push(t);
    if (t.status === 'todo') g.left++;
  }
  const order = (k: string) => (k === 'late' ? '0' : k === 'today' ? '1' : k === 'none' ? '9' : `2${k}`);
  const groups = [...map.values()].sort((a, b) => order(a.key).localeCompare(order(b.key)));
  for (const g of groups) {
    // まだのものを上に。時間があれば早い順
    g.tasks.sort(
      (a, b) =>
        Number(a.status !== 'todo') - Number(b.status !== 'todo') ||
        (a.due ?? '').localeCompare(b.due ?? '') ||
        (a.time ?? '99').localeCompare(b.time ?? '99') ||
        (b.priority ?? 0) - (a.priority ?? 0),
    );
  }
  return newestFirst ? groups.reverse() : groups;
}

/** 優先度ごとに分ける: ★★★ → ★★ → ★ → 優先度なし。中は まだのものを上に、期限の早い順（ver6） */
function groupByPriority(list: Task[]): Group[] {
  return [3, 2, 1, 0]
    .map((p) => {
      const tasks = list
        .filter((t) => (t.priority ?? 0) === p)
        .sort(
          (a, b) =>
            Number(a.status === 'done') - Number(b.status === 'done') ||
            (a.due ?? '9999').localeCompare(b.due ?? '9999') ||
            (a.time ?? '99').localeCompare(b.time ?? '99'),
        );
      return { key: `p${p}`, label: p ? starText(p) : '優先度なし', tasks, left: 0 };
    })
    .filter((g) => g.tasks.length);
}

/** "2026-12-12" → "12月12日（土）" */
function longDate(d: string) {
  const x = parseDate(d);
  return `${x.getMonth() + 1}月${x.getDate()}日（${WEEKDAYS[x.getDay()]}）`;
}

function dueText(task: Task, today: string) {
  if (!task.due) return '期限なし';
  const d = daysBetween(today, task.due);
  const time = task.time ? ` ${task.time}` : '';
  if (task.status === 'done') return `${formatDate(task.doneDate ?? task.due)} に完了`;
  if (d < 0) return `${-d}日過ぎてる（${formatDate(task.due)}）`;
  if (d === 0) return `今日${time}まで`;
  if (d === 1) return `明日${time}まで`;
  const x = parseDate(task.due);
  return `${x.getMonth() + 1}/${x.getDate()}${time}まで`;
}

type DueChoice = '今日' | '明日' | '日付を選ぶ' | '期限なし';

/** タスクの追加・編集シートの中身（ホームのシートからも使う） */
export function TaskForm({ task, today, onDone }: { task: Task | null; today: string; onDone: () => void }) {
  const tomorrow = addDays(today, 1);
  const initialChoice: DueChoice = !task
    ? '今日'
    : task.due === null
      ? '期限なし'
      : task.due === today
        ? '今日'
        : task.due === tomorrow
          ? '明日'
          : '日付を選ぶ';
  const [name, setName] = useState(task?.name ?? '');
  const [choice, setChoice] = useState<DueChoice>(initialChoice);
  const [date, setDate] = useState(task?.due && initialChoice === '日付を選ぶ' ? task.due : addDays(today, 2));
  const [time, setTime] = useState(task?.time ?? '');
  const [tag, setTag] = useState(task?.tag ?? CONFIG.TAGS[0]);
  const [priority, setPriority] = useState(task?.priority ?? 0);
  const [memo, setMemo] = useState(task?.memo ?? '');

  const due = choice === '今日' ? today : choice === '明日' ? tomorrow : choice === '日付を選ぶ' ? date : null;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        const input = { name: name.trim(), due, tag, time: due && time ? time : null, priority, memo: memo.trim() };
        act((s) => {
          if (task) Rules.updateTask(s, task.id, input);
          else Rules.addTask(s, input);
        });
        onDone();
      }}
    >
      <Field label="内容">
        <GrowInput
          singleLine
          value={name}
          onChange={setName}
          placeholder="例：レポートを書く"
          maxLength={40}
          autoFocus={!task}
          required
        />
      </Field>
      <Field label="タグ（テンプレ）">
        <TagPicker value={tag} onChange={setTag} />
      </Field>
      <Field label="期限">
        <Choice label="期限" options={['今日', '明日', '日付を選ぶ', '期限なし'] as const} value={choice} onChange={setChoice} />
        {choice === '日付を選ぶ' && (
          <input type="date" className={inputClass} value={date} min={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
        )}
        {due && <TimeField value={time} onChange={setTime} />}
      </Field>
      <Field label="優先度（★が多いほど大事）">
        <Choice label="優先度" options={[0, 1, 2, 3]} value={priority} onChange={setPriority} render={(n) => (n ? starText(n) : 'なし')} />
      </Field>
      <Field label="メモ（なくてもOK）">
        <GrowInput value={memo} onChange={setMemo} rows={2} maxLength={500} placeholder="例：3ページ以上。参考文献も書く" aria-label="メモ" />
      </Field>
      <MainButton type="submit" className="w-full" disabled={!name.trim()}>
        {task ? '保存する' : '追加する'}
      </MainButton>
      {task?.status === 'done' && task.doneDate === today && (
        <button
          type="button"
          onClick={() => {
            act((s) => Rules.setStatus(s, { type: 'task', id: task.id }, 'todo', undefined, true));
            onDone();
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-full border border-line py-2.5 text-sm font-bold text-ink2"
        >
          <Icon name="back" className="size-4" />
          完了を取り消す（もらったBPも返す）
        </button>
      )}
      {task && (
        <button
          type="button"
          onClick={() => {
            act((s) => Rules.deleteTask(s, task.id));
            onDone();
          }}
          className="flex items-center gap-1.5 text-sm font-bold text-[#a3485a]"
        >
          <Icon name="trash" className="size-4" />
          このタスクを削除
        </button>
      )}
    </form>
  );
}
