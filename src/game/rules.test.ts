// ルールの自動テスト。`npm test` で動く
import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import { addDays } from './date';
import * as R from './rules';
import type { GameState } from './types';

const NOW = new Date(2026, 11, 7); // 2026-12-07（月）
const DAY0 = '2026-12-07';

function fresh(): GameState {
  return R.createInitialState(NOW);
}

function hatch(s: GameState, lv = 1) {
  Object.assign(s.chara, { hatched: true, lv, maxLv: lv, exp: 0, affection: CONFIG.AFFECTION_START });
  return s;
}

/** n日間、アプリを開いて毎日のルーティンをぜんぶ達成して日付を進める */
function clearDays(s: GameState, n: number) {
  for (let i = 0; i < n; i++) {
    R.login(s, NOW);
    for (const r of s.routines) R.setStatus(s, { type: 'routine', id: r.id }, 'done', NOW);
    s.dayOffset += 1;
    R.advanceTo(s, R.today(s, NOW));
  }
}

describe('達成とBP', () => {
  it('1つ終わるごとに同じBPがもらえ、全部終わるとボーナス', () => {
    const s = hatch(fresh());
    R.login(s, NOW);
    const a = R.addTask(s, { name: 'レポート', due: DAY0, tag: '勉強' });
    const b = R.addTask(s, { name: '洗濯', due: DAY0, tag: '生活' });
    R.setStatus(s, { type: 'task', id: a.id }, 'done', NOW);
    expect(s.bp).toBe(CONFIG.BP_PER_ITEM * 2); // ログイン＋1つ
    const ev = R.setStatus(s, { type: 'task', id: b.id }, 'done', NOW);
    expect(ev.map((e) => e.type)).toEqual(['done', 'allDone']);
    expect(s.bp).toBe(CONFIG.BP_PER_ITEM * 3 + CONFIG.ALL_DONE_BONUS);
  });

  it('卵の間はBPがもらえない', () => {
    const s = fresh();
    R.login(s, NOW);
    const a = R.addTask(s, { name: 'a', due: DAY0, tag: '勉強' });
    const ev = R.setStatus(s, { type: 'task', id: a.id }, 'done', NOW);
    expect(s.bp).toBe(0);
    expect(ev[0]).toEqual({ type: 'done', bp: 0 });
  });

  it('完了はボタンでは戻せず、メニューからだけ戻せる。BPとボーナスも返す', () => {
    const s = hatch(fresh());
    R.login(s, NOW);
    const a = R.addTask(s, { name: 'a', due: DAY0, tag: '勉強' });
    R.setStatus(s, { type: 'task', id: a.id }, 'done', NOW);
    const bp = s.bp;
    expect(R.setStatus(s, { type: 'task', id: a.id }, 'failed', NOW)).toEqual([]);
    expect(R.setStatus(s, { type: 'task', id: a.id }, 'todo', NOW)).toEqual([]);
    expect(s.bp).toBe(bp);
    R.setStatus(s, { type: 'task', id: a.id }, 'todo', NOW, true);
    expect(s.bp).toBe(CONFIG.BP_PER_ITEM); // ログインのぶんだけ
    expect(s.bonusGiven[DAY0]).toBe(false);
    // もう一度終わらせれば、またもらえる（くりかえしても増えない）
    R.setStatus(s, { type: 'task', id: a.id }, 'done', NOW);
    expect(s.bp).toBe(bp);
  });

  it('できなかったものは、いつでも完了に変えられる', () => {
    const s = hatch(fresh());
    const a = R.addTask(s, { name: 'a', due: DAY0, tag: '勉強' });
    R.setStatus(s, { type: 'task', id: a.id }, 'failed', NOW);
    expect(R.setStatus(s, { type: 'task', id: a.id }, 'todo', NOW)).toEqual([]);
    R.setStatus(s, { type: 'task', id: a.id }, 'done', NOW);
    expect(s.tasks[0].status).toBe('done');
    expect(s.bp).toBe(CONFIG.BP_PER_ITEM);
  });
});

