// =============================================================
// Home.tsx  ホームタブ（Figma「画面案 v3実験」のホームA・卵の3日間・成長）
//
// 画面は3つの形がある:
//   ふだん      … 朝の景色・日付と時刻・ふきだし・キャラ・「成長」「タスク」ボタン
//   タスク      … 「タスク」を押すと下からシートが出る（今日のタスク／ルーティン）
//   成長        … 「成長」を押すと別の画面。BPを長押しで使ってLvを上げる
// 置き場所は Figma の 390px 幅の数字をそのまま使い、画面の幅に合わせて拡大・縮小する（s 倍）。
//
// キャラのリアクションの流れ:
//   1. どこかのタブでボタンが押される → store.act() がルールを実行
//   2. 返ってきたイベントが「順番待ち」（chara/stage.ts）に入る
//   3. ホームが表示されているとき、playEvent() で1つずつ セリフ＋動き を再生する
// 動きの中身は chara/CharaStage.tsx、セリフは chara/serifs.ts にある。
// =============================================================

import { animate, AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Face } from '../chara/CharaArt';
import { CharaStage, charaCtl } from '../chara/CharaStage';
import { roulette, RouletteOverlay } from '../chara/EggRoulette';
import { fx } from '../chara/fx';
import { wait } from '../chara/motionPref';
import { greeting, persona, pick, SERIFS } from '../chara/serifs';
import { stage, useStage, type Queued } from '../chara/stage';
import { BangBadge, Icon, InfinityMark, SCENE_SRC } from '../components/icons';
import { ItemRow } from '../components/ItemRow';
import { Segmented, Sheet } from '../components/ui';
import { CONFIG } from '../game/config';
import { daysBetween, formatDate, parseDate, timeKey, WEEKDAYS } from '../game/date';
import * as Rules from '../game/rules';
import type { Chara, DayItem, GameState, Task } from '../game/types';
import { act, getState, nextDay, useGame } from '../store';
import { TaskForm } from './Tasks';

type View = 'main' | 'grow';

/** 下のタブバーの高さ（シートやパネルはこの上に置く） */
const NAV = 'calc(env(safe-area-inset-bottom) + 75px)';

