// Xへの投稿リンクのテスト。`npm test` で動く
import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import { createInitialState } from './rules';
import { parseVisit, postUrl, shareText, shareUrl } from './share';

function chara(patch = {}) {
  return { ...createInitialState(new Date(2026, 11, 12)).chara, kind: 'mochidora', hatched: true, lv: 6, personality: 'ツンデレ', name: 'ひみつの名前', ...patch };
}
const open = (url: string) => parseVisit(new URL(url));

describe('Xへの投稿リンク', () => {
  it('リンクを開くと、投稿した人のキャラ・数・性格がわかる', () => {
    expect(open(shareUrl(chara(), 5))).toMatchObject({ kind: { id: 'mochidora' }, stage: { id: 'adult' }, count: 5, personality: 'ツンデレ' });
  });

  it('どの種類・どの姿でも、作ったリンクを読める', () => {
    for (const k of CONFIG.CHARA_KINDS)
      for (const s of CONFIG.STAGES) {
        const v = open(shareUrl(chara({ kind: k.id, hatched: s.id !== 'egg', lv: s.minLv }), 3));
        expect([v?.kind.id, v?.stage.id]).toEqual([k.id, s.id]);
      }
  });

  it('自分でつけた名前は、文章にもリンクにも入らない', () => {
    expect(decodeURIComponent(postUrl(chara(), 5))).not.toContain('ひみつの名前');
  });

  it('卵の性格は、リンクに入れない（生まれるまで ひみつ）', () => {
    const egg = chara({ hatched: false, lv: 0 });
    expect(shareUrl(egg, 2)).not.toContain('p=');
    expect(open(shareUrl(egg, 2))?.personality).toBeNull();
  });

  it('Xの文字数（全角140字。リンクは23字分）に おさまる', () => {
    for (const k of CONFIG.CHARA_KINDS) for (const s of CONFIG.STAGES) expect(shareText(chara({ kind: k.id, hatched: s.id !== 'egg', lv: s.minLv }), 99).length).toBeLessThan(120);
  });

  it('ふつうに開いたときや、おかしなリンクでは 何も出さない', () => {
    expect(open('https://example.com/pre-19/')).toBeNull();
    expect(open('https://example.com/pre-19/s-unknown-adult.html?n=5')).toBeNull();
    expect(open('https://example.com/pre-19/s-mochidora-adult.html?n=-5&p=99')).toMatchObject({ count: 0, personality: CONFIG.PERSONALITIES[0] });
  });
});