describe('ログイン', () => {
  it('開くと自動で達成。1日1回だけ。連続日数を知らせる', () => {
    const s = hatch(fresh());
    const ev = R.login(s, NOW);
    expect(ev).toEqual([{ type: 'login', bp: CONFIG.BP_PER_ITEM, streak: 0 }]);
    expect(R.login(s, NOW)).toEqual([]);
    expect(R.itemsForDay(s, DAY0).map((i) => [i.type, i.status])).toEqual([['login', 'done']]);
  });

  it('ログインだけの日でも、全部できた日になる（ボーナスはなし）', () => {
    const s = hatch(fresh());
    clearDays(s, 1);
    expect(s.streak).toBe(1);
    expect(s.bonusGiven[DAY0]).toBeFalsy();
  });
});

describe('卵と孵化', () => {
  it('全部達成が3日続くと孵化してLv1', () => {
    const s = fresh();
    R.addRoutine(s, { name: '歯みがき', days: [0, 1, 2, 3, 4, 5, 6], tag: '生活' });
    clearDays(s, 2);
    expect(s.chara.hatched).toBe(false);
    expect(s.chara.eggDays).toBe(2);
    clearDays(s, 1);
    expect(s.chara.hatched).toBe(true);
    expect(s.chara.lv).toBe(1);
    expect(s.streak).toBe(3);
  });

  it('卵の間にサボると割れて新しい卵になる', () => {
    const s = fresh();
    R.addRoutine(s, { name: '歯みがき', days: [0, 1, 2, 3, 4, 5, 6], tag: '生活' });
    R.login(s, NOW);
    s.dayOffset = 1;
    const ev = R.advanceTo(s, R.today(s, NOW));
    expect(ev.map((e) => e.type)).toEqual(['eggBroken']);
    expect(s.history).toHaveLength(1);
    expect(s.chara.eggDays).toBe(0);
  });

  it('アプリを開かなかった日は「何もしなかった日」になる', () => {
    const s = fresh();
    s.dayOffset = 1;
    expect(R.advanceTo(s, R.today(s, NOW)).map((e) => e.type)).toEqual(['eggBroken']);
    expect(s.logins[DAY0]).toBe(false);
    expect(s.zeroStreak).toBe(1);
  });
});

describe('成長（BP → Lv → 姿）', () => {
  it('次のLvに必要なBPは、Lvが高いほど多い', () => {
    expect(R.expToNext(1)).toBe(CONFIG.EXP_BASE + CONFIG.EXP_STEP);
    expect(R.expToNext(10)).toBeGreaterThan(R.expToNext(2));
    expect(R.expTotal(3)).toBe(R.expToNext(1) + R.expToNext(2));
  });

  it('次のLvに必要なBPは 100＋20×Lv。成体 800、卒業（完全体）3,500、最終形態 8,400（12/11 夜 変更）', () => {
    expect(R.expToNext(1)).toBe(120);
    expect(R.expToNext(10)).toBe(300);
    const total = (id: string) => R.expTotal(CONFIG.STAGES.find((x) => x.id === id)!.minLv);
    expect(total('adult')).toBe(800);
    expect(total('complete')).toBe(3500);
    expect(total('final')).toBe(8400);
  });

  it('連続日数の きりのいい数字', () => {
    expect([3, 7, 10, 30, 100, 200].every(R.isStreakMilestone)).toBe(true);
    expect([0, 1, 2, 4, 11, 101].some(R.isStreakMilestone)).toBe(false);
  });

  it('BPを使うとたまっていき、Lvが上がる。区切りのLvで成体', () => {
    const adultLv = CONFIG.STAGES.find((x) => x.id === 'adult')!.minLv;
    const s = hatch(fresh(), adultLv - 1);
    s.chara.exp = R.expToNext(adultLv - 1) - 20;
    s.bp = 100;
    const ev = R.feed(s, 40);
    expect(ev.map((e) => e.type)).toEqual(['fed', 'levelUp', 'evolve']);
    expect(s.chara.lv).toBe(adultLv);
    expect(s.chara.exp).toBe(20);
    expect(s.bp).toBe(60);
    expect(R.stageOf(s.chara).id).toBe('adult');
  });

  it('段階は 卵 → 幼体 → 成体 → 完全体 → 最終形態（いちばん豪華なのが最終形態）', () => {
    expect(CONFIG.STAGES.filter((x) => !x.secret).map((x) => x.name)).toEqual(['卵', '幼体', '成体', '完全体', '最終形態']);
    expect(R.stageOf({ hatched: true, lv: CONFIG.STAGES[3].minLv }).id).toBe('complete');
    expect(R.stageOf({ hatched: true, lv: CONFIG.STAGES[4].minLv }).id).toBe('final');
    expect(R.stageOf({ hatched: false, lv: 0 }).id).toBe('egg');
    // Lv50 は ひみつの「超最終形態」（ver3）
    expect(R.stageOf({ hatched: true, lv: 50 }).id).toBe('ultimate');
    expect(CONFIG.STAGES.find((x) => x.id === 'ultimate')!.secret).toBe(true);
  });
});

