// =============================================================
// Other.tsx  その他タブ（Figma「画面案 v3実験」のプロフィール・歴代の達成タスク・設定）
//   プロフィール … 名前とパートナーのキャラ、Lv・BP・連続日数、タグごとの達成数、キャラの情報、
//                  なかま（モンスター変更: 最終形態まで育てたキャラと入れかえられる）
//   歴代の達成タスク … これまでに完了したものを月ごとに新しい順。タグで絞りこめる
//   設定（右上の歯車）… 名前、キャラの性格と驚き方、見た目（ダーク・色・文字の大きさ）、データの書き出し・読み込み、発表用のボタン
// =============================================================

import { useRef, useState } from 'react';
import { CharaArt } from '../chara/CharaArt';
import { persona } from '../chara/serifs';
import { stage } from '../chara/stage';
import { CheckCircle } from '../components/ItemRow';
import { BangBadge, Icon, InfinityMark } from '../components/icons';
import { markOnboarded, resetOnboarding } from '../components/Onboarding';
import { accentOf, ACCENTS } from '../components/theme';
import { Card, inputClass, ListRow, MainButton, PageTitle, Segmented, TagChip } from '../components/ui';
import { CONFIG, tagStyle } from '../game/config';
import { daysBetween, formatDate, parseDate } from '../game/date';
import * as Rules from '../game/rules';
import { saveState } from '../game/storage';
import type { GameState } from '../game/types';
import { act, getState, nextDay, resetAll, useGame } from '../store';
import { Hearts } from './Home';

type View = 'profile' | 'history' | 'settings';

export function Other({ goHome, restart }: { goHome: () => void; restart: () => void }) {
  const [view, setView] = useState<View>('profile');
  if (view === 'history') return <History back={() => setView('profile')} />;
  if (view === 'settings') return <Settings back={() => setView('profile')} goHome={goHome} restart={restart} />;
  return <Profile openHistory={() => setView('history')} openSettings={() => setView('settings')} goHome={goHome} />;
}

const wrap = 'px-5 pt-[calc(env(safe-area-inset-top)+20px)]';

/** これまでに完了したもの（タスクとルーティン）。新しい順 */
function doneLog(state: GameState) {
  const list: { key: string; name: string; tag: string; date: string }[] = [];
  for (const t of state.tasks) if (t.status === 'done' && t.doneDate) list.push({ key: `t-${t.id}`, name: t.name, tag: t.tag, date: t.doneDate });
  for (const [date, rec] of Object.entries(state.routineLog)) {
    for (const [id, st] of Object.entries(rec)) {
      if (st !== 'done') continue;
      const r = state.routines.find((x) => x.id === id);
      if (r) list.push({ key: `r-${id}-${date}`, name: r.name, tag: r.tag, date });
    }
  }
  return list.sort((a, b) => b.date.localeCompare(a.date));
}

