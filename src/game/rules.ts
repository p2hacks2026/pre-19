// =============================================================
// rules.ts  ゲームのルール（画面には関係しない部分）
// BP・成長（BPを使ってLv）・卵・1日の判定・親密度。
// 12/11 決定: サボってもLvは下げない（退化もしない）。かわりに親密度が下がり、0で愛想をつかしていなくなる。
//
// どの関数も「state を書き換えて、起きたこと（GameEvent）の配列を返す」。
// state は直接書き換えるので、画面側（store.ts）はコピーを渡してから呼ぶ。
// =============================================================

import { CONFIG, type Stage } from './config';
import { addDays, toDateStr, weekdayOf, type DateStr } from './date';
import type { Chara, DayItem, GameEvent, GameState, Status } from './types';

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** はじめて開いたときのデータ */
export function createInitialState(now = new Date()): GameState {
  const today = toDateStr(now);
  return {
    version: 2,
    dayOffset: 0,
    lastDate: today,
    tasks: [],
    routines: [],
    routineLog: {},
    days: {},
    bonusGiven: {},
    bp: 0,
    streak: 0,
    bestStreak: 0,
    skipStreak: 0,
    totalDone: 0,
    chara: newEgg(today),
    history: [],
    party: [],
    settings: { sound: true },
  };
}

/**
 * 新しい卵。種類と性格はランダム（ルーレットの演出で見せる）
 * avoid に入っている種類（もう持っているキャラ）は、ほかに残っていれば出さない
 */
export function newEgg(dateStr: DateStr, random = Math.random, avoid: string[] = []): Chara {
  const all = CONFIG.CHARA_KINDS;
  const fresh = all.filter((k) => !avoid.includes(k.id));
  const kinds = fresh.length ? fresh : all;
  const ps = CONFIG.PERSONALITIES;
  return {
    kind: kinds[Math.floor(random() * kinds.length)].id,
    name: '',
    personality: ps[Math.floor(random() * ps.length)],
    hatched: false,
    eggDays: 0,
    lv: 0,
    exp: 0,
    maxLv: 0,
    affection: CONFIG.AFFECTION_START,
    born: dateStr,
  };
}

/** アプリの中の「今日」（デモで進めた分を足す） */
export function today(state: GameState, now = new Date()): DateStr {
  return addDays(toDateStr(now), state.dayOffset);
}

export function kindOf(chara: Chara) {
  return CONFIG.CHARA_KINDS.find((k) => k.id === chara.kind) ?? CONFIG.CHARA_KINDS[0];
}

/** キャラの表示名。卵の間は、何が生まれるかわからないので「ふしぎな卵」 */
export function charaName(chara: Chara): string {
  if (!chara.hatched) return 'ふしぎな卵';
  return chara.name || kindOf(chara).name;
}

/** いまの姿の段階（Lvは下がらないので、もどることはない） */
export function stageOf(chara: Pick<Chara, 'hatched' | 'lv'>): Stage {
  const stages = CONFIG.STAGES;
  if (!chara.hatched) return stages[0];
  const lv = chara.lv;
  let stage = stages[1];
  for (const s of stages.slice(1)) {
    if (lv >= s.minLv) stage = s;
  }
  return stage;
}

// ---------- その日のやること ----------

/** ルーティン（その曜日のもの）＋ 期限がその日まで（過ぎたもの含む）のタスク */
export function itemsForDay(state: GameState, dateStr: DateStr): DayItem[] {
  const items: DayItem[] = [];
  const weekday = weekdayOf(dateStr);
  const log = state.routineLog[dateStr] ?? {};

  for (const r of state.routines) {
    if (!r.days.includes(weekday)) continue;
    items.push({ type: 'routine', id: r.id, name: r.name, tag: r.tag, status: log[r.id] ?? 'todo' });
  }

  for (const t of state.tasks) {
    if (!t.due || t.due > dateStr) continue;
    // その日より前に終わった・あきらめたものは出さない
    if (t.status === 'done' && t.doneDate! < dateStr) continue;
    if (t.status === 'failed' && t.failedDate! < dateStr) continue;
    let status: Status = 'todo';
    if (t.status === 'done' && t.doneDate === dateStr) status = 'done';
    if (t.status === 'failed' && t.failedDate === dateStr) status = 'failed';
    items.push({ type: 'task', id: t.id, name: t.name, tag: t.tag, due: t.due, status });
  }
  return items;
}

// ---------- 追加・編集・削除 ----------

