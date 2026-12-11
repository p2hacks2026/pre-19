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

/** n日間、毎日のルーティンをぜんぶ達成して日付を進める */
function clearDays(s: GameState, n: number) {
  for (let i = 0; i < n; i++) {
    for (const r of s.routines) R.setStatus(s, { type: 'routine', id: r.id }, 'done', NOW);
    s.dayOffset += 1;
    R.advanceTo(s, R.today(s, NOW));
  }
}

describe('達成とBP', () => {
  it('1つ終わるごとに同じBPがもらえ、全部終わるとボーナス', () => {
    const s = fresh();
    const a = R.addTask(s, { name: 'レポート', due: DAY0, tag: '勉強' });
    const b = R.addTask(s, { name: '洗濯', due: DAY0, tag: '生活' });
    R.setStatus(s, { type: 'task', id: a.id }, 'done', NOW);
    expect(s.bp).toBe(CONFIG.BP_PER_ITEM);
    const ev = R.setStatus(s, { type: 'task', id: b.id }, 'done', NOW);
    expect(ev.map((e) => e.type)).toEqual(['done', 'allDone']);
    expect(s.bp).toBe(CONFIG.BP_PER_ITEM * 2 + CONFIG.ALL_DONE_BONUS);
  });

  it('達成を取り消すとBPが戻る', () => {
    const s = fresh();
    const a = R.addTask(s, { name: 'a', due: null, tag: '勉強' });
    R.setStatus(s, { type: 'task', id: a.id }, 'done', NOW);
    R.setStatus(s, { type: 'task', id: a.id }, 'todo', NOW);
    expect(s.bp).toBe(0);
    expect(s.totalDone).toBe(0);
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
    s.dayOffset = 1;
    const ev = R.advanceTo(s, R.today(s, NOW));
    expect(ev.map((e) => e.type)).toEqual(['eggBroken']);
    expect(s.history).toHaveLength(1);
    expect(s.chara.eggDays).toBe(0);
  });

  it('やることが0件の日は数えない', () => {
    const s = fresh();
    s.dayOffset = 3;
    expect(R.advanceTo(s, R.today(s, NOW))).toEqual([]);
    expect(s.streak).toBe(0);
    expect(s.skipStreak).toBe(0);
  });
});

describe('成長（BP → Lv → 姿）', () => {
  it('BPを使うとたまっていき、Lvが上がる。区切りのLvで成体', () => {
    const adultLv = CONFIG.STAGES.find((x) => x.id === 'adult')!.minLv;
    const s = fresh();
    Object.assign(s.chara, { hatched: true, lv: adultLv - 1, maxLv: adultLv - 1, exp: 80 });
    s.bp = 100;
    const ev = R.feed(s, 40);
    expect(ev.map((e) => e.type)).toEqual(['fed', 'levelUp', 'evolve']);
    expect(s.chara.lv).toBe(adultLv);
    expect(s.chara.exp).toBe(20);
    expect(s.bp).toBe(60);
    expect(R.stageOf(s.chara).id).toBe('adult');
  });

  it('段階は 卵 → 幼体 → 成体 → 最終形態 → 完全体', () => {
    expect(CONFIG.STAGES.map((x) => x.name)).toEqual(['卵', '幼体', '成体', '最終形態', '完全体']);
    const final = CONFIG.STAGES[3].minLv;
    expect(R.stageOf({ hatched: true, lv: final }).id).toBe('final');
    expect(R.stageOf({ hatched: true, lv: CONFIG.STAGES[4].minLv }).id).toBe('complete');
    expect(R.stageOf({ hatched: false, lv: 0 }).id).toBe('egg');
  });
});