describe('卒業とモンスター変更', () => {
  const completeLv = CONFIG.STAGES.find((x) => x.id === 'complete')!.minLv;
  const finalLv = CONFIG.STAGES.find((x) => x.id === 'final')!.minLv;

  function nearComplete() {
    const s = hatch(fresh(), completeLv - 1);
    Object.assign(s.chara, { kind: 'cookie', exp: R.expToNext(completeLv - 1) - 10 });
    s.bp = 100;
    return s;
  }

  it('3段階目（完全体）まで育てると、なかまに入って新しい卵がとどく（ちがう種類）', () => {
    const s = nearComplete();
    const ev = R.feed(s, 30);
    expect(ev.map((e) => e.type)).toEqual(['fed', 'levelUp', 'evolve', 'graduate']);
    expect(s.party).toHaveLength(1);
    expect(s.party[0].kind).toBe('cookie');
    expect(s.party[0].graduated).toBe(true);
    expect(s.chara.hatched).toBe(false);
    expect(s.chara.kind).not.toBe('cookie');
  });

  it('なかまの子に入れかえられる。卵もなかまに残る。育てつづけると最終形態', () => {
    const s = nearComplete();
    R.feed(s, 30);
    const egg = s.chara;
    R.switchChara(s, 0);
    expect(s.chara.kind).toBe('cookie');
    expect(s.party[0]).toBe(egg);
    // 卒業ずみの子は、もう一度卒業しない
    s.bp = R.expTotal(finalLv) - R.expTotal(s.chara.lv) - s.chara.exp;
    const ev = R.feed(s, s.bp);
    expect(ev.map((e) => e.type)).not.toContain('graduate');
    expect(R.stageOf(s.chara).id).toBe('final');
    expect(s.party).toHaveLength(1);
  });

  it('なかまは手に入れた順に並ぶ。交代しても順番は変わらない（ver6）', () => {
    const s = hatch(fresh());
    s.party = ['2026-12-05', '2026-12-01', '2026-12-03'].map((d) => R.newEgg(d));
    const days = () => R.partyInOrder(s).map((p) => p.chara.born);
    R.numberCharas(s); // 前のデータ: 届いた日の早い順に番号が付く
    expect(days()).toEqual(['2026-12-01', '2026-12-03', '2026-12-05']);
    R.switchChara(s, R.partyInOrder(s)[0].index); // いちばん古い子と交代
    R.numberCharas(s);
    expect(s.chara.born).toBe('2026-12-01');
    expect(days()).toEqual(['2026-12-03', '2026-12-05', DAY0]);
    s.party.push(s.chara);
    s.chara = R.newEgg('2026-12-01'); // あとから届いた子は、日付に関係なく最後の番号
    R.numberCharas(s);
    expect(s.chara.no).toBe(5);
  });

  it('性格は卵ごとにランダム', () => {
    const ps = new Set(Array.from({ length: 4 }, (_, i) => R.newEgg(DAY0, () => i / 4 + 0.01).personality));
    expect(ps.size).toBe(CONFIG.PERSONALITIES.length);
  });

  it('卵はエサを食べない。BPがないときもあげられない', () => {
    const s = fresh();
    s.bp = 100;
    expect(R.feed(s, 40)[0].type).toBe('cantFeedEgg');
    s.chara.hatched = true;
    s.bp = 0;
    expect(R.feed(s, 40)[0].type).toBe('noBp');
  });
});