function countByTag(log: { tag: string }[]) {
  const m = new Map<string, number>();
  for (const x of log) m.set(x.tag, (m.get(x.tag) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

// ---------- プロフィール ----------

function Profile({ openHistory, openSettings, goHome }: { openHistory: () => void; openSettings: () => void; goHome: () => void }) {
  const state = useGame();
  const chara = state.chara;
  const today = Rules.today(state);
  const kind = Rules.kindOf(chara);
  const log = doneLog(state);
  const byTag = countByTag(log).slice(0, 4);
  const max = byTag[0]?.[1] ?? 1;

  return (
    <div className={wrap}>
      <div className="relative text-center">
        <button
          type="button"
          onClick={openSettings}
          aria-label="設定"
          className="absolute top-0 right-0 grid size-10 place-items-center rounded-full border border-line bg-card text-ink2 shadow-[var(--shadow-soft)]"
        >
          <Icon name="gear" className="size-[22px]" />
        </button>
        <h1 className="pt-1 text-2xl font-black">{state.settings.userName || 'あなた'}</h1>
        <p className="text-xs text-sub">パートナー：{Rules.charaName(chara)}</p>
        <CharaArt chara={chara} className="mx-auto mt-2 w-[130px]" />
      </div>

      <div className="-mx-5 mt-3 flex items-center justify-center gap-7 border-t border-line py-3.5 text-[length:calc(15px*var(--fs))] font-bold">
        <span className="flex items-center gap-1.5">
          <Icon name="star" className="size-[18px] text-gold" />
          <span className="tabular">{chara.hatched ? `Lv.${chara.lv}` : '卵'}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <BangBadge size={20} />
          <span className="tabular">{state.bp} BP</span>
        </span>
        <span className="flex items-center gap-1.5">
          <InfinityMark className="w-[18px]" />
          <span className="tabular">{state.streak}日</span>
        </span>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-[length:calc(15px*var(--fs))] font-black">歴代の達成タスク</h2>
          <button type="button" onClick={openHistory} className="text-xs font-bold text-blue">
            すべて見る ›
          </button>
        </div>
        <p className="mt-1 text-[length:calc(22px*var(--fs))] font-black">
          これまでに <span className="tabular">{state.totalDone}</span>件
        </p>
        {byTag.length > 0 && (
          <ul className="mt-2 space-y-2">
            {byTag.map(([tag, n]) => (
              <li key={tag} className="flex items-center gap-3 text-xs">
                <span className="w-10 shrink-0 font-bold text-ink2">{tag}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-gauge-bg">
                  <span className="block h-full rounded-full" style={{ width: `${(n / max) * 100}%`, background: tagStyle(tag).fg }} />
                </span>
                <span className="tabular w-9 text-right text-mute">{n}件</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-3">
        <h2 className="mb-1 text-[length:calc(15px*var(--fs))] font-black">キャラの情報</h2>
        <dl className="text-[length:calc(13px*var(--fs))]">
          <Info label="種類" value={chara.hatched ? kind.name : '？？？（まだ卵）'} />
          <Info label="姿" value={Rules.stageOf(chara).name} />
          <Info label={chara.hatched ? '誕生日' : '卵がとどいた日'} value={formatDate(chara.born)} />
          <Info label="いっしょにいる日数" value={`${daysBetween(chara.born, today) + 1}日`} />
          <Info label="性格" value={chara.hatched ? `${chara.personality}（${persona(chara).about}）` : '？？？（うまれてからのお楽しみ）'} />
          {chara.hatched && (
            <div className="flex justify-between gap-3 py-1.5">
              <dt className="text-sub">親密度</dt>
              <dd>
                <Hearts affection={chara.affection} className="text-sm" />
              </dd>
            </div>
          )}
        </dl>
        {chara.hatched && (
          <div className="mt-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-sub">次のLvまで</span>
              <span className="tabular font-bold">
                {chara.exp} / {CONFIG.EXP_PER_LV}
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded bg-gauge-bg">
              <div className="h-full rounded bg-gauge" style={{ width: `${(chara.exp / CONFIG.EXP_PER_LV) * 100}%` }} />
            </div>
          </div>
        )}
      </Card>

      <Party goHome={goHome} />

      {state.history.length > 0 && (
        <Card className="mt-3">
          <h2 className="mb-2 text-[length:calc(15px*var(--fs))] font-black">これまで育てたキャラ</h2>
          <ul className="space-y-2">
            {[...state.history].reverse().map((c, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                <CharaArt chara={c} face="sad" className="size-10 shrink-0 opacity-70" />
                <span className="flex-1">
                  <span className="font-bold">{Rules.charaName(c)}</span>
                  <span className="block text-xs text-sub">
                    {c.end === 'eggBroken' ? '卵のまま割れた' : `最高 Lv.${c.maxLv}・愛想をつかして いなくなった`}（{formatDate(c.endDate)}）
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

/** なかま（モンスター変更）。最終形態まで育てたキャラは ここに入り、いつでも入れかえられる */
function Party({ goHome }: { goHome: () => void }) {
  const state = useGame();
  return (
    <Card className="mt-3">
      <h2 className="text-[length:calc(15px*var(--fs))] font-black">なかま・モンスター変更</h2>
      {state.party.length === 0 ? (
        <p className="mt-1 text-xs text-sub">
          最終形態まで育てると、なかまに入って 新しい卵がもらえるよ。
          <br />
          なかまの子には、ここでいつでも こうたいできる。
        </p>
      ) : (
        <>
          <p className="mt-0.5 mb-2 text-xs text-sub">押すと、いま育てている子と こうたいするよ（育てとちゅうの子も そのまま残る）</p>
          <ul className="space-y-2">
            {state.party.map((c, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    act((s) => Rules.switchChara(s, i));
                    goHome();
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl bg-bg px-3 py-2 text-left text-sm transition-colors hover:bg-line2"
                >
                  <CharaArt chara={c} className="size-12 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{Rules.charaName(c)}</span>
                    <span className="block text-xs text-sub">
                      {c.hatched ? `${Rules.stageOf(c).name}・Lv.${c.lv}・${c.personality}` : `卵（${c.eggDays}/${CONFIG.EGG_DAYS}日）`}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-blue-strong px-3 py-1 text-xs font-bold text-white">こうたい</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 py-1.5">
      <dt className="text-sub">{label}</dt>
      <dd className="text-right font-bold">{value}</dd>
    </div>
  );
}

// ---------- 歴代の達成タスク ----------

function History({ back }: { back: () => void }) {
  const state = useGame();
  const [tag, setTag] = useState('すべて');
  const log = doneLog(state);
  const byTag = countByTag(log);
  const list = log.filter((x) => tag === 'すべて' || x.tag === tag);

  const months = new Map<string, typeof list>();
  for (const x of list) {
    const k = x.date.slice(0, 7);
    if (!months.has(k)) months.set(k, []);
    months.get(k)!.push(x);
  }

  return (
    <div className={wrap}>
      <PageTitle back={{ label: 'プロフィール', onClick: back }}>達成したタスク</PageTitle>
      <p className="-mt-2 mb-3 text-sm text-sub">
        これまでに <span className="tabular text-2xl font-black text-ink">{log.length}</span> 件
      </p>
      <div className="no-scrollbar -mx-5 mb-4 flex gap-1.5 overflow-x-auto px-5 pb-1">
        {[['すべて', log.length] as const, ...byTag].map(([t, n]) => {
          const on = tag === t;
          const c = t === 'すべて' ? { bg: '#e8f2ff', fg: '#2f5bd8' } : tagStyle(t);
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTag(t)}
              aria-pressed={on}
              className="shrink-0 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap"
              style={on ? { background: c.fg, color: '#fff' } : { background: c.bg, color: c.fg }}
            >
              {t} {n}
            </button>
          );
        })}
      </div>
      {list.length === 0 && <p className="py-8 text-center text-sm text-sub">まだありません。タスクを完了するとここに残ります</p>}
      {[...months.entries()].map(([k, xs]) => (
        <section key={k} className="mb-4">
          <h2 className="mb-1 flex items-baseline gap-1.5 border-b border-line pb-1.5">
            <span className="text-[length:calc(15px*var(--fs))] font-black">{Number(k.slice(5))}月</span>
            <span className="text-xs text-mute">{xs.length}件</span>
          </h2>
          <ul>
            {xs.map((x) => {
              const d = parseDate(x.date);
              return (
                <li key={x.key} className="flex items-center gap-2.5 border-b border-line/60 py-2.5 last:border-b-0">
                  <CheckCircle status="done" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{x.name}</span>
                    <TagChip tag={x.tag} />
                  </span>
                  <span className="tabular text-xs text-mute">
                    {d.getMonth() + 1}/{d.getDate()}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

// ---------- 設定 ----------

function Settings({ back, goHome, restart }: { back: () => void; goHome: () => void; restart: () => void }) {
  const state = useGame();
  const chara = state.chara;
  const [userName, setUserName] = useState(state.settings.userName ?? '');
  const [charaName, setCharaName] = useState(chara.name);

  return (
    <div className={wrap}>
      <PageTitle back={{ label: 'その他', onClick: back }}>設定</PageTitle>

      <h2 className="mb-1 text-[length:calc(13px*var(--fs))] font-bold text-ink2">プロフィール</h2>
      <div className="mb-5 space-y-2">
        <NameField
          label="あなたの名前"
          value={userName}
          placeholder="あなた"
          onChange={setUserName}
          saved={state.settings.userName ?? ''}
          onSave={(v) =>
            act((s) => {
              s.settings.userName = v;
            })
          }
        />
        <NameField
          label="キャラの名前"
          value={charaName}
          placeholder={chara.hatched ? Rules.kindOf(chara).name : 'うまれたらつけられます'}
          onChange={setCharaName}
          saved={chara.name}
          disabled={!chara.hatched}
          onSave={(v) =>
            act((s) => {
              s.chara.name = v;
            })
          }
        />
      </div>

      <CharaSettings goHome={goHome} />
      <LookSettings />
      <DataSettings />

      <h2 className="text-[length:calc(13px*var(--fs))] font-bold text-ink2">発表・デモ用</h2>
      <div className="mb-2">
        <ListRow
          sub={`アプリの中の日付: ${formatDate(Rules.today(state))}（${state.dayOffset}日進めている）`}
          onClick={() => {
            nextDay();
            goHome();
          }}
        >
          次の日へ進める
        </ListRow>
        <ListRow sub="卵がとどく説明（はじめて①〜③）" onClick={restart}>
          はじめての説明をもう一度見る
        </ListRow>
      </div>
      <p className="mt-4 mb-2 text-xs text-sub">
        数字（BP・Lvの区切り・親密度の下がり方）は src/game/config.ts で変えられます。1Lvに必要なBP: {CONFIG.EXP_PER_LV}
      </p>
      <MainButton
        tone="danger"
        className="!px-0"
        onClick={() => {
          if (!confirm('タスク・キャラ・記録をすべて消して、最初からにします。よろしいですか？')) return;
          resetAll();
          resetOnboarding();
          restart();
        }}
      >
        <span className="flex items-center gap-1.5 text-sm">
          <Icon name="trash" className="size-4" />
          データを全部消す
        </span>
      </MainButton>
    </div>
  );
}

/** キャラの性格。「驚き方を見てみる」でホームに行って、その性格のリアクションをする */
function CharaSettings({ goHome }: { goHome: () => void }) {
  const state = useGame();
  const chara = state.chara;
  const p = persona(chara);
  return (
    <>
      <h2 className="mb-1 text-[length:calc(13px*var(--fs))] font-bold text-ink2">キャラ</h2>
      <Card className="mb-5 !p-3.5">
        {chara.hatched ? (
          <>
            <p className="text-sm">
              <span className="text-sub">性格：</span>
              <span className="font-black">{chara.personality}</span>
            </p>
            <p className="mt-0.5 text-xs text-sub">{p.about}</p>
            <p className="mt-2 rounded-xl bg-bg px-3 py-2 text-sm">「{p.done[0]}」</p>
            <MainButton
              tone="blue"
              className="mt-3 w-full !py-2.5 text-sm"
              onClick={() => {
                stage.enqueue([{ type: 'done', bp: 0 }], structuredClone(getState().chara), null);
                goHome();
              }}
            >
              驚き方を見てみる
            </MainButton>
          </>
        ) : (
          <p className="text-sm text-sub">性格は、うまれてからのお楽しみ。同じキャラでも、性格でセリフと驚き方が変わるよ。</p>
        )}
      </Card>
    </>
  );
}

/** 見た目: ライト／ダーク、アクセントの色、文字の大きさ */
function LookSettings() {
  const state = useGame();
  const set = (fn: (st: GameState['settings']) => void) => act((s) => fn(s.settings));
  const accentId = state.settings.accent ?? 'blue';
  const charaAccent = accentOf({ ...state, settings: { ...state.settings, accent: 'chara' } });
  const choices = [...ACCENTS.map((a) => ({ id: a.id, name: a.name, color: a.strong })), { id: 'chara', name: 'キャラの色', color: charaAccent.strong }];

  return (
    <>
      <h2 className="mb-1 text-[length:calc(13px*var(--fs))] font-bold text-ink2">見た目</h2>
      <Card className="mb-5 space-y-4 !p-3.5">
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-sub">画面の明るさ</p>
          <Segmented
            id="theme"
            value={state.settings.theme ?? 'light'}
            onChange={(v) => set((st) => (st.theme = v))}
            options={[
              { value: 'light', label: 'ライト' },
              { value: 'dark', label: 'ダーク' },
              { value: 'auto', label: '端末に合わせる' },
            ]}
          />
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-sub">アクセントの色（ボタン・リンク）</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="アクセントの色">
            {choices.map((c) => {
              const on = c.id === accentId;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set((st) => (st.accent = c.id))}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    on ? 'border-ink bg-bg text-ink' : 'border-line text-ink2'
                  }`}
                >
                  <span className="size-4 rounded-full" style={{ background: c.color }} aria-hidden="true" />
                  {c.name}
                </button>
              );
            })}
          </div>
          {accentId === 'chara' && <p className="text-[length:calc(11px*var(--fs))] text-mute">育てている子の色になるよ（卵のうちは あお）</p>}
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-sub">文字の大きさ</p>
          <Segmented
            id="font-size"
            value={state.settings.fontSize ?? 'm'}
            onChange={(v) => set((st) => (st.fontSize = v))}
            options={[
              { value: 'm', label: 'ふつう' },
              { value: 'l', label: '大きめ' },
              { value: 'xl', label: 'とても大きい' },
            ]}
          />
        </div>
      </Card>
    </>
  );
}

/** データの書き出し・読み込み（データはこのブラウザにしか残らないので、ファイルで保存しておける） */
function DataSettings() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const exportData = () => {
    const state = getState();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bikkuri-backup-${Rules.today(state)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('ファイルに書き出しました');
  };

  const importData = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data.chara !== 'object' || !Array.isArray(data.tasks) || !Array.isArray(data.routines)) throw new Error('形がちがう');
      if (!confirm('いまのデータを、このファイルの中身に置きかえます。よろしいですか？')) return;
      saveState(data);
      markOnboarded();
      location.reload();
    } catch {
      setMsg('読み込めませんでした。このアプリで書き出したファイルをえらんでね');
    }
  };

  return (
    <>
      <h2 className="text-[length:calc(13px*var(--fs))] font-bold text-ink2">データ</h2>
      <p className="mb-1 text-xs text-sub">データはこのブラウザにだけ保存されています。機種変更のときや、念のために書き出しておけます。</p>
      <div className="mb-5">
        <ListRow sub="タスク・ルーティン・キャラ・記録をファイルに保存" onClick={exportData}>
          データを書き出す
        </ListRow>
        <ListRow sub="書き出したファイルから元にもどす" onClick={() => fileRef.current?.click()}>
          データを読み込む
        </ListRow>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void importData(f);
          }}
        />
        {msg && (
          <p className="mt-1 text-xs font-bold text-blue" role="status">
            {msg}
          </p>
        )}
      </div>
    </>
  );
}

function NameField({
  label,
  value,
  placeholder,
  onChange,
  onSave,
  saved,
  disabled,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
  onSave: (v: string) => void;
  saved: string;
  disabled?: boolean;
}) {
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(value.trim());
      }}
    >
      <label className="flex-1 space-y-1">
        <span className="text-xs text-sub">{label}</span>
        <input className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} maxLength={12} placeholder={placeholder} disabled={disabled} />
      </label>
      <MainButton type="submit" tone="blue" className="!px-4 !py-3 text-sm" disabled={disabled || value.trim() === saved}>
        変更
      </MainButton>
    </form>
  );
}