describe('卒業とモンスター変更', () => {
  const finalLv = CONFIG.STAGES.find((x) => x.id === 'final')!.minLv;
  const completeLv = CONFIG.STAGES.find((x) => x.id === 'complete')!.minLv;

  function nearFinal() {
    const s = fresh();
    Object.assign(s.chara, { kind: 'cookie', hatched: true, lv: finalLv - 1, maxLv: finalLv - 1, exp: 90 });
    s.bp = 100;
    return s;
  }

  it('最終形態まで育てると、なかまに入って新しい卵がとどく（ちがう種類）', () => {
    const s = nearFinal();
    const ev = R.feed(s, 30);
    expect(ev.map((e) => e.type)).toEqual(['fed', 'levelUp', 'evolve', 'graduate']);
    expect(s.party).toHaveLength(1);
    expect(s.party[0].kind).toBe('cookie');
    expect(s.party[0].graduated).toBe(true);
    expect(s.chara.hatched).toBe(false);
    expect(s.chara.kind).not.toBe('cookie');
  });

  it('なかまの子に入れかえられる。卵もなかまに残る。育てつづけると完全体', () => {
    const s = nearFinal();
    R.feed(s, 30);
    const egg = s.chara;
    R.switchChara(s, 0);
    expect(s.chara.kind).toBe('cookie');
    expect(s.party[0]).toBe(egg);
    // 卒業ずみの子は、もう一度卒業しない
    s.bp = (completeLv - s.chara.lv) * CONFIG.EXP_PER_LV;
    const ev = R.feed(s, s.bp);
    expect(ev.map((e) => e.type)).not.toContain('graduate');
    expect(R.stageOf(s.chara).id).toBe('complete');
    expect(s.party).toHaveLength(1);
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

describe('サボったとき（親密度）', () => {
  function hatched(lv: number) {
    const s = fresh();
    Object.assign(s.chara, { hatched: true, lv, maxLv: lv, affection: CONFIG.AFFECTION_START });
    s.routines.push({ id: 'r1', name: 'a', days: [0, 1, 2, 3, 4, 5, 6], tag: '生活' });
    s.routines.push({ id: 'r2', name: 'b', days: [0, 1, 2, 3, 4, 5, 6], tag: '生活' });
    return s;
  }
  const drop2 = CONFIG.AFFECTION_DOWN_BASE + CONFIG.AFFECTION_DOWN_PER_ITEM * 2;

  it('Lvは下がらず、残した個数に合わせて親密度が下がる', () => {
    const s = hatched(12);
    s.dayOffset = 1;
    const ev = R.advanceTo(s, R.today(s, NOW));
    expect(ev.map((e) => e.type)).toEqual(['affectionDown']);
    expect(s.chara.lv).toBe(12);
    expect(s.chara.affection).toBe(CONFIG.AFFECTION_START - drop2);
    expect(R.stageOf(s.chara).id).toBe('adult'); // 退化もしない
  });

  it('記録しなかったものは「できなかった」になる', () => {
    const s = hatched(5);
    s.dayOffset = 1;
    R.advanceTo(s, R.today(s, NOW));
    expect(s.routineLog[DAY0]).toEqual({ r1: 'failed', r2: 'failed' });
  });

  it('何日もサボって親密度が0になると、愛想をつかしていなくなる → 新しい卵', () => {
    const s = hatched(30);
    const days = Math.ceil(CONFIG.AFFECTION_START / drop2);
    s.dayOffset = days;
    const ev = R.advanceTo(s, R.today(s, NOW));
    expect(ev.at(-1)!.type).toBe('left');
    expect(ev.filter((e) => e.type === 'affectionDown')).toHaveLength(days);
    expect(s.chara.hatched).toBe(false);
    expect(s.chara.affection).toBe(CONFIG.AFFECTION_START);
    expect(s.history[0].end).toBe('left');
    expect(s.history[0].lv).toBe(30);
  });

  it('全部できた日は親密度が少しもどる（最大をこえない）', () => {
    const s = hatched(3);
    s.chara.affection = 50;
    clearDays(s, 1);
    expect(s.chara.affection).toBe(50 + CONFIG.AFFECTION_UP);
    s.chara.affection = CONFIG.AFFECTION_MAX;
    clearDays(s, 1);
    expect(s.chara.affection).toBe(CONFIG.AFFECTION_MAX);
  });
});

describe('その日のやること', () => {
  it('その曜日のルーティンと、期限が今日まで（過ぎたもの含む）のタスク', () => {
    const s = fresh();
    R.addRoutine(s, { name: '月曜だけ', days: [1], tag: '生活' });
    R.addRoutine(s, { name: '火曜だけ', days: [2], tag: '生活' });
    R.addTask(s, { name: '期限きょう', due: DAY0, tag: '勉強' });
    R.addTask(s, { name: '期限あした', due: addDays(DAY0, 1), tag: '勉強' });
    R.addTask(s, { name: '期限なし', due: null, tag: '勉強' });
    expect(R.itemsForDay(s, DAY0).map((i) => i.name)).toEqual(['月曜だけ', '期限きょう']);
  });
});