describe('サボったとき（好感度）', () => {
  /** ログイン＋毎日のルーティン3つ（やることは毎日4つ） */
  function hatched(lv: number) {
    const s = hatch(fresh(), lv);
    for (const id of ['r1', 'r2', 'r3']) s.routines.push({ id, name: id, days: [0, 1, 2, 3, 4, 5, 6], tag: '生活' });
    return s;
  }
  /** 開いて、ルーティンを n こ終わらせて、次の日へ */
  function day(s: GameState, n: number) {
    R.login(s, NOW);
    s.routines.slice(0, n).forEach((r) => R.setStatus(s, { type: 'routine', id: r.id }, 'done', NOW));
    s.dayOffset += 1;
    return R.advanceTo(s, R.today(s, NOW));
  }

  it('Lvは下がらず、終わらなかった割合に合わせて好感度が下がる', () => {
    const s = hatched(12);
    const ev = day(s, 1); // 4つのうち2つ残した → 50%
    expect(ev.map((e) => e.type)).toEqual(['affectionDown']);
    expect(s.chara.lv).toBe(12);
    expect(s.chara.affection).toBe(CONFIG.AFFECTION_START - CONFIG.AFFECTION_DOWN_MAX / 2);
    expect(R.stageOf(s.chara).id).toBe('adult'); // 退化もしない
  });

  it('記録しなかったものは「できなかった」になる', () => {
    const s = hatched(5);
    day(s, 0);
    expect(s.routineLog[DAY0]).toEqual({ r1: 'failed', r2: 'failed', r3: 'failed' });
  });

  it('1つもやらない日が2日つづくと、好感度が残っていても いなくなる', () => {
    const s = hatched(30);
    s.dayOffset = 2; // 2日間 開かなかった
    const ev = R.advanceTo(s, R.today(s, NOW));
    expect(ev.map((e) => e.type)).toEqual(['affectionDown', 'affectionDown', 'left']);
    expect(ev.at(-1)).toMatchObject({ reason: 'zero' });
    expect(s.chara.hatched).toBe(false);
    expect(s.history[0].end).toBe('left');
    expect(s.history[0].lv).toBe(30);
  });

  it('少しずつ残す日がつづいて好感度が0になっても いなくなる', () => {
    const s = hatched(8);
    let ev: ReturnType<typeof day> = [];
    for (let i = 0; i < 20 && s.chara.hatched; i++) ev = day(s, 1);
    expect(ev.at(-1)).toMatchObject({ type: 'left', reason: 'affection' });
  });

  it('いなくなった子は家出する。ぜんぶ終わらせた日が7日たまると改心して なかまに帰ってくる（ver3）', () => {
    const s = hatched(30);
    s.dayOffset = 2;
    R.advanceTo(s, R.today(s, NOW));
    expect(s.away).toHaveLength(1);
    expect(s.away[0].chara.lv).toBe(30);
    // 新しい卵の3日（ぜんぶ終わらせる）＋ 4日
    const evs = [];
    for (let i = 0; i < CONFIG.RETURN_AFTER_CLEAR_DAYS; i++) {
      R.login(s, NOW);
      for (const r of s.routines) R.setStatus(s, { type: 'routine', id: r.id }, 'done', NOW);
      s.dayOffset += 1;
      evs.push(...R.advanceTo(s, R.today(s, NOW)));
    }
    expect(evs.filter((e) => e.type === 'returned')).toHaveLength(1);
    expect(s.away).toHaveLength(0);
    expect(s.party.at(-1)).toMatchObject({ lv: 30, affection: CONFIG.AFFECTION_RETURN, returned: true });
  });

  it('全部できた日は好感度が少しもどる（最大をこえない）', () => {
    const s = hatched(3);
    s.chara.affection = 50;
    clearDays(s, 1);
    expect(s.chara.affection).toBe(50 + CONFIG.AFFECTION_UP);
    s.chara.affection = CONFIG.AFFECTION_MAX;
    clearDays(s, 1);
    expect(s.chara.affection).toBe(CONFIG.AFFECTION_MAX);
  });
});

describe('期限切れのタスク', () => {
  it('次の日も残り、あとで終わらせると BPなし・好感度だけ上がる。その日のやることには数えない', () => {
    const s = hatch(fresh());
    s.chara.affection = 50;
    const a = R.addTask(s, { name: 'レポート', due: DAY0, tag: '勉強' });
    R.login(s, NOW);
    s.dayOffset = 1;
    R.advanceTo(s, R.today(s, NOW));
    const day1 = R.today(s, NOW);
    expect(R.expiredTasks(s, day1).map((t) => t.id)).toEqual([a.id]);
    expect(R.itemsForDay(s, day1).map((i) => i.type)).toEqual(['login']);

    const bp = s.bp;
    const aff = s.chara.affection;
    const ev = R.setStatus(s, { type: 'task', id: a.id }, 'done', NOW);
    expect(ev).toEqual([{ type: 'lateDone', affection: aff + CONFIG.AFFECTION_LATE }]);
    expect(s.bp).toBe(bp);
    expect(R.expiredTasks(s, day1)).toEqual([]);
    expect(R.itemsForDay(s, day1).map((i) => i.type)).toEqual(['login']);
  });
});