export interface TaskInput {
  name: string;
  due: DateStr | null;
  tag: string;
  time?: string | null;
}

export function addTask(state: GameState, input: TaskInput) {
  const task = { id: newId(), ...input, status: 'todo' as Status, doneDate: null, failedDate: null };
  state.tasks.push(task);
  return task;
}

export function updateTask(state: GameState, id: string, input: TaskInput) {
  const t = state.tasks.find((x) => x.id === id);
  if (t) Object.assign(t, input);
}

export function deleteTask(state: GameState, id: string) {
  state.tasks = state.tasks.filter((t) => t.id !== id);
}

export interface RoutineInput {
  name: string;
  days: number[];
  tag: string;
  time?: string | null;
}

export function addRoutine(state: GameState, input: RoutineInput) {
  const routine = { id: newId(), ...input };
  state.routines.push(routine);
  return routine;
}

export function updateRoutine(state: GameState, id: string, input: RoutineInput) {
  const r = state.routines.find((x) => x.id === id);
  if (r) Object.assign(r, input);
}

export function deleteRoutine(state: GameState, id: string) {
  state.routines = state.routines.filter((r) => r.id !== id);
}

// ---------- 達成・できなかった ----------

/**
 * status: "done" | "failed" | "todo"（"todo" は取り消し）
 * タスクはいつでも記録できる。ルーティンは今日の分だけ記録する。
 */
export function setStatus(
  state: GameState,
  item: { type: 'task' | 'routine'; id: string },
  status: Status,
  now = new Date(),
): GameEvent[] {
  const day = today(state, now);
  const events: GameEvent[] = [];
  const before = statusOf(state, item, day);
  if (before === status) return events;

  if (item.type === 'task') {
    const t = state.tasks.find((x) => x.id === item.id);
    if (!t) return events;
    t.status = status;
    t.doneDate = status === 'done' ? day : null;
    t.failedDate = status === 'failed' ? day : null;
  } else {
    const log = (state.routineLog[day] ??= {});
    if (status === 'todo') delete log[item.id];
    else log[item.id] = status;
  }

  // BPの出し入れ
  if (status === 'done') {
    state.bp += CONFIG.BP_PER_ITEM;
    state.totalDone += 1;
    events.push({ type: 'done', bp: CONFIG.BP_PER_ITEM });
  } else if (before === 'done') {
    // 達成を取り消したら、もらったBPを返す（0より下にはしない）
    state.bp = Math.max(0, state.bp - CONFIG.BP_PER_ITEM);
    state.totalDone = Math.max(0, state.totalDone - 1);
  }
  if (status === 'failed') events.push({ type: 'failed' });

  // 今日のやることを全部終わらせたらボーナス（1日1回）
  const items = itemsForDay(state, day);
  const allDone = items.length > 0 && items.every((i) => i.status === 'done');
  if (allDone && !state.bonusGiven[day]) {
    state.bonusGiven[day] = true;
    state.bp += CONFIG.ALL_DONE_BONUS;
    events.push({ type: 'allDone', bp: CONFIG.ALL_DONE_BONUS });
  }
  return events;
}

// ---------- 成長（BPを使ってLvを上げる） ----------

export function feed(state: GameState, amount: number): GameEvent[] {
  const chara = state.chara;
  if (!chara.hatched) return [{ type: 'cantFeedEgg' }];
  const give = Math.min(amount, state.bp);
  if (give <= 0) return [{ type: 'noBp' }];

  const stageBefore = stageOf(chara).id;
  state.bp -= give;
  chara.exp += give;
  const events: GameEvent[] = [{ type: 'fed', amount: give }];
  while (chara.exp >= CONFIG.EXP_PER_LV) {
    chara.exp -= CONFIG.EXP_PER_LV;
    chara.lv += 1;
    chara.maxLv = Math.max(chara.maxLv, chara.lv);
    events.push({ type: 'levelUp', lv: chara.lv });
  }
  const stageAfter = stageOf(chara);
  if (stageAfter.id !== stageBefore) events.push({ type: 'evolve', stage: stageAfter });

  // 最終形態まで育てたら卒業 → なかまに入って、新しい卵がとどく
  const gradIdx = CONFIG.STAGES.findIndex((x) => x.id === CONFIG.GRADUATE_STAGE);
  if (!chara.graduated && CONFIG.STAGES.indexOf(stageAfter) >= gradIdx) {
    chara.graduated = true;
    events.push({ type: 'graduate', name: charaName(chara) });
    state.party.push(chara);
    state.chara = newEgg(state.lastDate, Math.random, ownedKinds(state));
  }
  return events;
}