export function Home() {
  const state = useGame();
  const st = useStage();
  const [face, setFace] = useState<Face>('normal');
  const [view, setView] = useState<View>('main');
  const [sheetOpen, setSheetOpen] = useState(false);
  const alive = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const s = useScale(boxRef);
  const px = (n: number) => n * s;

  const today = Rules.today(state);
  const look = st.look ?? state.chara; // 再生中は少し前の姿を見せる
  const items = Rules.itemsForDay(state, today);
  const todoCount = items.filter((i) => i.status === 'todo').length;

  // ---------- 再生 ----------
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (st.playing || !st.queue.length) return;
    void (async () => {
      stage.setPlaying(true);
      let current = structuredClone(stage.get().look ?? getState().chara);
      let lastFace: Face = 'normal';
      while (alive.current) {
        const q = stage.shift();
        if (!q) break;
        try {
          lastFace = await playEvent(q, current, (c, f) => {
            current = c;
            stage.setLook(structuredClone(c));
            setFace(f);
          });
        } catch (e) {
          console.error(e);
        }
        await wait(350);
      }
      stage.setPlaying(false);
      if (!alive.current || stage.get().queue.length) return; // ほかのタブに行った。戻ってきたら続きから
      stage.setLook(null);
      // 少しして、いつもの顔にもどる
      if (lastFace !== 'normal') {
        await wait(2200);
        if (alive.current && !stage.get().playing) setFace('normal');
      }
    })();
  }, [st.playing, st.queue.length]);

  // 卵の間は成長画面に行けない（卵がかえったら行ける）
  useEffect(() => {
    if (!look.hatched && view === 'grow') setView('main');
  }, [look.hatched, view]);

  // ---------- ふきだし ----------
  let title = st.message || reminder(state) || greeting(state.chara);
  let sub: string | null = null;
  if (!st.message) {
    if (view === 'grow' && look.hatched) {
      const g = growth(look);
      // 性格でセリフが変わる
      const P = persona(look);
      if (g.next) [title, sub] = P.want(g.need - g.have, g.next.name);
      else title = P.maxed;
    } else if (!look.hatched) {
      title = `きょうは ${look.eggDays + 1}日目！`;
      sub = '今日のタスクをぜんぶ終わらせよう';
    } else if (items.length === 0) {
      sub = 'タスクを入れて 驚かせてね';
    } else if (todoCount > 0) {
      sub = `まだのやることが ${todoCount}つ あるよ`;
    } else {
      sub = '今日のぶんは ぜんぶ終わった！';
    }
  }

  const grow = view === 'grow';
  const talk = () => {
    if (!stage.get().playing) stage.enqueue([{ type: 'talk' }], structuredClone(state.chara), null);
  };

  return (
    <div
      ref={boxRef}
      className="relative overflow-hidden"
      style={{
        height: `max(100dvh, ${px(grow ? 700 : 620)}px)`,
      }}
    >
      {/* 背景（朝の景色）。ダークモードでは scene-dim で少し暗くなる */}
      <div className="scene-dim absolute inset-0" style={{ background: 'linear-gradient(to bottom, #bcdcff, #fff0db 42%, #cdebc2 42%)' }} />
      <img src={SCENE_SRC} alt="" aria-hidden="true" className="scene-dim pointer-events-none absolute inset-x-0 top-0 w-full select-none" draggable={false} />
      <div className="scene-dim absolute inset-x-0 bottom-0 bg-[#cdebc2]" style={{ top: px(840) }} />

      <div className="absolute inset-x-0 top-[env(safe-area-inset-top)] bottom-0">
        {/* 左上: もどる（成長）／デモ用の「次の日へ」 */}
        <div className="absolute" style={{ left: px(14), top: px(grow ? 16 : 10) }}>
          {grow ? (
            <button type="button" onClick={() => setView('main')} className="flex items-center gap-1 py-1 text-sm font-bold text-blue">
              <Icon name="back" className="size-[22px]" />
              ホーム
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                nextDay();
              }}
              title="発表のデモ用。アプリの中の日付を1日進める"
              className="rounded-full border border-dashed border-sky/40 bg-white/60 px-3 py-1.5 text-xs font-bold text-sky backdrop-blur"
            >
              次の日へ ▶
            </button>
          )}
        </div>

        {/* 右上: BP と 連続日数 */}
        <Pill className="absolute" style={{ right: px(14), top: px(8) }} label={`びっくりポイント ${state.bp}`}>
          <BangBadge size={24} />
          <span className="tabular text-[length:calc(15px*var(--fs))] font-bold">{state.bp}</span>
        </Pill>
        <AnimatePresence>
          {!grow && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute" style={{ right: px(12), top: px(64) }}>
              <Pill label={`連続 ${state.streak}日`}>
                <InfinityMark className="w-[18px]" />
                <span className="tabular text-sm font-bold">連続 {state.streak}日</span>
              </Pill>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 日付と時刻 */}
        <AnimatePresence>{!grow && <DateTime today={today} top={px(58)} />}</AnimatePresence>

        {/* ふきだし */}
        <div className="absolute inset-x-3 flex justify-center" style={{ top: px(grow ? 150 : 132) }}>
          <AnimatePresence mode="popLayout">
            <motion.div
              key={title + (sub ?? '')}
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              aria-live="polite"
              className="max-w-[330px] rounded-3xl border-[0.5px] border-line bg-card px-4 py-2.5 text-center shadow-[var(--shadow-float)]"
            >
              <p className="text-sm font-bold text-ink">{title}</p>
              {sub && <p className="mt-0.5 text-xs text-sub">{sub}</p>}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* キャラ（成長画面では大きくなる） */}
        <motion.div
          className="absolute left-1/2 rounded-[50%] bg-[#1f2945]/15 blur-[3px]"
          style={{ width: px(91), height: px(13), marginLeft: px(-45.5), top: px(344) }}
          animate={{ y: grow ? px(38) : 0, scaleX: grow ? 1.12 : 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 26 }}
          aria-hidden="true"
        />
        <motion.div
          className="absolute left-1/2"
          style={{ width: px(170), height: px(170), marginLeft: px(-85), top: px(190) }}
          animate={{ scale: grow ? 300 / 170 : 1, y: grow ? px(-14) : 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 26 }}
        >
          <CharaStage chara={look} face={face} onTap={talk} className="size-full" />
        </motion.div>

        {/* ふだん: Lv（または生まれるまで）と、2つのボタン */}
        <AnimatePresence>
          {!grow && (
            <motion.div
              key="main"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <div className="absolute inset-x-0 flex flex-col items-center gap-1.5" style={{ top: px(370) }}>
                {look.hatched ? <LvGauge chara={look} /> : <EggGauge chara={look} />}
              </div>
              <div className="absolute left-1/2 flex w-[300px] -translate-x-1/2 flex-col gap-2.5" style={{ top: px(414) }}>
                {look.hatched ? (
                  <BigButton icon="grow" onClick={() => setView('grow')}>
                    成長
                  </BigButton>
                ) : (
                  <BigButton
                    icon="grow"
                    locked
                    onClick={(e) => act((s) => Rules.feed(s, CONFIG.FEED_AMOUNT), e.currentTarget.getBoundingClientRect())}
                  >
                    成長
                  </BigButton>
                )}
                <BigButton icon="list" onClick={() => setSheetOpen(true)} badge={todoCount}>
                  タスク
                </BigButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 成長パネル */}
        <AnimatePresence>{grow && <GrowPanel chara={look} bp={state.bp} top={px(486)} />}</AnimatePresence>

        {/* 今日のやること（下から出るシート） */}
        <AnimatePresence>
          {sheetOpen && !grow && <TodaySheet items={items} today={today} state={state} top={px(418)} onClose={() => setSheetOpen(false)} />}
        </AnimatePresence>
      </div>

      {/* 新しい卵のルーレット（いなくなった・卵が割れたあと） */}
      <RouletteOverlay />
    </div>
  );
}

