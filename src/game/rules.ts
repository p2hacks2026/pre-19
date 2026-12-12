// =============================================================
// rules.ts  ゲームのルール（画面には関係しない部分）
// BP・成長（BPを使ってLv）・卵・1日の判定・好感度・ログイン。
// 12/11 決定:
//   サボってもLvは下げない（退化もしない）。かわりに好感度が下がり、0で愛想をつかしていなくなる。
//   好感度の下がり方は「その日のやることのうち、何%終わらなかったか」で決まる。
//   1つもやらない日が2日つづくと、好感度に関係なくいなくなる。
//   毎日「ログイン」タスクが付き、アプリを開くと自動で達成になる（やることが0の日をなくすため）。
//   一度「完了」にしたものは、ボタンやスワイプでは戻せない（「…」のメニューからだけ戻せる。BPも返す）。
//   「できなかった」にしたものは、いつでも「完了」に変えられる。
//   期限切れのタスクは消さずに残し、あとで終わらせると BPなし・好感度だけ上がる。
//
// どの関数も「state を書き換えて、起きたこと（GameEvent）の配列を返す」。
// state は直接書き換えるので、画面側（store.ts）はコピーを渡してから呼ぶ。
// =============================================================

import { CONFIG, type CharaKind, type Stage } from './config';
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
    gained: {},
    logins: {},
    loginSince: today,
    bp: 0,
    streak: 0,
    bestStreak: 0,
    skipStreak: 0,
    zeroStreak: 0,
    totalDone: 0,
    chara: newEgg(today),
    history: [],
    party: [],
    away: [],
    zukan: {},
    starEgg: false,
    sunEgg: false,
    settings: { sound: true },
  };
}

/**
 * 新しい卵。種類と性格はランダム（ルーレットの演出で見せる）
 * avoid に入っている種類（もう持っているキャラ）は、ほかに残っていれば出さない
 */
