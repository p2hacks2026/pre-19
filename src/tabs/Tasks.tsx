// =============================================================
// Tasks.tsx  タスクタブ
// 1回だけのTodo（毎週などの繰り返しはルーティンへ）
// いちばん近い〆切を上に大きく出す。タグで絞り込み、期限順・追加順で並べ替え
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { ItemRow } from '../components/ItemRow';
import { Choice, Empty, Field, inputClass, MainButton, PageTitle, Sheet, SizePicker, TagLabel, TagPicker } from '../components/ui';
import { CONFIG } from '../game/config';
import { daysBetween, formatDate } from '../game/date';
import * as Rules from '../game/rules';
import type { Task } from '../game/types';
import { act, useGame } from '../store';

type Sort = '期限が近い順' | '追加した順';
type Show = 'まだ' | '終わった' | 'ぜんぶ';

export function Tasks() {
  const state = useGame();
  const today = Rules.today(state);
  const [tag, setTag] = useState<string>('ぜんぶ');
  const [sort, setSort] = useState<Sort>('期限が近い順');
  const [show, setShow] = useState<Show>('まだ');
  const [editing, setEditing] = useState<Task | 'new' | null>(null);

  let list = state.tasks.filter((t) => tag === 'ぜんぶ' || t.tag === tag);
  if (show === 'まだ') list = list.filter((t) => t.status === 'todo');
  if (show === '終わった') list = list.filter((t) => t.status !== 'todo');
  if (sort === '期限が近い順') {
    // 期限なしは一番下
    list = [...list].sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'));
  } else {
    list = [...list].reverse();
  }

  // いちばん近い〆切（まだのもの）
  const nearest = state.tasks
    .filter((t) => t.status === 'todo' && t.due)
    .sort((a, b) => a.due!.localeCompare(b.due!))[0];

  return (
    <div className="space-y-4">
      <PageTitle
        right={
          <MainButton className="!px-4 !py-2 text-sm" onClick={() => setEditing('new')}>
            ＋ 追加
          </MainButton>
        }
      >
        タスク
      </PageTitle>

      {nearest && <Deadline task={nearest} today={today} />}

      <div className="space-y-2">
        <div className="-mx-4 overflow-x-auto px-4">
          <Choice
            options={['ぜんぶ', ...CONFIG.TAGS]}
            value={tag}
            onChange={setTag}
            render={(t) => (t === 'ぜんぶ' ? t : <TagLabel tag={t} />)}
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-sm">
          <select
            value={show}
            onChange={(e) => setShow(e.target.value as Show)}
            className="rounded-full bg-card px-3 py-1.5 font-bold shadow-[var(--shadow-soft)]"
            aria-label="表示するタスク"
          >
            <option>まだ</option>
            <option>終わった</option>
            <option>ぜんぶ</option>
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="rounded-full bg-card px-3 py-1.5 font-bold shadow-[var(--shadow-soft)]"
            aria-label="並べ替え"
          >
            <option>期限が近い順</option>
            <option>追加した順</option>
          </select>
        </div>
      </div>

      {list.length ? (
        <motion.ul layout className="space-y-2">
          <AnimatePresence initial={false}>
            {list.map((t) => (
              <motion.li key={t.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <ItemRow
                  name={t.name}
                  tag={t.tag}
                  size={t.size}
                  status={t.status}
                  meta={<DueText task={t} today={today} />}
                  onStatus={(next, rect) => act((s) => Rules.setStatus(s, { type: 'task', id: t.id }, next), rect)}
                  trailing={
                    <button
                      type="button"
                      onClick={() => setEditing(t)}
                      aria-label={`「${t.name}」を編集`}
                      className="grid size-9 shrink-0 place-items-center rounded-full text-sub hover:bg-bg"
                    >
                      ✎
                    </button>
                  }
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      ) : (
        <Empty>{show === 'まだ' ? 'やることはありません。右上の「＋ 追加」から' : 'ここに出すタスクはありません'}</Empty>
      )}

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'タスクを追加' : 'タスクを編集'}>
        {editing !== null && <TaskForm task={editing === 'new' ? null : editing} today={today} onDone={() => setEditing(null)} />}
      </Sheet>
    </div>
  );
}

function DueText({ task, today }: { task: Task; today: string }) {
  if (!task.due) return <>{task.tag}・期限なし</>;
  const d = daysBetween(today, task.due);
  const label = d < 0 ? `${-d}日すぎてる` : d === 0 ? '今日まで' : `あと${d}日`;
  return (
    <>
      {task.tag}・{formatDate(task.due)}{' '}
      <span className={task.status === 'todo' && d <= 1 ? 'font-bold text-coral' : ''}>{label}</span>
    </>
  );
}

function Deadline({ task, today }: { task: Task; today: string }) {
  const d = daysBetween(today, task.due!);
  return (
    <div className="rounded-3xl bg-coral-light p-4">
      <div className="text-xs font-bold text-coral">いちばん近い〆切</div>
      <div className="mt-1 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-xl font-black">{task.name}</div>
          <div className="text-sm text-sub">{formatDate(task.due!)}</div>
        </div>
        <div className="shrink-0 text-right font-black text-coral">
          {d < 0 ? (
            <span className="text-lg">期限切れ</span>
          ) : d === 0 ? (
            <span className="text-2xl">今日</span>
          ) : (
            <>
              <span className="text-sm">あと</span>
              <span className="tabular text-4xl">{d}</span>
              <span className="text-sm">日</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskForm({ task, today, onDone }: { task: Task | null; today: string; onDone: () => void }) {
  const [name, setName] = useState(task?.name ?? '');
  const [hasDue, setHasDue] = useState(task ? task.due !== null : true);
  const [due, setDue] = useState(task?.due ?? today);
  const [tag, setTag] = useState(task?.tag ?? CONFIG.TAGS[0]);
  const [size, setSize] = useState(task?.size ?? 'm');

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        const input = { name: name.trim(), due: hasDue ? due : null, tag, size };
        act((s) => {
          if (task) Rules.updateTask(s, task.id, input);
          else Rules.addTask(s, input);
        });
        onDone();
      }}
    >
      <Field label="なまえ">
        <input
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="例: 英語のレポート"
          maxLength={40}
          autoFocus
          required
        />
      </Field>
      <Field label="期限">
        <div className="flex items-center gap-3">
          <Choice options={['あり', 'なし'] as const} value={hasDue ? 'あり' : 'なし'} onChange={(v) => setHasDue(v === 'あり')} />
          {hasDue && <input type="date" className={`${inputClass} !w-auto`} value={due} onChange={(e) => setDue(e.target.value)} required />}
        </div>
      </Field>
      <Field label="タグ">
        <TagPicker value={tag} onChange={setTag} />
      </Field>
      <Field label="驚きレベル（終わらせたときのキャラの驚き方とBP）">
        <SizePicker value={size} onChange={setSize} />
      </Field>
      <div className="flex gap-2 pt-2">
        {task && (
          <MainButton
            tone="danger"
            onClick={() => {
              if (!confirm(`「${task.name}」を削除しますか？`)) return;
              act((s) => Rules.deleteTask(s, task.id));
              onDone();
            }}
          >
            削除
          </MainButton>
        )}
        <MainButton type="submit" className="flex-1" disabled={!name.trim()}>
          {task ? '保存' : '追加'}
        </MainButton>
      </div>
    </form>
  );
}