describe('その日のやること', () => {
  it('ログイン・その曜日のルーティン・期限が今日まで（過ぎたもの含む）のタスク', () => {
    const s = fresh();
    R.addRoutine(s, { name: '月曜だけ', days: [1], tag: '生活' });
    R.addRoutine(s, { name: '火曜だけ', days: [2], tag: '生活' });
    R.addTask(s, { name: '期限きょう', due: DAY0, tag: '勉強' });
    R.addTask(s, { name: '期限あした', due: addDays(DAY0, 1), tag: '勉強' });
    R.addTask(s, { name: '期限なし', due: null, tag: '勉強' });
    expect(R.itemsForDay(s, DAY0).map((i) => i.name)).toEqual([CONFIG.LOGIN_NAME, '月曜だけ', '期限きょう']);
  });
});

describe('図鑑の記録（ver4）', () => {
  it('卵・うまれた姿・進化した姿を、その日の日付と性格で記録する', () => {
    const s = R.createInitialState(new Date(2026, 11, 12));
    R.syncZukan(s, '2026-12-12');
    expect(s.zukan[R.zukanKey(s.chara.kind, 'egg')]?.date).toBe('2026-12-12');
    expect(s.zukan[R.zukanKey(s.chara.kind, 'baby')]).toBeUndefined();
    Object.assign(s.chara, { hatched: true, lv: 6, maxLv: 6, personality: 'おっとり' });
    R.syncZukan(s, '2026-12-15');
    expect(s.zukan[R.zukanKey(s.chara.kind, 'egg')]?.date).toBe('2026-12-12'); // 前の記録は そのまま
    expect(s.zukan[R.zukanKey(s.chara.kind, 'adult')]).toEqual({ date: '2026-12-15', personality: 'おっとり', name: '' });
    expect(s.zukan[R.zukanKey(s.chara.kind, 'complete')]).toBeUndefined();
  });
});