// ---------- モンスター変更 ----------

/** いま持っているキャラの種類（育てている子＋なかま） */
export function ownedKinds(state: GameState): string[] {
  return [state.chara, ...state.party].filter((c) => c.hatched).map((c) => c.kind);
}

/**
 * なかまの index 番目のキャラと入れかえる。
 * いま育てている子は なかまに入る（卵や育てとちゅうの子も、そのまま残る）
 */
export function switchChara(state: GameState, index: number): GameEvent[] {
  const next = state.party[index];
  if (!next) return [];
  state.party[index] = state.chara;
  state.chara = next;
  return [{ type: 'switch' }];
}

// ---------- 1日の判定 ----------

/** 日付が変わったら、終わった日を1日ずつ判定する */
export function advanceTo(state: GameState, newToday: DateStr): GameEvent[] {
  const events: GameEvent[] = [];
  while (state.lastDate < newToday) {
    events.push(...closeDay(state, state.lastDate));
    state.lastDate = addDays(state.lastDate, 1);
  }
  return events;
}

/** dateStr の日が終わったときの判定 */
export function closeDay(state: GameState, dateStr: DateStr): GameEvent[] {
  const items = itemsForDay(state, dateStr);
  const total = items.length;
  const done = items.filter((i) => i.status === 'done').length;
  const unfinished = total - done;
  state.days[dateStr] = { total, done };

  // やることが0件の日は数えない（連続も途切れない）
  if (total === 0) return [];

  // 記録しなかったものは「できなかった」にする
  for (const i of items) {
    if (i.status !== 'todo') continue;
    if (i.type === 'task') {
      const t = state.tasks.find((x) => x.id === i.id)!;
      t.status = 'failed';
      t.failedDate = dateStr;
    } else {
      (state.routineLog[dateStr] ??= {})[i.id] = 'failed';
    }
  }

  const chara = state.chara;
  const events: GameEvent[] = [];

  if (unfinished === 0) {
    // 全部達成した日
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.skipStreak = 0;
    if (!chara.hatched) {
      chara.eggDays += 1;
      if (chara.eggDays >= CONFIG.EGG_DAYS) {
        Object.assign(chara, { hatched: true, lv: 1, maxLv: 1, exp: 0, affection: CONFIG.AFFECTION_START });
        events.push({ type: 'hatch', date: dateStr });
      } else {
        events.push({ type: 'eggCrack', eggDays: chara.eggDays, date: dateStr });
      }
    } else {
      chara.affection = Math.min(CONFIG.AFFECTION_MAX, chara.affection + CONFIG.AFFECTION_UP);
      events.push({ type: 'dayClear', date: dateStr, affection: chara.affection });
    }
    return events;
  }

  // サボった日（1つでも終わらなかった日）
  state.streak = 0;
  state.skipStreak += 1;

  if (!chara.hatched) {
    // 卵の間にサボると割れる
    state.history.push({ ...chara, end: 'eggBroken', endDate: dateStr });
    state.chara = newEgg(addDays(dateStr, 1), Math.random, ownedKinds(state));
    events.push({ type: 'eggBroken', unfinished, date: dateStr });
    return events;
  }

  // うまれたあとは Lv は下げず、親密度が下がる（残した数が多いほど大きく下がる）
  const drop = CONFIG.AFFECTION_DOWN_BASE + CONFIG.AFFECTION_DOWN_PER_ITEM * unfinished;
  chara.affection = Math.max(0, chara.affection - drop);
  events.push({ type: 'affectionDown', drop, unfinished, affection: chara.affection, date: dateStr });

  if (chara.affection <= 0) {
    // 親密度が0になったら、愛想をつかしていなくなる → 新しい卵から
    state.history.push({ ...chara, end: 'left', endDate: dateStr });
    events.push({ type: 'left', name: charaName(chara), date: dateStr });
    state.chara = newEgg(addDays(dateStr, 1), Math.random, ownedKinds(state));
  }
  return events;
}

// ---------- 中で使う道具 ----------

function statusOf(state: GameState, item: { type: 'task' | 'routine'; id: string }, day: DateStr): Status {
  if (item.type === 'task') return state.tasks.find((x) => x.id === item.id)?.status ?? 'todo';
  return state.routineLog[day]?.[item.id] ?? 'todo';
}
