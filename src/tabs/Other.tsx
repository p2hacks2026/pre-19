// =============================================================
// Other.tsx  その他タブ（Figma「画面案 v3実験」のプロフィール・歴代の達成タスク・設定）
//   プロフィール … 名前とパートナーのキャラ、Lv・BP・連続日数、タグごとの達成数、キャラの情報、
//                  なかま（モンスター変更: 完全体まで育てたキャラと入れかえられる）
//   歴代の達成タスク … これまでに完了したものを月ごとに新しい順。タグで絞りこめる
//   設定（右上の歯車）… 項目ごとのページに分ける（12/11 決定）
//     プロフィール / キャラ / 見た目 / 音とバイブ / データ / ルールとヘルプ / 発表・デモ用
// =============================================================

import { useEffect, useRef, useState } from 'react';
import { CharaArt } from '../chara/CharaArt';
import { persona, tierOf, type Tier } from '../chara/serifs';
import { stage } from '../chara/stage';
import { CheckCircle } from '../components/ItemRow';
import { BangBadge, Icon, InfinityMark, type IconName } from '../components/icons';
import { markOnboarded, resetOnboarding } from '../components/Onboarding';
import { accentOf, ACCENTS } from '../components/theme';
import { Card, inputClass, ListRow, MainButton, PageTitle, Segmented, Sheet, TagChip, Toggle } from '../components/ui';
import { CONFIG, tagStyle, type CharaKind, type Stage } from '../game/config';
import { daysBetween, formatDate, parseDate } from '../game/date';
import * as Rules from '../game/rules';
import { saveState } from '../game/storage';
import type { GameEvent, GameState } from '../game/types';
import { canVibrate } from '../chara/sfx';
import { act, addDemoBp, demoBeforeNextStage, demoSpecialEgg, getState, nextDay, resetAll, useGame } from '../store';
import { Hearts } from './Home';

type View = 'profile' | 'history' | 'settings';

/** その他タブにいるときに 下の「その他」を押したら出す合図（ホームと同じように、最初の画面に戻る。ver4） */
export const OTHER_TAB_EVENT = 'other-tab-again';