/** 画面の幅 ÷ 390（Figma の幅）。置き場所をこの倍率で拡大・縮小する */
function useScale(ref: React.RefObject<HTMLElement | null>) {
  const [s, setS] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setS(el.clientWidth / 390);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return s;
}

/** 今の時刻（30秒ごとに更新） */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function DateTime({ today, top }: { today: string; top: number }) {
  const now = useNow();
  const d = parseDate(today);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-x-0 text-center font-bold text-sky"
      style={{ top }}
    >
      <p className="text-sm">
        {d.getMonth() + 1}月{d.getDate()}日 {WEEKDAYS[d.getDay()]}曜日
      </p>
      <p className="tabular text-[length:calc(36px*var(--fs))] leading-[1.25]">
        {now.getHours()}:{String(now.getMinutes()).padStart(2, '0')}
      </p>
    </motion.div>
  );
}

/** 白い丸い札（BP・連続日数） */
function Pill({ children, className = '', style, label }: { children: ReactNode; className?: string; style?: React.CSSProperties; label: string }) {
  return (
    <div
      className={`flex h-[38px] items-center gap-2 rounded-[19px] border-[0.5px] border-line bg-card pr-3.5 pl-2 text-ink shadow-[0_10px_15px_rgb(40_60_120/0.14)] ${className}`}
      style={style}
      role="status"
      aria-label={label}
    >
      {children}
    </div>
  );
}

/** 親密度のハート（5こ）。サボると減り、0になるといなくなる */
export function Hearts({ affection, className = '' }: { affection: number; className?: string }) {
  const n = Math.ceil((affection / CONFIG.AFFECTION_MAX) * 5);
  return (
    <span className={`inline-flex gap-px ${className}`} role="img" aria-label={`親密度 ${affection} / ${CONFIG.AFFECTION_MAX}`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < n ? 'text-[#ff6f8a]' : 'text-[#d5d8e0]'} aria-hidden="true">
          ♥
        </span>
      ))}
    </span>
  );
}