export function newEgg(dateStr: DateStr, random = Math.random, avoid: string[] = []): Chara {
  const all = rouletteKinds();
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

/** ルーレットに出る種類（とくべつな子は入らない） */
export function rouletteKinds() {
  return CONFIG.CHARA_KINDS.filter((k) => !k.special);
}

/** とくべつな卵の種類。star = 夜空の卵（ホシマジョ）、sun = 太陽の卵（ヒナタドリ） */
export type SpecialEgg = NonNullable<CharaKind['special']>;

/** とくべつな子 */
export function specialKind(which: SpecialEgg) {
  return CONFIG.CHARA_KINDS.find((k) => k.special === which)!;
}

/** その種類を 完全体まで育てたことがあるか（図鑑で調べる） */
function grown(state: GameState, kindId: string): boolean {
  return !!state.zukan?.[zukanKey(kindId, CONFIG.GRADUATE_STAGE)];
}

/**
 * 「夜空の卵」が とどく じゅんびが できたか（12/12）:
 * ルーレットに出る種類を ぜんぶ 完全体まで育てて（図鑑の完全体がそろう）、まだ夜空の卵を もらっていない
 */
export function starEggReady(state: GameState): boolean {
  return !state.starEgg && rouletteKinds().every((k) => grown(state, k.id));
}

/** 「太陽の卵」が とどく じゅんびが できたか（12/12）: ホシマジョを 完全体まで育てて、まだ太陽の卵を もらっていない */
export function sunEggReady(state: GameState): boolean {
  return !state.sunEgg && grown(state, specialKind('star').id);
}

/** いま とどけられる とくべつな卵（なければ null） */
export function specialEggReady(state: GameState): SpecialEgg | null {
  return starEggReady(state) ? 'star' : sunEggReady(state) ? 'sun' : null;
}

/** とくべつな卵を作って「もらった」にする。性格は いつもどおり ランダム */
export function takeSpecialEgg(state: GameState, which: SpecialEgg, dateStr: DateStr): Chara {
  if (which === 'star') state.starEgg = true;
  else state.sunEgg = true;
  return { ...newEgg(dateStr), kind: specialKind(which).id };
}

/**
 * 次にとどく卵。ふだんは ルーレット（newEgg）。
 * 5種類ぜんぶ 完全体まで育てたあとの 最初の1回だけ、夜空の卵がとどく。
 * そのホシマジョを 完全体まで育てたあとの 最初の1回だけ、太陽の卵がとどく
 */
export function nextEgg(state: GameState, dateStr: DateStr): Chara {
  syncZukan(state, state.lastDate); // いま卒業した子も 図鑑に入れてから 数える
  const special = specialEggReady(state);
  if (special) return takeSpecialEgg(state, special, dateStr);
  return newEgg(dateStr, Math.random, ownedKinds(state));
}

/**
 * 条件がそろっていたら、次の卵を待たずに とくべつな卵（夜空の卵・太陽の卵）を届ける（ver5）。
 * 前は「次の卵がとどくとき」にしか調べなかったので、6体目が入る前に5種類とも育て終わっていたデータでは
 * 最終形態・超最終形態まで育てても届かなかった。いま育てている子（卵も）は なかまに入るので、消えない
 */
export function deliverSpecialEgg(state: GameState): GameEvent[] {
  const special = specialEggReady(state);
  if (!special) return [];
  state.party.push(state.chara);
  state.chara = takeSpecialEgg(state, special, state.lastDate);
  return [{ type: 'starEgg' }];
}

/** アプリの中の「今日」（デモで進めた分を足す） */
export function today(state: GameState, now = new Date()): DateStr {
  return addDays(toDateStr(now), state.dayOffset);
}

export function kindOf(chara: Chara) {
  return CONFIG.CHARA_KINDS.find((k) => k.id === chara.kind) ?? CONFIG.CHARA_KINDS[0];
}

/** 卵が孵化するまでの日数。とくべつな卵だけ長い（ver7） */
export function eggDaysOf(kindId: string): number {
  return CONFIG.CHARA_KINDS.find((k) => k.id === kindId)?.special ? CONFIG.EGG_DAYS_SPECIAL : CONFIG.EGG_DAYS;
}

/** 卵のひび（0〜2。絵は3枚）。3日の卵は1日ごと、7日の卵は 3日目・5日目にふえる */
export function eggCracks(kindId: string, eggDays: number): number {
  return Math.min(2, Math.max(0, Math.floor((eggDays * 3) / eggDaysOf(kindId))));
}

/** キャラの表示名。卵の間は、何が生まれるかわからないので「ふしぎな卵」 */
export function charaName(chara: Chara): string {
  if (!chara.hatched) return '不思議な卵';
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

/** 次のLvに必要なBP（Lvが高いほど多い） */
export function expToNext(lv: number): number {
  return CONFIG.EXP_BASE + CONFIG.EXP_STEP * Math.max(lv, 1);
}

/** Lv1 から lv になるまでに使うBPの合計 */
export function expTotal(lv: number): number {
  let sum = 0;
  for (let l = 1; l < lv; l++) sum += expToNext(l);
  return sum;
}

// ---------- その日のやること ----------

/** ログイン（毎日かならず付くタスク）のその日の状態 */
export function loginStatus(state: GameState, dateStr: DateStr): Status {
  const v = state.logins[dateStr];
  return v === true ? 'done' : v === false ? 'failed' : 'todo';
}

/** 期限切れのタスク（前の日に「できなかった」になって、まだ終わっていないもの） */
export function expiredTasks(state: GameState, dateStr: DateStr) {
  return state.tasks.filter((t) => t.status === 'failed' && t.failedDate! < dateStr);
}

/** ログイン ＋ ルーティン（その曜日のもの）＋ 期限がその日まで（過ぎたもの含む）のタスク */
export function itemsForDay(state: GameState, dateStr: DateStr): DayItem[] {
  const items: DayItem[] = [];
  const weekday = weekdayOf(dateStr);
  const log = state.routineLog[dateStr] ?? {};

  if (dateStr >= state.loginSince) {
    items.push({ type: 'login', id: 'login', name: CONFIG.LOGIN_NAME, tag: '生活', status: loginStatus(state, dateStr) });
  }

  for (const r of state.routines) {
    if (!r.days.includes(weekday)) continue;
    items.push({ type: 'routine', id: r.id, name: r.name, tag: r.tag, status: log[r.id] ?? 'todo' });
  }

  for (const t of state.tasks) {
    if (!t.due || t.due > dateStr) continue;
    // その日より前に終わった・あきらめたものは出さない。期限切れのあとで終わらせたものも数えない
    if (t.lateDone) continue;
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
  priority?: number;
  memo?: string;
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

/** はじめての人か（まだ名前を入れていなくて、ルーティンもない）。説明をもう一度見ている人には false */
export function needsStarterRoutines(state: GameState): boolean {
  return !state.settings.userName && state.routines.length === 0;
}

/** はじめての人に、毎日のルーティンを入れておく（説明の「始める」を押したとき。名前を入れる前に呼ぶ） */
export function addStarterRoutines(state: GameState) {
  if (!needsStarterRoutines(state)) return;
  for (const r of CONFIG.STARTER_ROUTINES) addRoutine(state, { ...r, days: [0, 1, 2, 3, 4, 5, 6], time: null });
}

export function updateRoutine(state: GameState, id: string, input: RoutineInput) {
  const r = state.routines.find((x) => x.id === id);
  if (r) Object.assign(r, input);
}

export function deleteRoutine(state: GameState, id: string) {
  state.routines = state.routines.filter((r) => r.id !== id);
}

// ---------- 達成・できなかった ----------

/** 前の状態から次の状態に変えてよいか（12/11 決定のルール） */
export function canChange(before: Status, next: Status, viaMenu = false): boolean {
  if (before === next) return false;
  if (before === 'done') return viaMenu && next === 'todo'; // 完了は「…」のメニューからだけ戻せる
  if (before === 'failed') return next === 'done'; // できなかった → いつでも完了にできる
  return true; // まだ → 完了 / できなかった
}

/**
 * status: "done" | "failed" | "todo"（"todo" は「…」のメニューからの取り消し。viaMenu = true）
 * タスクはいつでも記録できる。ルーティンは今日の分だけ記録する。ログインはここでは変えない。
 */
export function setStatus(
  state: GameState,
  item: { type: 'task' | 'routine' | 'login'; id: string },
  status: Status,
  now = new Date(),
  viaMenu = false,
): GameEvent[] {
  const day = today(state, now);
  const events: GameEvent[] = [];
  if (item.type === 'login') return events;
  const before = statusOf(state, item, day);
  if (!canChange(before, status, viaMenu)) return events;

  const key = `${item.type}-${item.id}`;
  const gained = (state.gained[day] ??= {});

  if (item.type === 'task') {
    const t = state.tasks.find((x) => x.id === item.id);
    if (!t) return events;
    // 期限切れ（前の日に「できなかった」）のタスクを あとで終わらせた → BPなし・好感度だけ上がる
    if (t.status === 'failed' && t.failedDate! < day && status === 'done') {
      t.status = 'done';
      t.doneDate = day;
      t.lateDone = true;
      state.totalDone += 1;
      const c = state.chara;
      if (c.hatched) c.affection = Math.min(CONFIG.AFFECTION_MAX, c.affection + CONFIG.AFFECTION_LATE);
      events.push({ type: 'lateDone', affection: c.affection });
      return events;
    }
    // 完了を取り消せるのは、その日に完了にしたものだけ（前の日の記録は変えない）
    if (before === 'done' && t.doneDate !== day) return events;
    t.status = status;
    t.doneDate = status === 'done' ? day : null;
    t.failedDate = status === 'failed' ? day : null;
    if (status === 'todo') t.lateDone = false;
  } else {
    const log = (state.routineLog[day] ??= {});
    if (status === 'todo') delete log[item.id];
    else log[item.id] = status;
  }

  // BPの出し入れ（卵の間はBPがもらえない。12/11 決定）
  if (status === 'done') {
    const bp = state.chara.hatched ? CONFIG.BP_PER_ITEM : 0;
    state.bp += bp;
    gained[key] = bp;
    state.totalDone += 1;
    events.push({ type: 'done', bp });
  } else if (before === 'done') {
    // 達成を取り消したら、もらったBPを返す（0より下にはしない）
    state.bp = Math.max(0, state.bp - (gained[key] ?? 0));
    delete gained[key];
    state.totalDone = Math.max(0, state.totalDone - 1);
    // 全部達成のボーナスも返す（もう一度全部終わらせたら、またもらえる）
    if (state.bonusGiven[day]) {
      state.bp = Math.max(0, state.bp - (gained.bonus ?? 0));
      delete gained.bonus;
      state.bonusGiven[day] = false;
    }
  }
  if (status === 'failed') events.push({ type: 'failed' });

  events.push(...checkAllDone(state, day));
  return events;
}

/** 今日のやることを全部終わらせたらボーナス（1日1回。ログインだけの日はなし） */
function checkAllDone(state: GameState, day: DateStr): GameEvent[] {
  const items = itemsForDay(state, day);
  const real = items.filter((i) => i.type !== 'login');
  const allDone = real.length > 0 && items.every((i) => i.status === 'done');
  if (!allDone || state.bonusGiven[day]) return [];
  state.bonusGiven[day] = true;
  const bp = state.chara.hatched ? CONFIG.ALL_DONE_BONUS : 0;
  state.bp += bp;
  (state.gained[day] ??= {}).bonus = bp;
  return [{ type: 'allDone', bp, count: items.length }];
}

// ---------- ログイン ----------

/**
 * その日に はじめてアプリを開いたとき。ログインのタスクが自動で達成になる。
 * 連続日数の演出（login イベント）も出す
 */
export function login(state: GameState, now = new Date()): GameEvent[] {
  const day = today(state, now);
  if (day < state.loginSince || state.logins[day] === true) return [];
  state.logins[day] = true;
  const bp = state.chara.hatched ? CONFIG.BP_PER_ITEM : 0;
  state.bp += bp;
  (state.gained[day] ??= {})['login-login'] = bp;
  state.totalDone += 1;
  return [{ type: 'login', bp, streak: state.streak }, ...checkAllDone(state, day)];
}

/** 連続日数が「きりのいい数字」か（特別に褒める） */
export function isStreakMilestone(n: number): boolean {
  return n > 0 && (CONFIG.STREAK_MILESTONES.includes(n) || n % 100 === 0);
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
  while (chara.exp >= expToNext(chara.lv)) {
    chara.exp -= expToNext(chara.lv);
    chara.lv += 1;
    chara.maxLv = Math.max(chara.maxLv, chara.lv);
    events.push({ type: 'levelUp', lv: chara.lv });
  }
  const stageAfter = stageOf(chara);
  if (stageAfter.id !== stageBefore) events.push({ type: 'evolve', stage: stageAfter });

  // 完全体まで育てたら卒業 → なかまに入って、新しい卵がとどく
  const gradIdx = CONFIG.STAGES.findIndex((x) => x.id === CONFIG.GRADUATE_STAGE);
  if (!chara.graduated && CONFIG.STAGES.indexOf(stageAfter) >= gradIdx) {
    chara.graduated = true;
    events.push({ type: 'graduate', name: charaName(chara) });
    state.party.push(chara);
    state.chara = nextEgg(state, state.lastDate);
  }
  return events;
}

// ---------- 図鑑（ver4） ----------

/** 図鑑のキー */
export function zukanKey(kind: string, stageId: string) {
  return `${kind}:${stageId}`;
}

/**
 * いま持っている子（育てている子・なかま・家出中・これまでの子）が たどりついた姿を、図鑑に記録する。
 * まだ記録していない姿だけ、date の日付で書きこむ（act のたびに呼ぶ）
 */
export function syncZukan(state: GameState, date: DateStr | null) {
  state.zukan ??= {};
  const all = [state.chara, ...state.party, ...state.away.map((a) => a.chara), ...state.history];
  for (const c of all) {
    const reached = c.hatched ? CONFIG.STAGES.filter((st) => st.minLv <= Math.max(c.lv, c.maxLv ?? 0)) : [CONFIG.STAGES[0]];
    for (const st of reached) {
      const key = zukanKey(c.kind, st.id);
      if (state.zukan[key]) continue;
      state.zukan[key] = { date, personality: c.personality, name: c.name };
    }
  }
}

// ---------- モンスター変更 ----------

/**
 * まだ番号のない子に「何番目に手に入れたか」を付ける（act のたびに呼ぶ。ver6）。
 * ver6 より前のデータは、卵が届いた日（born）の早い順に番号を付ける
 */
export function numberCharas(state: GameState) {
  const all = [...state.party, ...state.away.map((a) => a.chara), state.chara];
  let max = Math.max(0, ...[...all, ...state.history].map((c) => c.no ?? 0));
  const fresh = all.filter((c) => c.no == null).sort((a, b) => a.born.localeCompare(b.born));
  for (const c of fresh) c.no = ++max;
}

/** なかまを手に入れた順に並べる。index は state.party の中の場所（switchChara に渡す） */
export function partyInOrder(state: GameState): { chara: Chara; index: number }[] {
  return state.party.map((chara, index) => ({ chara, index })).sort((a, b) => (a.chara.no ?? 0) - (b.chara.no ?? 0));
}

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

  // やることが0件の日は数えない（ログインが付く前の日だけ）
  if (total === 0) return [];

  // 記録しなかったものは「できなかった」にする
  for (const i of items) {
    if (i.status !== 'todo') continue;
    if (i.type === 'login') {
      state.logins[dateStr] = false; // アプリを開かなかった日
    } else if (i.type === 'task') {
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
    events.push(...countAwayDays(state, dateStr));
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.skipStreak = 0;
    state.zeroStreak = 0;
    if (!chara.hatched) {
      chara.eggDays += 1;
      if (chara.eggDays >= eggDaysOf(chara.kind)) {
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
  state.zeroStreak = done === 0 ? state.zeroStreak + 1 : 0;

  if (!chara.hatched) {
    // 卵の間にサボると割れる
    state.history.push({ ...chara, end: 'eggBroken', endDate: dateStr });
    state.chara = nextEgg(state, addDays(dateStr, 1));
    events.push({ type: 'eggBroken', unfinished, date: dateStr });
    return events;
  }

  // うまれたあとは Lv は下げず、好感度が下がる（やることのうち 何%終わらなかったか で決まる）
  const drop = Math.round((CONFIG.AFFECTION_DOWN_MAX * unfinished) / total);
  chara.affection = Math.max(0, chara.affection - drop);
  events.push({ type: 'affectionDown', drop, unfinished, total, affection: chara.affection, zeroStreak: state.zeroStreak, date: dateStr });

  const zeroOut = state.zeroStreak >= CONFIG.LEAVE_AFTER_ZERO_DAYS;
  if (chara.affection <= 0 || zeroOut) {
    // 好感度が0になった・何もしない日がつづいた → 愛想をつかしていなくなる → 新しい卵から
    state.history.push({ ...chara, end: 'left', endDate: dateStr });
    // ver3: 家出するだけ。ぜんぶ終わらせた日が RETURN_AFTER_CLEAR_DAYS 日たまると、改心して帰ってくる
    state.away.push({ chara: { ...chara }, cleared: 0, since: dateStr });
    events.push({ type: 'left', name: charaName(chara), date: dateStr, reason: zeroOut ? 'zero' : 'affection' });
    state.chara = nextEgg(state, addDays(dateStr, 1));
    state.zeroStreak = 0;
  }
  return events;
}

/** ぜんぶ終わらせた日に、家出中の子の「帰ってくるまで」を1日すすめる。そろったら なかまに戻る */
function countAwayDays(state: GameState, dateStr: DateStr): GameEvent[] {
  const events: GameEvent[] = [];
  for (const a of [...state.away]) {
    a.cleared += 1;
    if (a.cleared < CONFIG.RETURN_AFTER_CLEAR_DAYS) continue;
    state.away = state.away.filter((x) => x !== a);
    const c = { ...a.chara, affection: CONFIG.AFFECTION_RETURN, returned: true };
    state.party.push(c);
    events.push({ type: 'returned', name: charaName(c), date: dateStr });
  }
  return events;
}

// ---------- 中で使う道具 ----------

function statusOf(state: GameState, item: { type: 'task' | 'routine' | 'login'; id: string }, day: DateStr): Status {
  if (item.type === 'login') return loginStatus(state, day);
  if (item.type === 'task') return state.tasks.find((x) => x.id === item.id)?.status ?? 'todo';
  return state.routineLog[day]?.[item.id] ?? 'todo';
}
