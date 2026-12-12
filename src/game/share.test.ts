// Xへの投稿リンクのテスト。`npm test` で動く
import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import { createInitialState, login, setStatus } from './rules';
import { parseVisit, postUrl, shareText, shareUrl, todayAchievement } from './share';

function chara(patch = {}) {
  return { ...createInitialState(new Date(2026, 11, 12)).chara, kind: 'mochidora', hatched: true, lv: 6, personality: 'ツンデレ', name: 'ひみつの名前', ...patch };
}
const open = (url: string) => parseVisit(new URL(url));

describe('Xへの投稿リンク', () => {
  it('リンクを開くと、投稿した人のキャラ・数・性格がわかる', () => {
    expect(open(shareUrl(chara(), { count: 5, all: true }))).toMatchObject({ kind: { id: 'mochidora' }, stage: { id: 'adult' }, count: 5, personality: 'ツンデレ' });
  });

  it('どの種類・どの姿でも、作ったリンクを読める', () => {
    for (const k of CONFIG.CHARA_KINDS)
      for (const s of CONFIG.STAGES) {
        const v = open(shareUrl(chara({ kind: k.id, hatched: s.id !== 'egg', lv: s.minLv }), { count: 3, all: true }));
        expect([v?.kind.id, v?.stage.id]).toEqual([k.id, s.id]);
      }
  });

  it('自分でつけた名前は、文章にもリンクにも入らない', () => {
    expect(decodeURIComponent(postUrl(chara(), { count: 5, all: true }))).not.toContain('ひみつの名前');
  });

  it('卵の性格は、リンクに入れない（生まれるまで ひみつ）', () => {
    const egg = chara({ hatched: false, lv: 0 });
    expect(shareUrl(egg, { count: 2, all: true })).not.toContain('p=');
    expect(open(shareUrl(egg, { count: 2, all: true }))?.personality).toBeNull();
  });

  it('Xの文字数（全角140字。リンクは23字分）に おさまる', () => {
    for (const k of CONFIG.CHARA_KINDS) for (const s of CONFIG.STAGES) expect(shareText(chara({ kind: k.id, hatched: s.id !== 'egg', lv: s.minLv }), { count: 99, all: true }).length).toBeLessThan(120);
  });

  it('ふつうに開いたときや、おかしなリンクでは 何も出さない', () => {
    expect(open('https://example.com/pre-19/')).toBeNull();
    expect(open('https://example.com/pre-19/s-unknown-adult.html?n=5')).toBeNull();
    expect(open('https://example.com/pre-19/s-mochidora-adult.html?n=-5&p=99')).toMatchObject({ count: 0, personality: CONFIG.PERSONALITIES[0] });
  });

  it('何も終わっていなければ ボタンを出さず、途中でも 全部でも投稿できる（ログインは数えない）', () => {
    const now = new Date(2026, 11, 12);
    const s = createInitialState(now);
    s.routines = ['a', 'b'].map((id) => ({ id, name: id, tag: '生活', days: [0, 1, 2, 3, 4, 5, 6] }));
    login(s, now);
    expect(todayAchievement(s, now)).toBeNull();
    setStatus(s, { type: 'routine', id: 'a' }, 'done', now);
    const half = todayAchievement(s, now)!;
    expect(half).toEqual({ count: 1, all: false });
    expect(shareText(chara(), half)).not.toContain('全部');
    expect(open(shareUrl(chara(), half))).toMatchObject({ count: 1, all: false });
    setStatus(s, { type: 'routine', id: 'b' }, 'done', now);
    expect(todayAchievement(s, now)).toEqual({ count: 2, all: true });
    expect(open(shareUrl(chara(), { count: 2, all: true }))?.all).toBe(true);
  });
});