function LvGauge({ chara }: { chara: Chara }) {
  return (
    <>
      <p className="flex items-center gap-1.5 text-xs font-bold text-sub">
        <span>
          {Rules.charaName(chara)} Lv.{chara.lv}　次のLvまで{' '}
          <span className="tabular">
            {chara.exp} / {CONFIG.EXP_PER_LV}
          </span>
        </span>
        <Hearts affection={chara.affection} className="text-[length:calc(11px*var(--fs))]" />
      </p>
      <div className="h-2 w-[220px] overflow-hidden rounded bg-gauge-bg">
        <motion.div
          className="h-full rounded bg-gauge"
          animate={{ width: `${(chara.exp / CONFIG.EXP_PER_LV) * 100}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>
    </>
  );
}

function EggGauge({ chara }: { chara: Chara }) {
  const left = CONFIG.EGG_DAYS - chara.eggDays;
  return (
    <>
      <p className="text-xs font-bold text-sub">
        生まれるまで あと{left}日　今日 {chara.eggDays + 1} / {CONFIG.EGG_DAYS} 日目
      </p>
      <div className="flex gap-1">
        {Array.from({ length: CONFIG.EGG_DAYS }, (_, i) => (
          <span
            key={i}
            className={`h-2 w-[70px] rounded ${i < chara.eggDays ? 'bg-gauge' : i === chara.eggDays ? 'bg-[#b9e39a]' : 'bg-gauge-bg'}`}
          />
        ))}
      </div>
    </>
  );
}

function BigButton({
  icon,
  children,
  onClick,
  badge,
  locked,
}: {
  icon: 'grow' | 'list';
  children: ReactNode;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  badge?: number;
  locked?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-[56px] items-center justify-center gap-2.5 rounded-[20px] border px-[18px] transition-transform active:scale-[0.97] ${
        locked
          ? 'border-line/70 bg-white/55 text-mute'
          : 'border-line bg-card text-ink shadow-[0_2px_8px_rgb(31_41_69/0.14)]'
      }`}
    >
      <Icon name={icon} className="size-[30px]" strokeWidth={2.2} />
      <span className="text-lg font-bold">{children}</span>
      {locked && (
        <span className="flex items-center gap-1 text-[length:calc(11px*var(--fs))] font-bold">
          <Icon name="lock" className="size-4" />
          生まれたら使える
        </span>
      )}
      {!!badge && <span className="tabular rounded-[10px] bg-blue-strong px-2 py-[1px] text-[length:calc(13px*var(--fs))] font-bold text-white">{badge}</span>}
    </button>
  );
}

// ---------- 今日のやること（シート） ----------

function TodaySheet({
  items,
  today,
  state,
  top,
  onClose,
}: {
  items: DayItem[];
  today: string;
  state: GameState;
  top: number;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'task' | 'routine'>('task');
  const [editing, setEditing] = useState<Task | null>(null);
  const tasks = items.filter((i) => i.type === 'task');
  const routines = items
    .filter((i) => i.type === 'routine')
    .sort((a, b) => timeKey(routineTime(state, a.id)).localeCompare(timeKey(routineTime(state, b.id))));
  const list = (mode === 'task' ? tasks : routines).sort((a, b) => Number(a.status !== 'todo') - Number(b.status !== 'todo'));
  const left = (l: DayItem[]) => l.filter((i) => i.status === 'todo').length;

  return (
    <motion.section
      aria-label="今日のやること"
      className="absolute inset-x-0 flex flex-col rounded-t-[38px] border-[0.5px] border-line bg-card shadow-[var(--shadow-float)]"
      style={{ top, bottom: NAV }}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 32, stiffness: 320 }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="タスクをしまう"
        className="mx-auto mt-2 mb-1 grid h-5 w-20 place-items-center"
      >
        <span className="h-[5px] w-10 rounded-[3px] bg-[#c7ccd9]" />
      </button>
      <div className="px-5 pb-3">
        <Segmented
          id="home-sheet"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'task', label: `タスク ${left(tasks)}` },
            { value: 'routine', label: `ルーティン ${left(routines)}` },
          ]}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        {list.length ? (
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {list.map((i) => (
                <motion.li key={`${i.type}-${i.id}`} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <ItemRow
                    name={i.name}
                    tag={i.tag}
                    status={i.status}
                    meta={i.type === 'routine' ? routineMeta(state, i.id) : taskMeta(state, i.id, today)}
                    onStatus={(next, rect) => act((s) => Rules.setStatus(s, i, next), rect)}
                    trailing={
                      i.type === 'task' ? (
                        <button
                          type="button"
                          aria-label={`「${i.name}」を編集`}
                          onClick={() => setEditing(state.tasks.find((t) => t.id === i.id) ?? null)}
                          className="-mr-1 grid size-8 shrink-0 place-items-center rounded-full text-sub hover:bg-bg"
                        >
                          <Icon name="more" className="size-5" />
                        </button>
                      ) : undefined
                    }
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <p className="py-6 text-center text-sm text-sub">
            {mode === 'task' ? '今日までのタスクはありません。タスクのタブから追加しよう' : '今日のルーティンはありません'}
          </p>
        )}
      </div>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title="タスクを編集">
        {editing && <TaskForm task={editing} today={today} onDone={() => setEditing(null)} />}
      </Sheet>
    </motion.section>
  );
}

function routineTime(state: GameState, id: string) {
  return state.routines.find((r) => r.id === id)?.time ?? null;
}

function routineMeta(state: GameState, id: string) {
  const t = routineTime(state, id);
  return t ? `${t}・ルーティン` : 'ルーティン';
}

function taskMeta(state: GameState, id: string, today: string) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t?.due) return '期限なし';
  const time = t.time ? ` ${t.time}` : '';
  if (t.due < today) return `期限切れ ${formatDate(t.due)}`;
  return `今日${time}まで`;
}