export function Other({ goHome, restart }: { goHome: () => void; restart: () => void }) {
  const [view, setView] = useState<View>('profile');
  const [reset, setReset] = useState(0); // 設定の中のページも 閉じるため
  useEffect(() => {
    const onAgain = () => {
      setView('profile');
      setReset((n) => n + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener(OTHER_TAB_EVENT, onAgain);
    return () => window.removeEventListener(OTHER_TAB_EVENT, onAgain);
  }, []);
  if (view === 'history') return <History back={() => setView('profile')} />;
  if (view === 'settings') return <Settings key={reset} back={() => setView('profile')} goHome={goHome} restart={restart} />;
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
  const loginDays = Object.values(state.logins).filter((v) => v === true).length;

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
            全て見る ›
          </button>
        </div>
        {/* ver4: 自動の「アプリをひらく」は数えない（下のグラフの合計と そろえる）。ログインは 日数で別に出す */}
        <div className="mt-1 flex items-end gap-5">
          <p>
            <span className="block text-[length:calc(11px*var(--fs))] font-bold text-sub">タスクの累計クリア数</span>
            <span className="text-[length:calc(22px*var(--fs))] font-black">
              <span className="tabular">{log.length}</span>件
            </span>
          </p>
          <p>
            <span className="block text-[length:calc(11px*var(--fs))] font-bold text-sub">累計ログイン日数</span>
            <span className="text-[length:calc(22px*var(--fs))] font-black">
              <span className="tabular">{loginDays}</span>日
            </span>
          </p>
        </div>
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
          <Info label={chara.hatched ? '誕生日' : '卵が届いた日'} value={formatDate(chara.born)} />
          <Info label="一緒にいる日数" value={`${daysBetween(chara.born, today) + 1}日`} />
          <Info label="性格" value={chara.hatched ? `${persona(chara).label}（${persona(chara).about}）` : '？？？（生まれてからのお楽しみ）'} />
          {chara.hatched && (
            <div className="flex justify-between gap-3 py-1.5">
              <dt className="text-sub">好感度</dt>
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
                {Math.min(chara.exp, Rules.expToNext(chara.lv))} / {Rules.expToNext(chara.lv)}
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded bg-gauge-bg">
              <div className="h-full rounded bg-gauge" style={{ width: `${Math.min(1, chara.exp / Rules.expToNext(chara.lv)) * 100}%` }} />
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
                    {c.end === 'eggBroken' ? '卵のまま割れた' : `最高 Lv.${c.maxLv}・いなくなった`}（{formatDate(c.endDate)}）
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

/** なかま（モンスター変更）。完全体まで育てたキャラは ここに入り、いつでも入れかえられる */
function Party({ goHome }: { goHome: () => void }) {
  const state = useGame();
  return (
    <Card className="mt-3">
      <h2 className="text-[length:calc(15px*var(--fs))] font-black">仲間・モンスター変更</h2>
      {state.party.length === 0 ? (
        <p className="mt-1 text-xs text-sub">
          完全体まで育てると、仲間に入って新しい卵がもらえるよ。
          <br />
          仲間の子には、ここでいつでも交代できる。
        </p>
      ) : (
        <>
          <p className="mt-0.5 mb-2 text-xs text-sub">押すと、今育てている子と交代するよ（育て途中の子もそのまま残る）</p>
          <ul className="space-y-2">
            {Rules.partyInOrder(state).map(({ chara: c, index: i }) => (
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
                      {c.hatched ? `${Rules.stageOf(c).name}・Lv.${c.lv}・${persona(c).label}` : `卵（${c.eggDays}/${Rules.eggDaysOf(c.kind)}日）`}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-blue-strong px-3 py-1 text-xs font-bold text-white">交代</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {state.away.length > 0 && (
        // ver3: 家出中の子（ぜんぶ終わらせた日が たまると 改心して帰ってくる）
        <div className="mt-3 rounded-2xl border border-dashed border-line px-3 py-2">
          <p className="text-xs font-bold text-sub">家出中の子（頑張っていたら、戻ってきてくれるかも…？）</p>
          <ul className="mt-1.5 space-y-1.5">
            {state.away.map((a, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                <div className="opacity-40 [filter:grayscale(1)]">
                  <CharaArt chara={a.chara} face="sad" className="size-10 shrink-0" />
                </div>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{Rules.charaName(a.chara)}</span>
                  <span className="block text-xs text-sub">
                    全部終わらせた日 {a.cleared} / {CONFIG.RETURN_AFTER_CLEAR_DAYS}日
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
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
  const [tag, setTag] = useState('全て');
  const log = doneLog(state);
  const byTag = countByTag(log);
  const list = log.filter((x) => tag === '全て' || x.tag === tag);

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
        {[['全て', log.length] as const, ...byTag].map(([t, n]) => {
          const on = tag === t;
          const c = t === '全て' ? { bg: '#e8f2ff', fg: '#2f5bd8' } : tagStyle(t);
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

type Section = 'profile' | 'chara' | 'zukan' | 'look' | 'sound' | 'data' | 'help' | 'demo';

const SECTIONS: { id: Section; label: string; sub: string; icon: IconName }[] = [
  { id: 'profile', label: 'プロフィール', sub: 'あなたの名前・キャラの名前', icon: 'pencil' },
  { id: 'chara', label: 'キャラ', sub: '性格と驚き方', icon: 'star' },
  { id: 'zukan', label: '図鑑', sub: '5キャラの全ての姿', icon: 'egg' },
  { id: 'look', label: '見た目', sub: 'ライト・ダーク、色、文字の大きさ', icon: 'gear' },
  { id: 'sound', label: '音とバイブ', sub: '効果音・スマホの震え', icon: 'clock' },
  { id: 'data', label: 'データ', sub: '書き出し・読み込み・全部消す', icon: 'copy' },
  { id: 'help', label: 'ルールとヘルプ', sub: 'BPのもらい方・好感度の増え方と減り方', icon: 'list' },
  { id: 'demo', label: '発表・デモ用', sub: '次の日へ進める・BPを増やす・次の姿の手前まで・特別な卵', icon: 'next' },
];

function Settings({ back, goHome, restart }: { back: () => void; goHome: () => void; restart: () => void }) {
  const [section, setSection] = useState<Section | null>(null);
  const cur = SECTIONS.find((x) => x.id === section);

  if (cur) {
    return (
      <div className={wrap}>
        <PageTitle back={{ label: '設定', onClick: () => setSection(null) }}>{cur.label}</PageTitle>
        {cur.id === 'profile' && <ProfileSettings />}
        {cur.id === 'chara' && <CharaSettings goHome={goHome} />}
        {cur.id === 'zukan' && <Zukan />}
        {cur.id === 'look' && <LookSettings />}
        {cur.id === 'sound' && <SoundSettings />}
        {cur.id === 'data' && <DataSettings restart={restart} />}
        {cur.id === 'help' && <HelpPage />}
        {cur.id === 'demo' && <DemoSettings goHome={goHome} restart={restart} />}
      </div>
    );
  }

  return (
    <div className={wrap}>
      <PageTitle back={{ label: 'その他', onClick: back }}>設定</PageTitle>
      <ul className="overflow-hidden rounded-[24px] border border-line bg-card shadow-[var(--shadow-soft)]">
        {SECTIONS.map((x) => (
          <li key={x.id} className="border-b border-line/70 last:border-b-0">
            <button type="button" onClick={() => setSection(x.id)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-bg">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-light text-blue-strong">
                <Icon name={x.icon} className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[length:calc(15px*var(--fs))] font-bold">{x.label}</span>
                <span className="block truncate text-xs text-sub">{x.sub}</span>
              </span>
              <Icon name="next" className="size-4 shrink-0 text-mute" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProfileSettings() {
  const state = useGame();
  const chara = state.chara;
  const [userName, setUserName] = useState(state.settings.userName ?? '');
  const [charaName, setCharaName] = useState(chara.name);
  return (
    <div className="space-y-3">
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
        placeholder={chara.hatched ? Rules.kindOf(chara).name : '生まれたらつけられます'}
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
  );
}

function SoundSettings() {
  const state = useGame();
  return (
    <Card className="space-y-1 !p-3.5">
      <ListRow sub="完了・成長のときの音" right={<Toggle label="効果音" checked={state.settings.sound} onChange={(v) => act((s) => void (s.settings.sound = v))} />}>
        効果音
      </ListRow>
      <ListRow
        sub={canVibrate ? '完了・Lvアップ・進化のときに震える' : 'この端末では使えません（Android の Chrome だけ対応。iPhone は対応していない）'}
        right={<Toggle label="バイブ" checked={state.settings.vibrate !== false} onChange={(v) => act((s) => void (s.settings.vibrate = v))} />}
      >
        バイブ
      </ListRow>
    </Card>
  );
}

/** ルールとヘルプ: BPのもらい方、Lv、好感度の増え方・減り方 */
function HelpPage() {
  const C = CONFIG;
  const stages = C.STAGES.slice(1)
    .filter((x) => !x.secret)
    .map((x) => `${x.name}（Lv.${x.minLv}〜）`)
    .join(' → ');
  return (
    <div className="space-y-3 pb-6 text-[length:calc(14px*var(--fs))] leading-relaxed">
      <HelpCard title="！（BP）のもらい方">
        <HelpRow label="タスク・ルーティン 1つ完了" value={`+${C.BP_PER_ITEM} BP`} />
        <HelpRow label={`ログイン（${C.LOGIN_NAME}）`} value={`+${C.BP_PER_ITEM} BP`} />
        <HelpRow label="その日のやることを全部完了" value={`ボーナス +${C.ALL_DONE_BONUS} BP`} />
        <HelpRow label="期限切れのタスクを後で完了" value="BPなし（好感度だけ）" />
        <p className="mt-2 text-xs text-sub">
          卵の間はBPがもらえません（卵を温めるのに使う）。ログインは毎日必ず付くタスクで、アプリを開くと自動で完了します。
          完了を取り消すと、もらったBPも返します。
        </p>
      </HelpCard>

      <HelpCard title="成長（BPをあげてLvを上げる）">
        <p>
          「成長」でBPをあげると Lv が上がります。次のLvに必要なBPは <b>{C.EXP_BASE} ＋ {C.EXP_STEP} × 今のLv</b>（Lvが高いほど多い）。
        </p>
        <p className="mt-1 text-xs text-sub">
          例: Lv.1→2 は {Rules.expToNext(1)}、Lv.10→11 は {Rules.expToNext(10)}、Lv.20→21 は {Rules.expToNext(20)}
        </p>
        <p className="mt-1 text-xs text-sub">
          目安: 1日10個（{C.BP_PER_ITEM * 10 + C.ALL_DONE_BONUS} BP）終わらせると、生まれてから約3日で成体、約2週間で卒業（完全体）、約1か月で最終形態。
        </p>
        <p className="mt-2">姿: 卵（{C.EGG_DAYS}日間、全部終わらせると生まれる）→ {stages}</p>
        <p className="mt-1 text-xs text-sub">
          完全体まで育てると「仲間」に入り、新しい卵がもらえます。仲間の子はいつでも交代でき、育て続けると最終形態になります。Lvは下がりません。
          最終形態のさらに先にも、秘密の姿があるみたい…？（設定の「図鑑」で「？？？」になっています）
          </p>
          <p className="mt-2">
            {Rules.rouletteKinds().length}体みんなを<b>完全体</b>（Lv.{C.STAGES.find((x) => x.id === C.GRADUATE_STAGE)!.minLv}）まで育てると、特別な卵が1回だけ届きます（生まれるまで{C.EGG_DAYS_SPECIAL}日）。その子も完全体まで育てると、もう1つ…？最終形態まで育てる必要はありません。
        </p>
      </HelpCard>

      <HelpCard title="好感度（♥）">
        <HelpRow label="その日のやることを全部完了" value={`♥ +${C.AFFECTION_UP}`} />
        <HelpRow label="期限切れのタスクを後で完了" value={`♥ +${C.AFFECTION_LATE}`} />
        <HelpRow label="やり残した日（次の日に判定）" value={`♥ −${C.AFFECTION_DOWN_MAX} × 残した割合`} />
        <p className="mt-1 text-xs text-sub">
          例: 4つのうち1つ残す → −{Math.round(C.AFFECTION_DOWN_MAX / 4)}、半分残す → −{C.AFFECTION_DOWN_MAX / 2}、1つもやらない → −{C.AFFECTION_DOWN_MAX}
        </p>
        <p className="mt-2">
          好感度が <b>0</b> になるか、1つもやらない日（アプリを開かない日）が <b>{C.LEAVE_AFTER_ZERO_DAYS}日続く</b> と、キャラはいなくなってしまいます（新しい卵から）。
        </p>
        <p className="mt-1">
          でも、いなくなった子は家出しているだけ。その日のやることを全部終わらせた日が <b>{C.RETURN_AFTER_CLEAR_DAYS}日</b> たまると、あなたを信じて「仲間」に帰ってきます（好感度 {C.AFFECTION_RETURN} から）。
        </p>
        <p className="mt-1 text-xs text-sub">
          ハート5こ＝{C.AFFECTION_MAX}。70以上は「仲良し」、40より下は「寂しい」で、驚き方がそっけなくなります。卵の間にやり残すと、卵が割れます。
        </p>
      </HelpCard>

      <HelpCard title="完了のしかた">
        <p>タスクの行を <b>右にスワイプ</b> で完了、<b>左にスワイプ</b> でできなかった。</p>
        <p className="mt-1 text-xs text-sub">
          一度完了にしたものはスワイプでは戻せません。間違えたときは行の「…」から「完了を取り消す」。できなかったものは、後から右にスワイプすれば完了にできます。
        </p>
      </HelpCard>
    </div>
  );
}

function HelpCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="!p-4">
      <h2 className="mb-2 text-[length:calc(15px*var(--fs))] font-black">{title}</h2>
      {children}
    </Card>
  );
}

function HelpRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line/60 py-1.5 last:border-b-0">
      <span className="text-ink2">{label}</span>
      <span className="shrink-0 font-black text-blue-strong">{value}</span>
    </div>
  );
}

/** 発表・デモ用（タスクを入れなくても 日付を進めたり、成長させたりできる） */
function DemoSettings({ goHome, restart }: { goHome: () => void; restart: () => void }) {
  const state = useGame();
  return (
    <>
      <p className="mb-2 text-xs text-sub">発表で見せるためのボタンです。普段は使わなくて大丈夫。</p>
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
        <ListRow sub={`今 ${state.bp} BP。タスクを入れなくても成長を見せられる`} onClick={() => addDemoBp(200)}>
          BPを +200 する
        </ListRow>
        <ListRow sub={beforeNextSub(state)} onClick={() => demoBeforeNextStage() && goHome()}>
          次の姿の手前まで進める
        </ListRow>
        <ListRow
          sub={
            state.starEgg
              ? 'もう届いています（仲間かモンスター変更で会えます）'
              : `本当は${Rules.rouletteKinds().length}体全部を完全体まで育てると届く特別な卵。今の子は仲間に入ります`
          }
          onClick={() => {
            if (getState().starEgg) return;
            demoSpecialEgg('star');
            goHome();
          }}
        >
          夜空の卵（6体目）を届ける
        </ListRow>
        <ListRow
          sub={state.sunEgg ? 'もう届いています（仲間かモンスター変更で会えます）' : '本当はホシマジョを完全体まで育てると届く特別な卵。今の子は仲間に入ります'}
          onClick={() => {
            if (getState().sunEgg) return;
            demoSpecialEgg('sun');
            goHome();
          }}
        >
          太陽の卵（7体目）を届ける
        </ListRow>
        <ListRow sub="卵が届く説明（初めて①〜③）" onClick={restart}>
          初めての説明をもう一度見る
        </ListRow>
      </div>
    </>
  );
}

/** 図鑑での、とくべつな子の枠の色（夜空 = 紫、太陽 = オレンジ） */
const SPECIAL_LOOK = {
  star: { frame: 'linear-gradient(135deg, #ffe27a, #a86ce0 45%, #5b3fb8)', bg: 'linear-gradient(160deg, #1d1645, #3a2672)', ring: 'ring-[#a86ce0]', badge: 'bg-[#a86ce0]' },
  sun: { frame: 'linear-gradient(135deg, #ffe27a, #f08a00 45%, #b85400)', bg: 'linear-gradient(160deg, #4a1f10, #8a3f08)', ring: 'ring-[#f08a00]', badge: 'bg-[#b85400]' },
};

/**
 * 図鑑（ver3 / ver4）: 5キャラの 卵〜最終形態と、ひみつの超最終形態（Lv50）。
 * ver4: まだ解放していない姿は 名前も絵も「？？？」。超最終形態は、解放するまで 枠も文字もなく、くぼみだけ
 *       （1体を Lv50 まで育てつづけて、はじめて 知れるように）。卵も 解放したら ✓。
 *       カードを押すと 大きく出して、進化に必要なLv・育てた性格・ひとこと・解放した日 を見られる
 */
function Zukan() {
  const state = useGame();
  const zukan = state.zukan ?? {};
  const [open, setOpen] = useState<{ kind: CharaKind; stage: Stage } | null>(null);
  // 12/12: とくべつな子（ホシマジョ・ヒナタドリ）は、とどくまで 数に入れない（いることも ひみつ）
  const specialKnown = (k: CharaKind) => !k.special || !!zukan[Rules.zukanKey(k.id, 'egg')];
  const kinds = CONFIG.CHARA_KINDS.filter(specialKnown);
  const total = kinds.length * CONFIG.STAGES.filter((st) => !st.secret).length;
  const got = Object.keys(zukan).filter((k) => kinds.some((kk) => k.startsWith(`${kk.id}:`)) && !CONFIG.STAGES.find((st) => k.endsWith(`:${st.id}`))?.secret).length;
  return (
    <div className="space-y-3 pb-6">
      <p className="text-xs text-sub">
        解放した姿 <span className="tabular font-black text-ink">{got}</span> / {total}。解放した姿には ✓ がつきます。押すと詳しく見られるよ
      </p>
      {CONFIG.CHARA_KINDS.map((k) => {
        const known = !!zukan[Rules.zukanKey(k.id, 'egg')];
        if (k.special && !known) {
          // とくべつな子: とどくまでは 絵も名前も出さず、ヒントだけ
          const look = SPECIAL_LOOK[k.special];
          return (
            <div
              key={k.id}
              className="rounded-[24px] p-[2px]"
              style={{ background: look.frame }}
            >
              <div className="flex items-center gap-3 rounded-[22px] px-4 py-4 text-white" style={{ background: look.bg }}>
                <span className="grid size-[64px] shrink-0 place-items-center rounded-full bg-white/10 text-[28px] font-black text-[#ffe27a]" aria-hidden="true">
                  ？
                </span>
                <div>
                  <p className="font-black">？？？　特別な子</p>
                  <p className="mt-1 text-[length:calc(12px*var(--fs))] leading-relaxed text-white/80">
                    {k.special === 'star'
                      ? `${Rules.rouletteKinds().length}体みんなを完全体まで育てると…？（今 ${Rules.rouletteKinds().filter((x) => zukan[Rules.zukanKey(x.id, CONFIG.GRADUATE_STAGE)]).length} / ${Rules.rouletteKinds().length}体）`
                      : state.starEgg
                        ? `${Rules.specialKind('star').name}を完全体まで育てると、夜が明けて…？`
                        : 'もう1体の特別な子に会えたら、ヒントが出るよ'}
                  </p>
                </div>
              </div>
            </div>
          );
        }
        return (
          <Card
            key={k.id}
            className={`!p-3.5 ${k.special ? `ring-2 ${SPECIAL_LOOK[k.special].ring} ring-offset-2 ring-offset-bg` : ''}`}
          >
            <p className="mb-2 flex items-center gap-2 font-black">
              <span className="size-3 rounded-full" style={{ background: known ? k.color : '#c9ceda' }} />
              {known ? k.name : '？？？'}
              {known && <span className="text-xs font-bold text-mute">（{k.egg}）</span>}
              {known && k.special && <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-black text-white ${SPECIAL_LOOK[k.special].badge}`}>特別</span>}
            </p>
            <ul className="grid grid-cols-3 gap-2">
              {CONFIG.STAGES.map((st) => {
                const egg = st.id === 'egg';
                const seen = !!zukan[Rules.zukanKey(k.id, st.id)];
                if (st.secret && !seen) {
                  // ひみつの姿: 何も書かない。ほんの少し くぼんでいるだけ
                  return <li key={st.id} aria-hidden="true" className="rounded-2xl bg-bg/70 shadow-[inset_0_2px_5px_rgb(31_41_69/0.13)]" />;
                }
                const chara = { ...Rules.newEgg(state.lastDate), kind: k.id, hatched: !egg, lv: st.minLv, maxLv: st.minLv };
                const body = (
                  <>
                    {seen && (
                      <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-ok text-white" aria-label="解放済み">
                        <Icon name="check" className="size-3" strokeWidth={2.6} />
                      </span>
                    )}
                    {seen ? (
                      <CharaArt chara={chara} className="w-[84px]" />
                    ) : (
                      // まだ: 絵は読み込まない（画像を開いても見えないように）
                      <div className="grid size-[84px] place-items-center" aria-hidden="true">
                        <span className="grid size-[64px] place-items-center rounded-full bg-line2 text-[28px] font-black text-mute">？</span>
                      </div>
                    )}
                    <span className="mt-0.5 text-[length:calc(11px*var(--fs))] font-bold text-sub">
                      {st.name}
                      {!egg && <span className="tabular"> Lv{st.minLv}〜</span>}
                    </span>
                    <span className="text-[length:calc(12px*var(--fs))] leading-tight font-black">{seen ? (egg ? k.egg : (k.forms[st.id] ?? k.name)) : '？？？'}</span>
                  </>
                );
                const cls = 'relative flex w-full flex-col items-center rounded-2xl bg-bg px-1 pt-1.5 pb-2 text-center';
                return (
                  <li key={st.id}>
                    {seen ? (
                      <button
                        type="button"
                        onClick={() => setOpen({ kind: k, stage: st })}
                        aria-label={`${egg ? k.egg : (k.forms[st.id] ?? k.name)}（${st.name}）を大きく見る`}
                        className={`${cls} transition-transform hover:bg-line2 active:scale-[0.97]`}>
                        {body}
                      </button>
                    ) : (
                      <div className={cls}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
      <ZukanDetail open={open} onClose={() => setOpen(null)} />
    </div>
  );
}

/** 図鑑のカードを押したときの、大きい表示 */
function ZukanDetail({ open, onClose }: { open: { kind: CharaKind; stage: Stage } | null; onClose: () => void }) {
  const state = useGame();
  const [last, setLast] = useState(open);
  if (open && open !== last) setLast(open);
  const cur = open ?? last;
  const k = cur?.kind;
  const st = cur?.stage;
  const entry = k && st ? state.zukan?.[Rules.zukanKey(k.id, st.id)] : undefined;
  const egg = st?.id === 'egg';
  const title = k && st ? (egg ? k.egg : (k.forms[st.id] ?? k.name)) : '';
  return (
    <Sheet open={!!open} onClose={onClose} title={title}>
      {k && st && (
        <div className="pb-2">
          <div className="mx-auto mb-3 grid w-[220px] place-items-center rounded-[28px] bg-bg py-3">
            <CharaArt chara={{ ...Rules.newEgg(state.lastDate), kind: k.id, hatched: !egg, lv: st.minLv, maxLv: st.minLv }} face={egg ? 'normal' : 'happy'} className="w-[190px]" />
          </div>
          <dl className="text-[length:calc(14px*var(--fs))]">
            <Info label="姿" value={`${k.name}の${st.name}`} />
            <Info label="進化に必要なLv" value={egg ? `その日のやることを全部終わらせた日が${Rules.eggDaysOf(k.id)}日で生まれる` : st.id === 'baby' ? 'Lv.1（卵から生まれたとき）' : `Lv.${st.minLv}`} />
            <Info label="育てた性格" value={egg ? '—（生まれる前）' : entry?.personality ? `${persona(entry).label}（${persona(entry).about}）` : '—'} />
            <Info label="解放した日" value={entry?.date ? formatDate(entry.date) : '記録なし（この記録を始める前に解放）'} />
          </dl>
          <p className="mt-3 rounded-2xl bg-bg px-4 py-3 text-[length:calc(14px*var(--fs))] leading-relaxed">
            <span className="mb-0.5 block text-xs font-bold text-sub">一言</span>
            {k.notes[st.id]}
          </p>
        </div>
      )}
    </Sheet>
  );
}

/** 「次の姿の手前まで」の説明 */
function beforeNextSub(state: GameState) {
  const c = state.chara;
  if (!c.hatched) return '卵の間は使えません（「次の日へ」で孵化させてから）';
  const idx = CONFIG.STAGES.findIndex((x) => x.id === Rules.stageOf(c).id);
  const next = CONFIG.STAGES[idx + 1];
  if (!next) return 'もう最終形態です';
  const grad = next.id === CONFIG.GRADUATE_STAGE ? '（卒業）' : '';
  return `Lv.${next.minLv - 1} にして1Lv分のBPを持たせる。「成長」→「1Lv分あげる」で ${next.secret ? '？？？（秘密の姿）' : next.name}${grad}になる`;
}

/**
 * キャラ（ver4 で作り直し）: いま育てている子の すがた・性格・好感度と、性格や好感度で セリフが どう変わるか。
 * 「驚き方を見てみる」などを押すと ホームに行って、その性格のリアクションをする
 */
function CharaSettings({ goHome }: { goHome: () => void }) {
  const state = useGame();
  const chara = state.chara;
  const kind = Rules.kindOf(chara);
  const p = persona(chara);
  const tier = tierOf(chara.affection);
  const show = (e: GameEvent) => {
    stage.enqueue([e], structuredClone(getState().chara), null);
    goHome();
  };

  if (!chara.hatched) {
    return (
      <Card className="!p-4 text-center">
        <CharaArt chara={chara} className="mx-auto w-[120px]" />
        <p className="mt-2 text-sm text-sub">性格は、生まれてからのお楽しみ。同じキャラでも、性格でセリフと驚き方が変わるよ。</p>
      </Card>
    );
  }

  const TIERS: { id: Tier; label: string }[] = [
    { id: 'high', label: '仲良し（♥70〜）' },
    { id: 'mid', label: '普通' },
    { id: 'low', label: '寂しい（♥40未満）' },
  ];

  return (
    <div className="space-y-3 pb-6">
      {/* すがた */}
      <div
        className="relative overflow-hidden rounded-[28px] px-4 pt-3 pb-4 text-center"
        style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${kind.color} 22%, var(--color-card)), var(--color-card))` }}
      >
        <CharaArt chara={chara} face="happy" className="mx-auto w-[150px]" />
        <p className="mt-1 text-lg font-black">{Rules.charaName(chara)}</p>
        <p className="text-xs font-bold text-sub">
          {kind.forms[Rules.stageOf(chara).id] ?? kind.name}（{Rules.stageOf(chara).name}）・Lv.{chara.lv}
        </p>
        <div className="mt-1.5 flex justify-center">
          <Hearts affection={chara.affection} className="text-base" />
        </div>
      </div>

      {/* 性格 */}
      <Card className="!p-3.5">
        <h2 className="mb-2 text-[length:calc(15px*var(--fs))] font-black">性格</h2>
        <div className="grid grid-cols-4 gap-1.5">
          {CONFIG.PERSONALITIES.map((x) => {
            const on = x === chara.personality;
            return (
              <span
                key={x}
                className={`rounded-full py-1.5 text-center text-xs font-bold ${on ? 'text-white shadow-[var(--shadow-soft)]' : 'bg-bg text-mute'}`}
                style={on ? { background: kind.color } : undefined}
                aria-current={on ? 'true' : undefined}
              >
                {persona({ personality: x }).label}
              </span>
            );
          })}
        </div>
        <p className="mt-2 text-sm">
          <span className="font-black">{p.label}</span>
          <span className="text-sub"> … {p.about}</span>
        </p>
        <p className="mt-0.5 text-[length:calc(11px*var(--fs))] text-mute">性格は卵ごとにランダムで決まります（後から変えられません）</p>
      </Card>

      {/* 好感度で変わる */}
      <Card className="!p-3.5">
        <h2 className="mb-1 text-[length:calc(15px*var(--fs))] font-black">タスクを終わらせたときの一言</h2>
        <p className="mb-2 text-xs text-sub">好感度で驚き方が変わるよ</p>
        <ul className="space-y-1.5">
          {TIERS.map((t) => {
            const on = t.id === tier;
            return (
              <li key={t.id} className={`rounded-2xl px-3 py-2 ${on ? 'border-2' : 'border-2 border-transparent bg-bg opacity-70'}`} style={on ? { borderColor: kind.color } : undefined}>
                <span className="flex items-center justify-between text-[length:calc(11px*var(--fs))] font-bold text-sub">
                  {t.label}
                  {on && (
                    <span className="rounded-full px-2 py-0.5 text-white" style={{ background: kind.color }}>
                      今はここ
                    </span>
                  )}
                </span>
                <span className="block text-sm">「{p.done[t.id][0]}」</span>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* ほかのセリフ */}
      <Card className="!p-3.5">
        <h2 className="mb-2 text-[length:calc(15px*var(--fs))] font-black">こんなときは…</h2>
        <dl className="space-y-1.5 text-sm">
          {[
            ['全部終わった', p.allDone[0]],
            ['できなかった', p.failed[0]],
            ['BPをあげた', p.fed[0]],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-bg px-3 py-2">
              <dt className="text-[length:calc(11px*var(--fs))] font-bold text-sub">{k}</dt>
              <dd>「{v}」</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <MainButton tone="blue" className="!px-1 !py-2.5 text-xs" onClick={() => show({ type: 'done', bp: 0 })}>
          驚き方を見る
        </MainButton>
        <MainButton tone="white" className="!px-1 !py-2.5 text-xs" onClick={() => show({ type: 'failed' })}>
          がっかりを見る
        </MainButton>
        <MainButton tone="white" className="!px-1 !py-2.5 text-xs" onClick={() => show({ type: 'talk' })}>
          話しかける
        </MainButton>
      </div>
    </div>
  );
}

/** 見た目: ライト／ダーク、アクセントの色、文字の大きさ */
function LookSettings() {
  const state = useGame();
  const set = (fn: (st: GameState['settings']) => void) => act((s) => void fn(s.settings));
  const accentId = state.settings.accent ?? 'blue';
  const charaAccent = accentOf({ ...state, settings: { ...state.settings, accent: 'chara' } });
  const choices = [...ACCENTS.map((a) => ({ id: a.id, name: a.name, color: a.strong })), { id: 'chara', name: 'キャラの色', color: charaAccent.strong }];

  return (
    <>
      <p className="mb-2 text-xs text-sub">ホームとカレンダーの景色は、時間帯で朝・昼・夜に変わります。</p>
      <Card className="space-y-4 !p-3.5">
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
          {accentId === 'chara' && <p className="text-[length:calc(11px*var(--fs))] text-mute">育てている子の色になるよ（卵のうちは青）</p>}
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-sub">文字の大きさ</p>
          <Segmented
            id="font-size"
            value={state.settings.fontSize ?? 'm'}
            onChange={(v) => set((st) => (st.fontSize = v))}
            options={[
              { value: 'm', label: '普通' },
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
function DataSettings({ restart }: { restart: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const exportData = () => {
    const state = getState();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yattamon-backup-${Rules.today(state)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('ファイルに書き出しました');
  };

  const importData = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data.chara !== 'object' || !Array.isArray(data.tasks) || !Array.isArray(data.routines)) throw new Error('形が違う');
      if (!confirm('今のデータを、このファイルの中身に置き換えます。よろしいですか？')) return;
      saveState(data);
      markOnboarded();
      location.reload();
    } catch {
      setMsg('読み込めませんでした。このアプリで書き出したファイルを選んでね');
    }
  };

  return (
    <>
      <p className="mb-1 text-xs text-sub">データはこのブラウザにだけ保存されています。機種変更のときや、念のために書き出しておけます。</p>
      <div className="mb-5">
        <ListRow sub="タスク・ルーティン・キャラ・記録をファイルに保存" onClick={exportData}>
          データを書き出す
        </ListRow>
        <ListRow sub="書き出したファイルから元に戻す" onClick={() => fileRef.current?.click()}>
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
      <MainButton
        tone="danger"
        className="!px-0"
        onClick={() => {
          if (!confirm('タスク・キャラ・記録を全て消して、最初からにします。よろしいですか？')) return;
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