describe('とくべつな子・夜空の卵（12/12）', () => {
  const completeLv = CONFIG.STAGES.find((x) => x.id === 'complete')!.minLv;
  const special = CONFIG.CHARA_KINDS.find((k) => k.special)!.id;
  const others = CONFIG.CHARA_KINDS.filter((k) => !k.special).map((k) => k.id);

  /** kind の子を 完全体の1つ手前まで育てて、あと少しで卒業にする */
  function nearComplete(s: GameState, kind: string) {
    hatch(s, completeLv - 1);
    Object.assign(s.chara, { kind, exp: R.expToNext(completeLv - 1) - 10 });
    s.bp = 100;
  }

  it('ルーレット（ふつうの卵）には ぜったいに出ない', () => {
    for (let i = 0; i < 50; i++) expect(others).toContain(R.newEgg(DAY0, () => i / 50).kind);
  });

  it('5種類ぜんぶを完全体まで育てた次の卵だけ、夜空の卵がとどく。2回目はない', () => {
    const s = fresh();
    for (const [i, kind] of others.entries()) {
      nearComplete(s, kind);
      R.feed(s, 30);
      R.syncZukan(s, DAY0);
      if (i < others.length - 1) expect(s.chara.kind).not.toBe(special);
    }
    expect(s.chara.kind).toBe(special);
    expect(s.chara.hatched).toBe(false);
    expect(s.starEgg).toBe(true);
    // もう一度卒業しても、もう夜空の卵は来ない
    nearComplete(s, others[0]);
    R.feed(s, 30);
    expect(s.chara.kind).not.toBe(special);
  });

  it('5種類とも完全体まで育て終わっていたら、次の卵を待たずに届く。育てていた子は仲間に残る（ver5）', () => {
    const s = hatch(fresh(), 50);
    s.party = others.map((kind) => ({ ...s.chara, kind, lv: 50, maxLv: 50, graduated: true }));
    R.syncZukan(s, DAY0);
    const before = s.chara;
    expect(R.deliverSpecialEgg(s)).toEqual([{ type: 'starEgg' }]);
    expect(s.chara).toMatchObject({ kind: special, hatched: false });
    expect(s.party).toContain(before);
    expect(R.deliverSpecialEgg(s)).toEqual([]);
  });

  it('夜空の卵だけは、孵化まで7日かかる（ver7）', () => {
    const s = fresh();
    s.chara = R.takeSpecialEgg(s, 'star', DAY0);
    expect([0, 1, 2, 3, 4, 5, 6].map((d) => R.eggCracks(special, d))).toEqual([0, 0, 0, 1, 1, 2, 2]);
    expect([0, 1, 2].map((d) => R.eggCracks(others[0], d))).toEqual([0, 1, 2]);
    R.addRoutine(s, { name: '散歩', days: [0, 1, 2, 3, 4, 5, 6], tag: '運動' });
    clearDays(s, 6);
    expect(s.chara).toMatchObject({ kind: special, hatched: false, eggDays: 6 });
    clearDays(s, 1);
    expect(s.chara).toMatchObject({ kind: special, hatched: true, lv: 1 });
  });

  it('4種類だけでは とどかない', () => {
    const s = fresh();
    for (const kind of others.slice(0, -1)) s.zukan[R.zukanKey(kind, 'complete')] = { date: DAY0, personality: 'げんき', name: '' };
    expect(R.starEggReady(s)).toBe(false);
    s.zukan[R.zukanKey(others.at(-1)!, 'complete')] = { date: DAY0, personality: 'げんき', name: '' };
    expect(R.starEggReady(s)).toBe(true);
  });

  it('ホシマジョを完全体まで育てた次の卵だけ、太陽の卵がとどく。2回目はない。孵化は7日', () => {
    const sun = R.specialKind('sun').id;
    const s = fresh();
    s.starEgg = true;
    nearComplete(s, special);
    expect(R.sunEggReady(s)).toBe(false);
    R.feed(s, 30);
    expect(s.chara).toMatchObject({ kind: sun, hatched: false });
    expect(s.sunEgg).toBe(true);
    expect(R.eggDaysOf(sun)).toBe(CONFIG.EGG_DAYS_SPECIAL);
    nearComplete(s, others[0]);
    R.feed(s, 30);
    expect(others).toContain(s.chara.kind);
  });

  it('太陽の卵が入る前にホシマジョを育て終わっていたデータでも、太陽の卵が届く', () => {
    const s = hatch(fresh(), 5);
    s.starEgg = true;
    s.zukan[R.zukanKey(special, 'complete')] = { date: DAY0, personality: 'げんき', name: '' };
    const before = s.chara;
    expect(R.deliverSpecialEgg(s)).toEqual([{ type: 'starEgg' }]);
    expect(s.chara.kind).toBe(R.specialKind('sun').id);
    expect(s.party).toContain(before);
    expect(R.deliverSpecialEgg(s)).toEqual([]);
  });
});

describe('はじめての人のルーティン', () => {
  it('毎日のルーティンが最初から入り、開くだけの日は「全部できた日」にならない', () => {
    const s = fresh();
    R.addStarterRoutines(s);
    expect(s.routines.map((r) => r.name)).toEqual(CONFIG.STARTER_ROUTINES.map((r) => r.name));
    expect(R.itemsForDay(s, DAY0).filter((i) => i.type === 'routine')).toHaveLength(CONFIG.STARTER_ROUTINES.length);
    clearDays(s, 1);
    expect(s.streak).toBe(1);
    R.login(s, NOW);
    s.dayOffset += 1;
    R.advanceTo(s, R.today(s, NOW));
    expect(s.streak).toBe(0);
  });

  it('ルーティンがある人・説明をもう一度見ている人には足さない', () => {
    const s = fresh();
    R.addStarterRoutines(s);
    R.addStarterRoutines(s);
    expect(s.routines).toHaveLength(CONFIG.STARTER_ROUTINES.length);
    s.settings.userName = 'たろう';
    s.routines = []; // 自分で消した
    R.addStarterRoutines(s);
    expect(s.routines).toEqual([]);
  });
});