// ---------- 成長 ----------

/** 次の姿まで、あといくつ EXP がいるか */
function growth(chara: Chara) {
  const stages = CONFIG.STAGES;
  const cur = Rules.stageOf(chara);
  const idx = stages.findIndex((x) => x.id === cur.id);
  const next = stages[idx + 1] ?? null;
  if (!next) return { cur, next: null, have: 0, need: 0 };
  const from = Math.max(cur.minLv, 1);
  const need = (next.minLv - from) * CONFIG.EXP_PER_LV;
  const have = Math.min(need, (chara.lv - from) * CONFIG.EXP_PER_LV + chara.exp);
  return { cur, next, have, need };
}

function GrowPanel({ chara, bp, top }: { chara: Chara; bp: number; top: number }) {
  const g = growth(chara);
  const curIdx = CONFIG.STAGES.findIndex((x) => x.id === g.cur.id);
  return (
    <motion.section
      aria-label="成長"
      className="absolute inset-x-0 rounded-t-[28px] border-[0.5px] border-line bg-card px-[31px] pt-6 pb-4 shadow-[0_10px_15px_rgb(40_60_120/0.14)]"
      style={{ minHeight: `calc(100% - ${top}px - env(safe-area-inset-top) - 75px)`, bottom: NAV }}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 32, stiffness: 320 }}
    >
      <div className="flex items-center gap-2.5">
        <h2 className="text-lg font-bold text-ink">成長</h2>
        <span className="tabular rounded-xl bg-blue-light px-2.5 py-[3px] text-[length:calc(13px*var(--fs))] font-bold text-blue-strong">Lv.{chara.lv}</span>
        <span className="ml-auto flex items-center gap-1.5 text-sm font-bold text-ink">
          残りBP <BangBadge size={20} />
          <span className="tabular">{bp}</span>
        </span>
      </div>

      {/* 卵 → ベビー → おとな → ？？？ */}
      <ol className="-mx-2 mt-4 flex items-start">
        {CONFIG.STAGES.map((x, i) => {
          const passed = i < curIdx;
          const now = i === curIdx;
          const label = i > curIdx && i === CONFIG.STAGES.length - 1 ? '？？？' : x.name;
          return (
            <li key={x.id} className="relative flex flex-1 flex-col items-center gap-[6px]">
              {i < CONFIG.STAGES.length - 1 && (
                <span
                  className={`absolute top-[15px] left-[calc(50%+23px)] h-1 w-[calc(100%-46px)] rounded-sm ${i < curIdx ? 'bg-blue-strong' : 'bg-[#d8d8d9]'}`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`grid size-[34px] place-items-center rounded-full ${
                  passed ? 'bg-blue-strong text-white' : now ? 'border-4 border-blue-strong bg-card' : 'border-2 border-[#bbbbbd]'
                }`}
              >
                {passed && <Icon name="check" className="size-4" strokeWidth={2.2} />}
              </span>
              <span className={`text-xs font-bold whitespace-nowrap ${now ? 'text-blue-strong' : 'text-sub'}`}>{label}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex items-center justify-between text-sm font-bold">
        <span className="text-ink">次の姿まで</span>
        <span className="tabular flex items-center gap-1.5 text-blue-strong">
          <BangBadge size={18} />
          {g.next ? `${g.have} / ${g.need}` : 'さいごの姿！'}
        </span>
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-md bg-gauge-bg">
        <motion.div
          className="h-full rounded-md bg-gauge"
          animate={{ width: g.next ? `${(g.have / g.need) * 100}%` : '100%' }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>

      <HoldToFeed />
    </motion.section>
  );
}

/** 長押しでBPを使う青いボタン（キーボードの Enter・スペースは1回押しでOK） */
const HOLD_MS = 550;

function HoldToFeed() {
  const progress = useMotionValue(0);
  const width = useTransform(progress, (v) => `${v * 100}%`);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hint, setHint] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const fire = () => {
    const rect = ref.current?.getBoundingClientRect() ?? null;
    act((s) => Rules.feed(s, CONFIG.FEED_AMOUNT), rect);
  };

  const start = () => {
    setHint(false);
    animate(progress, 1, { duration: HOLD_MS / 1000, ease: 'linear' });
    timer.current = setTimeout(() => {
      timer.current = null;
      fire();
      animate(progress, 0, { duration: 0.25 });
    }, HOLD_MS);
  };
  const stop = () => {
    if (!timer.current) return; // もう出した・押していない
    clearTimeout(timer.current);
    timer.current = null;
    setHint(true);
    animate(progress, 0, { duration: 0.2 });
  };

  return (
    <>
      <button
        ref={ref}
        type="button"
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fire();
          }
        }}
        className="relative mt-3.5 flex h-[50px] w-full touch-none items-center justify-center gap-2 overflow-hidden rounded-[25px] bg-blue-strong text-base font-bold text-white shadow-[0_4px_5px_rgb(10_94_217/0.3)] select-none"
      >
        <motion.span className="absolute inset-y-0 left-0 bg-white/25" style={{ width }} aria-hidden="true" />
        <BangBadge size={22} />
        <span className="relative">{CONFIG.FEED_AMOUNT} を使って成長させる</span>
      </button>
      <p className={`mt-1.5 text-center text-xs font-bold ${hint ? 'text-blue-strong' : 'text-sub'}`} aria-live="polite">
        {hint ? '長押ししてね（押したまま少し待つ）' : 'タスクを完了すると ！ がたまります'}
      </p>
    </>
  );
}

/** 期限が近いタスクがあれば、キャラが知らせる（いちばん近いもの1つ） */
function reminder(state: GameState): string | null {
  const today = Rules.today(state);
  const near = state.tasks
    .filter((t) => t.status === 'todo' && t.due && t.due >= today && daysBetween(today, t.due) <= 1)
    .sort((a, b) => a.due!.localeCompare(b.due!))[0];
  if (!near || !state.chara.hatched) return null;
  return persona(state.chara).deadline(near.name, daysBetween(today, near.due!));
}

/** Lvは変えるが、姿（段階）は変えない。段階が変わる分は次の evolve で */
function setLvKeepStage(look: Chara, lv: number): Chara & { pendingLv: number } {
  const before = Rules.stageOf(look);
  const after = Rules.stageOf({ ...look, lv });
  let shownLv = lv;
  if (after.id !== before.id) shownLv = lv > look.lv ? after.minLv - 1 : before.minLv; // 境目の手前で止める
  return { ...look, lv: shownLv, pendingLv: lv };
}

/**
 * イベント1つぶんの セリフ・顔・動き
 * show(look, face) で見た目を変える。最後の顔を返す
 */
async function playEvent(
  q: Queued,
  look: Chara & { pendingLv?: number },
  show: (look: Chara, face: Face) => void,
): Promise<Face> {
  const e = q.event;
  const say = (t: string) => stage.setMessage(t);
  const P = persona(look); // 性格でセリフと動きが変わる

  switch (e.type) {
    case 'done':
      if (!look.hatched) {
        say(SERIFS.egg);
        show(look, 'normal');
        await charaCtl.react('wobble');
        return 'normal';
      }
      say(pick(P.done));
      show(look, 'surprised');
      await charaCtl.react(P.motion.done);
      return 'surprised';
    case 'failed':
      say(look.hatched ? P.failed : SERIFS.egg);
      show(look, 'sad');
      await charaCtl.react(P.motion.failed);
      return 'sad';
    case 'allDone':
      say(look.hatched ? P.allDone : '（卵が ぐらぐら ゆれている…！）');
      show(look, 'surprised');
      await charaCtl.react(look.hatched ? P.motion.allDone : 'wobble');
      return 'surprised';
    case 'fed':
      say(P.fed);
      show(look, 'normal');
      await fx.orbs(q.rect, 5);
      await charaCtl.react('munch');
      return 'normal';
    case 'levelUp': {
      const next = setLvKeepStage(look, e.lv);
      next.exp = Math.min(look.exp, CONFIG.EXP_PER_LV - 1);
      say(P.levelUp(e.lv));
      show(next, 'surprised');
      charaCtl.mark(`Lv.${e.lv}`, 'lv');
      await charaCtl.react('spin');
      return 'surprised';
    }
    case 'evolve':
      say(P.evolve(e.stage));
      show({ ...look, lv: look.pendingLv ?? look.lv }, 'surprised');
      charaCtl.confetti(14);
      await charaCtl.react('pop');
      return 'surprised';
    case 'cantFeedEgg':
      say(SERIFS.cantFeedEgg);
      show(look, 'normal');
      await charaCtl.react('wobble');
      return 'normal';
    case 'noBp':
      say(P.noBp);
      show(look, 'sad');
      await charaCtl.react('shake');
      return 'sad';
    case 'eggCrack':
      say(SERIFS.eggCrack(e.eggDays));
      show({ ...look, eggDays: e.eggDays }, 'normal');
      await charaCtl.react('wobble');
      return 'normal';
    case 'hatch': {
      say(SERIFS.hatchBefore);
      show(look, 'normal');
      await charaCtl.react('wobble');
      await charaCtl.react('wobble');
      say(P.hatch);
      show({ ...look, hatched: true, lv: 1, maxLv: 1, exp: 0 }, 'surprised');
      charaCtl.mark('！');
      charaCtl.confetti(16);
      await charaCtl.react('pop');
      return 'surprised';
    }
    case 'dayClear':
      say(P.dayClear);
      show({ ...look, affection: e.affection }, 'surprised');
      await charaCtl.react('jump');
      return 'surprised';
    case 'affectionDown': {
      say(P.affectionDown(e.unfinished, e.affection));
      show({ ...look, affection: e.affection }, 'sad');
      charaCtl.mark('♥ ↓', 'down');
      await charaCtl.react('droop');
      return 'sad';
    }
    case 'graduate': {
      // 最終形態まで育った → なかまに入って、新しい卵がとどく
      say(SERIFS.graduate(e.name));
      show({ ...look, lv: look.pendingLv ?? look.lv }, 'surprised');
      charaCtl.confetti(18);
      await charaCtl.react('party');
      await wait(1400);
      await charaCtl.react('vanish');
      await wait(300);
      const egg = getState().chara;
      await roulette.play(egg.kind);
      show({ ...egg, hatched: false, eggDays: 0, lv: 0, exp: 0 }, 'normal');
      say(`${SERIFS.newEgg} 前の子には「その他」の モンスター変更で いつでも会えるよ`);
      await charaCtl.react('rollIn');
      return 'normal';
    }
    case 'switch': {
      // モンスター変更
      // 「その他」から来るので、前の子は見せずに、新しい子が転がって入ってくる
      const now = getState().chara;
      show(now, now.hatched ? 'surprised' : 'normal');
      say(now.hatched ? persona(now).hello : SERIFS.egg);
      await charaCtl.react('rollIn');
      return now.hatched ? 'surprised' : 'normal';
    }
    case 'eggBroken':
    case 'left': {
      say(e.type === 'left' ? SERIFS.left(e.name) : SERIFS.eggBroken);
      show(look, 'sad');
      await wait(900);
      await charaCtl.react('vanish');
      await wait(400);
      // 新しい卵をルーレットでえらぶ（何が生まれるかはランダム）
      const egg = getState().chara;
      await roulette.play(egg.kind);
      show({ ...egg, hatched: false, eggDays: 0, lv: 0, exp: 0 }, 'normal');
      say(SERIFS.newEgg);
      await charaCtl.react('rollIn');
      return 'normal';
    }
    case 'talk':
      say(greeting(look));
      show(look, look.hatched ? 'surprised' : 'normal');
      await charaCtl.react(look.hatched ? P.motion.talk : 'wobble');
      return look.hatched ? 'surprised' : 'normal';
  }
}
