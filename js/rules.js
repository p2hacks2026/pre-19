// =============================================================
// rules.js  ゲームのルール（画面には関係しない部分）
// BP・エサ・Lv・卵・1日の判定・サボったときのペナルティ。
// 画面のファイルからは Rules.〇〇() を呼ぶだけにする。
// 多くの関数は「起きたこと（イベント）」の配列を返す。
// 画面側はそれを見て、キャラのセリフや演出を決める。
// =============================================================

// ---------- 日付の道具 ----------
// 日付は "2026-12-08" のような文字列で扱う（文字列のまま大小比較できる）

function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDays(dateStr, n) {
  const date = parseDate(dateStr);
  date.setDate(date.getDate() + n);
  return toDateStr(date);
}

// 0 = 日曜, 1 = 月曜, … 6 = 土曜
function weekdayOf(dateStr) {
  return parseDate(dateStr).getDay();
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ---------- ルール ----------

const Rules = {
  // はじめて開いたときのデータ
  createInitialState() {
    const today = toDateStr(new Date());
    return {
      version: 1,
      dayOffset: 0, // デモ用「次の日へ」で進めた日数
      lastDate: today, // 最後に開いた日（ここまでは判定済み）
      tasks: [], // 1回だけのタスク
      routines: [], // 曜日ごとのルーティン
      routineLog: {}, // { "2026-12-08": { ルーティンのid: "done" | "failed" } }
      habits: [], // 習慣（＋／−）
      habitLog: {}, // { "2026-12-08": { 習慣のid: { plus: 2, minus: 1 } } }
      days: {}, // { "2026-12-08": { total: 5, done: 5 } } カレンダー用の記録
      bonusGiven: {}, // { "2026-12-08": true } 全部達成ボーナスをもらった日
      bp: 0,
      streak: 0, // 連続で全部達成した日数
      bestStreak: 0,
      skipStreak: 0, // 連続でサボった日数
      totalDone: 0, // これまでに達成した数
      chara: Rules.newEgg(today),
      history: [], // これまで育てたキャラ（死んだキャラ・割れた卵）
      settings: { sound: true }, // 効果音を鳴らすか
    };
  },

  // 新しい卵。種類はランダム（仮）
  newEgg(dateStr) {
    const kinds = CONFIG.CHARA_KINDS;
    const kind = kinds[Math.floor(Math.random() * kinds.length)].id;
    return {
      kind,
      name: '',
      personality: CONFIG.PERSONALITIES[0],
      hatched: false,
      eggDays: 0, // 卵の間に全部達成した日数
      lv: 0,
      exp: 0,
      maxLv: 0,
      born: dateStr,
    };
  },

  // アプリの中の「今日」（デモで進めた分を足す）
  today(state) {
    return addDays(toDateStr(new Date()), state.dayOffset);
  },

  kindOf(chara) {
    return CONFIG.CHARA_KINDS.find((k) => k.id === chara.kind) || CONFIG.CHARA_KINDS[0];
  },

  // いまの姿の段階
  stageOf(chara) {
    const stages = CONFIG.STAGES;
    if (!chara.hatched) return stages[0];
    const lv = CONFIG.STAGE_GOES_BACK ? chara.lv : chara.maxLv;
    let stage = stages[1];
    for (const s of stages.slice(1)) {
      if (lv >= s.minLv) stage = s;
    }
    return stage;
  },

  // ---------- その日のやること ----------
  // ルーティン（その曜日のもの）＋ 期限がその日まで（過ぎたもの含む）のタスク
  itemsForDay(state, dateStr) {
    const items = [];
    const weekday = weekdayOf(dateStr);
    const log = state.routineLog[dateStr] || {};

    for (const r of state.routines) {
      if (!r.days.includes(weekday)) continue;
      items.push({
        type: 'routine',
        id: r.id,
        name: r.name,
        tag: r.tag,
        size: r.size,
        status: log[r.id] || 'todo',
      });
    }

    for (const t of state.tasks) {
      if (!t.due || t.due > dateStr) continue;
      // その日より前に終わった・あきらめたものは出さない
      if (t.status === 'done' && t.doneDate < dateStr) continue;
      if (t.status === 'failed' && t.failedDate < dateStr) continue;
      let status = 'todo';
      if (t.status === 'done' && t.doneDate === dateStr) status = 'done';
      if (t.status === 'failed' && t.failedDate === dateStr) status = 'failed';
      items.push({ type: 'task', id: t.id, name: t.name, tag: t.tag, size: t.size, due: t.due, status });
    }
    return items;
  },

  // ---------- タスク・ルーティンの追加 ----------
  addTask(state, { name, due, tag, size }) {
    const task = { id: newId(), name, due: due || null, tag, size, status: 'todo', doneDate: null, failedDate: null };
    state.tasks.push(task);
    return task;
  },

  addRoutine(state, { name, days, tag, size }) {
    const routine = { id: newId(), name, days, tag, size };
    state.routines.push(routine);
    return routine;
  },

  addHabit(state, { name, type }) {
    const habit = { id: newId(), name, type }; // type: "good" | "bad"
    state.habits.push(habit);
    return habit;
  },

  // ---------- 達成・できなかった ----------
  // item: itemsForDay の1つ、または { type:"task", id } でもいい
  // status: "done" | "failed" | "todo"（"todo" は取り消し）
  setStatus(state, item, status) {
    const today = Rules.today(state);
    const events = [];
    const size = Rules._sizeOf(state, item);
    const before = Rules._statusOf(state, item, today);
    if (before === status) return events;

    if (item.type === 'task') {
      const t = state.tasks.find((x) => x.id === item.id);
      if (!t) return events;
      t.status = status;
      t.doneDate = status === 'done' ? today : null;
      t.failedDate = status === 'failed' ? today : null;
    } else {
      const log = (state.routineLog[today] = state.routineLog[today] || {});
      if (status === 'todo') delete log[item.id];
      else log[item.id] = status;
    }

    // BPの出し入れ
    if (status === 'done') {
      state.bp += CONFIG.BP_BY_SIZE[size];
      state.totalDone += 1;
      events.push({ type: 'done', size, bp: CONFIG.BP_BY_SIZE[size] });
    } else if (before === 'done') {
      // 達成を取り消したら、もらったBPを返す（0より下にはしない）
      state.bp = Math.max(0, state.bp - CONFIG.BP_BY_SIZE[size]);
      state.totalDone = Math.max(0, state.totalDone - 1);
    }
    if (status === 'failed') events.push({ type: 'failed' });

    // 今日のやることを全部終わらせたらボーナス（1日1回）
    const items = Rules.itemsForDay(state, today);
    const allDone = items.length > 0 && items.every((i) => i.status === 'done');
    if (allDone && !state.bonusGiven[today]) {
      state.bonusGiven[today] = true;
      state.bp += CONFIG.ALL_DONE_BONUS;
      events.push({ type: 'allDone', bp: CONFIG.ALL_DONE_BONUS });
    }
    return events;
  },

  // ---------- 習慣（＋／−） ----------
  countHabit(state, habitId, which) {
    const today = Rules.today(state);
    const day = (state.habitLog[today] = state.habitLog[today] || {});
    const rec = (day[habitId] = day[habitId] || { plus: 0, minus: 0 });
    rec[which] += 1;
    if (which === 'plus') {
      state.bp += CONFIG.HABIT_PLUS_BP;
      return [{ type: 'habitPlus', bp: CONFIG.HABIT_PLUS_BP }];
    }
    return [{ type: 'habitMinus' }];
  },

  // ---------- エサ ----------
  feed(state, amount) {
    const chara = state.chara;
    if (!chara.hatched) return [{ type: 'cantFeedEgg' }];
    const give = Math.min(amount, state.bp);
    if (give <= 0) return [{ type: 'noBp' }];

    const stageBefore = Rules.stageOf(chara).id;
    state.bp -= give;
    chara.exp += give;
    const events = [{ type: 'fed', amount: give }];
    while (chara.exp >= CONFIG.EXP_PER_LV) {
      chara.exp -= CONFIG.EXP_PER_LV;
      chara.lv += 1;
      chara.maxLv = Math.max(chara.maxLv, chara.lv);
      events.push({ type: 'levelUp', lv: chara.lv });
    }
    const stageAfter = Rules.stageOf(chara);
    if (stageAfter.id !== stageBefore) events.push({ type: 'evolve', stage: stageAfter });
    return events;
  },

  // ---------- 1日の判定 ----------
  // 日付が変わったら、終わった日を1日ずつ判定する
  advanceTo(state, newToday) {
    const events = [];
    while (state.lastDate < newToday) {
      events.push(...Rules.closeDay(state, state.lastDate));
      state.lastDate = addDays(state.lastDate, 1);
    }
    return events;
  },

  // dateStr の日が終わったときの判定
  closeDay(state, dateStr) {
    const items = Rules.itemsForDay(state, dateStr);
    const total = items.length;
    const done = items.filter((i) => i.status === 'done').length;
    const unfinished = total - done;
    state.days[dateStr] = { total, done };

    // やることが0件の日は数えない（連続も途切れない）
    if (total === 0) return [];

    const chara = state.chara;
    const events = [];

    if (unfinished === 0) {
      // 全部達成した日
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.skipStreak = 0;
      if (!chara.hatched) {
        chara.eggDays += 1;
        if (chara.eggDays >= CONFIG.EGG_DAYS) {
          chara.hatched = true;
          chara.lv = 1;
          chara.maxLv = 1;
          chara.exp = 0;
          events.push({ type: 'hatch', date: dateStr });
        } else {
          events.push({ type: 'eggCrack', eggDays: chara.eggDays, date: dateStr });
        }
      } else {
        events.push({ type: 'dayClear', date: dateStr });
      }
      return events;
    }

    // サボった日（1つでも終わらなかった日）
    state.streak = 0;
    state.skipStreak += 1;

    if (!chara.hatched) {
      // 卵の間にサボると割れる
      state.history.push({ ...chara, end: 'eggBroken', endDate: dateStr });
      state.chara = Rules.newEgg(addDays(dateStr, 1));
      events.push({ type: 'eggBroken', unfinished, date: dateStr });
      return events;
    }

    const stageBefore = Rules.stageOf(chara).id;
    const drop = unfinished * CONFIG.PENALTY_PER_TASK * state.skipStreak;
    chara.lv -= drop;
    events.push({ type: 'lvDown', drop, unfinished, skipStreak: state.skipStreak, date: dateStr });

    if (chara.lv <= 0) {
      // Lvが0以下になったら死んで、新しい卵から
      state.history.push({ ...chara, lv: 0, end: 'died', endDate: dateStr });
      events.push({ type: 'died', name: chara.name || Rules.kindOf(chara).name, date: dateStr });
      state.chara = Rules.newEgg(addDays(dateStr, 1));
      return events;
    }
    const stageAfter = Rules.stageOf(chara);
    if (stageAfter.id !== stageBefore) events.push({ type: 'devolve', stage: stageAfter });
    return events;
  },

  // ---------- 中で使う道具 ----------
  _sizeOf(state, item) {
    if (item.size) return item.size;
    const list = item.type === 'task' ? state.tasks : state.routines;
    const found = list.find((x) => x.id === item.id);
    return found ? found.size : 'm';
  },

  _statusOf(state, item, today) {
    if (item.type === 'task') {
      const t = state.tasks.find((x) => x.id === item.id);
      return t ? t.status : 'todo';
    }
    return (state.routineLog[today] || {})[item.id] || 'todo';
  },
};
