// =============================================================
// Other.tsx  その他タブ
// キャラのプロフィール・記録・設定・これまで育てたキャラ・デモ用ボタン
// TODO:
//   - 性格・着せ替えを選ぶ画面
//   - キャラの設定の文章
// =============================================================

import { useState } from 'react';
import { CharaArt } from '../chara/CharaArt';
import { playSound } from '../chara/sfx';
import { stage } from '../chara/stage';
import { Card, inputClass, MainButton, PageTitle } from '../components/ui';
import { CONFIG } from '../game/config';
import { formatDate } from '../game/date';
import * as Rules from '../game/rules';
import type { GameEvent } from '../game/types';
import { act, getState, resetAll, useGame } from '../store';

// リアクション確認ボタン。見た目だけ再生する（データは変えない）
const PREVIEWS: { label: string; events: () => GameEvent[] }[] = [
  { label: '小タスク', events: () => [{ type: 'done', size: 's', bp: 10 }] },
  { label: '中タスク', events: () => [{ type: 'done', size: 'm', bp: 30 }] },
  { label: '大タスク', events: () => [{ type: 'done', size: 'l', bp: 60 }] },
  { label: '全部達成', events: () => [{ type: 'allDone', bp: 50 }] },
  { label: 'できなかった', events: () => [{ type: 'failed' }] },
  { label: 'エサ', events: () => [{ type: 'fed', amount: 40 }] },
  { label: 'Lvアップ', events: () => [{ type: 'levelUp', lv: getState().chara.lv + 1 }] },
  { label: '孵化', events: () => [{ type: 'hatch', date: '' }] },
  { label: 'Lvダウン', events: () => [{ type: 'lvDown', drop: 10, unfinished: 2, skipStreak: 1, date: '' }] },
  { label: 'いなくなる', events: () => [{ type: 'died', name: Rules.charaName(getState().chara), date: '' }] },
];

export function Other({ goHome }: { goHome: () => void }) {
  const state = useGame();
  const chara = state.chara;
  const kind = Rules.kindOf(chara);
  const [name, setName] = useState(chara.name);

  return (
    <div className="space-y-4">
      <PageTitle>その他</PageTitle>

      <Card className="flex items-center gap-4">
        <CharaArt chara={chara} className="size-24 shrink-0" />
        <div className="min-w-0">
          <div className="truncate text-xl font-black">{Rules.charaName(chara)}</div>
          <div className="text-sm text-sub">
            {chara.hatched ? `${kind.name}・` : ''}
            {Rules.stageOf(chara).name}
            {chara.hatched ? `・Lv.${chara.lv}` : ''}
          </div>
          <div className="text-sm text-sub">性格: {chara.personality}</div>
        </div>
      </Card>

      <Card>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            act((s) => {
              s.chara.name = name.trim();
            });
          }}
        >
          <label className="flex-1 space-y-1.5">
            <span className="text-sm font-bold text-sub">なまえ</span>
            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={12}
              placeholder={chara.hatched ? kind.name : ''}
              disabled={!chara.hatched}
            />
          </label>
          <MainButton type="submit" disabled={!chara.hatched || name.trim() === chara.name}>
            変更
          </MainButton>
        </form>
        {!chara.hatched && <p className="mt-2 text-xs text-sub">うまれたら名前をつけられます</p>}
      </Card>

      <Card>
        <h2 className="mb-3 font-black">記録</h2>
        <dl className="grid grid-cols-2 gap-2">
          <Stat label="持っているBP" value={`${state.bp}`} />
          <Stat label="達成した数" value={`${state.totalDone}`} />
          <Stat label="連続日数" value={`${state.streak}日`} />
          <Stat label="さいこう記録" value={`${state.bestStreak}日`} />
        </dl>
      </Card>

      {state.history.length > 0 && (
        <Card>
          <h2 className="mb-3 font-black">これまで育てたキャラ</h2>
          <ul className="space-y-2">
            {[...state.history].reverse().map((c, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                <CharaArt chara={c} face="sad" className="size-10 shrink-0 opacity-70" />
                <span className="flex-1">
                  <span className="font-bold">{Rules.charaName(c)}</span>
                  <span className="block text-xs text-sub">
                    {c.end === 'died' ? `最高 Lv.${c.maxLv}・いなくなった` : '卵のまま割れた'}（{formatDate(c.endDate)}）
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <h2 className="mb-2 font-black">設定</h2>
        <label className="flex items-center justify-between py-1">
          <span>効果音</span>
          <input
            type="checkbox"
            className="size-5 accent-main"
            checked={state.settings.sound}
            onChange={(e) => {
              const on = e.target.checked;
              act((s) => {
                s.settings.sound = on;
              });
              if (on) playSound('pop', true);
            }}
          />
        </label>
      </Card>

      <Card>
        <h2 className="font-black">リアクション確認（発表・開発用）</h2>
        <p className="mb-3 text-xs text-sub">押すとホームに移って、キャラが反応します。データは変わりません</p>
        <div className="flex flex-wrap gap-2">
          {PREVIEWS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                stage.enqueue(p.events(), structuredClone(getState().chara), null);
                goHome();
              }}
              className="rounded-full bg-bg px-3 py-1.5 text-sm font-bold hover:bg-line"
            >
              {p.label}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="font-black">デモ・開発用</h2>
        <p className="mb-3 text-xs text-sub">
          アプリの中の日付: {formatDate(Rules.today(state))}（{state.dayOffset}日進めている）
          <br />
          数字（BP・Lvの区切り・サボったときの下がり方）は src/game/config.ts で変えられます。1Lvに必要なEXP: {CONFIG.EXP_PER_LV}
        </p>
        <MainButton
          tone="danger"
          className="w-full"
          onClick={() => {
            if (!confirm('タスク・キャラ・記録をすべて消して、最初からにします。よろしいですか？')) return;
            resetAll();
            goHome();
          }}
        >
          データを全部消す
        </MainButton>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-bg px-3 py-2">
      <dt className="text-xs text-sub">{label}</dt>
      <dd className="tabular text-xl font-black">{value}</dd>
    </div>
  );
}
