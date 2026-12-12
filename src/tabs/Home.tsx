// =============================================================
// Home.tsx  ホームタブ（Figma「画面案 v3実験」のホームA・卵の3日間・成長）
//
// 画面は3つの形がある:
//   ふだん      … 時間帯の景色（朝・昼・夜）・日付と時刻・ふきだし・キャラ・「成長」「タスク」ボタン
//   タスク      … 「タスク」を押すと下からシートが出る（今日のタスク／ルーティン）
//                  下にスワイプ・景色を押す・下の「ホーム」を押すと しまう
//   成長        … 「成長」を押すと別の画面。BPをあげてLvを上げる（1Lv分／ぜんぶ）
// 置き場所は Figma の 390px 幅の数字をそのまま使い、画面の幅に合わせて拡大・縮小する（s 倍）。
//
// キャラのリアクションの流れ:
//   1. どこかのタブでボタンが押される → store.act() がルールを実行
//   2. 返ってきたイベントが「順番待ち」（chara/stage.ts）に入る
//   3. ホームが表示されているとき、playEvent() で1つずつ セリフ＋動き を再生する
//   リアクションの途中は、次の「完了」「できなかった」や「成長」は押せない（12/11 決定）
// 動きの中身は chara/CharaStage.tsx、セリフは chara/serifs.ts にある。
// =============================================================

import { animate, AnimatePresence, motion, useDragControls, useMotionValue, useTransform, type DragControls } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { celebrate } from '../chara/celebrate';
import { CharaArt, type Face } from '../chara/CharaArt';
import { CharaStage, charaCtl } from '../chara/CharaStage';
import { roulette, RouletteOverlay } from '../chara/EggRoulette';
import { fx } from '../chara/fx';
import { wait } from '../chara/motionPref';
import { doneLine, greeting, persona, pick, SERIFS, steady, talkLine, tierOf } from '../chara/serifs';
import { buzz, playOrb, playSmallCrack, playSound, type SoundName } from '../chara/sfx';
import { stage, useStage, type Queued } from '../chara/stage';
import { BangBadge, Icon, InfinityMark } from '../components/icons';
import { ItemRow } from '../components/ItemRow';
import { useScene } from '../components/scene';
import { inputClass, MainButton, Menu, MenuItem, Segmented, Sheet } from '../components/ui';
import { CONFIG } from '../game/config';
import { daysBetween, formatDate, parseDate, timeKey, WEEKDAYS } from '../game/date';
import * as Rules from '../game/rules';
import { postUrl, todayAchievement } from '../game/share';
import type { Chara, DayItem, GameState, Task } from '../game/types';
import { act, checkDate, getState, useGame } from '../store';
import { ItemDetail, TaskDetail, TaskForm } from './Tasks';

type View = 'main' | 'grow';

/** 下のタブバーの高さ（シートやパネルはこの上に置く） */
const NAV = 'calc(env(safe-area-inset-bottom) + 75px)';

/** とくべつな子（ホシマジョ）の卵か（12/12） */
/** 新しい卵が届いたときのナレーション（夜空の卵・太陽の卵は とくべつ） */
const eggLine = (c: Chara) => {
  const sp = Rules.kindOf(c).special;
  return sp === 'star' ? SERIFS.starEgg : sp === 'sun' ? SERIFS.sunEgg : SERIFS.newEgg;
};

/** 下の「ホーム」タブを、ホームにいるときに押した（App.tsx から送る） */
export const HOME_TAB_EVENT = 'home-tab-pressed';

export function Home() {
  const state = useGame();
  const st = useStage();
  const scene = useScene();
  const [face, setFace] = useState<Face>('normal');
  const [view, setView] = useState<View>('main');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [panelTop, setPanelTop] = useState<number | null>(null); // 成長パネルの上のふち（キャラを その上に置く）
  const alive = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const s = useScale(boxRef);
  const px = (n: number) => n * s;

  const today = Rules.today(state);
  const look = st.look ?? state.chara; // 再生中は少し前の姿を見せる
  const items = Rules.itemsForDay(state, today);
  const done = todayAchievement(state);
  const todoCount = items.filter((i) => i.status === 'todo').length;
  const busy = st.playing || st.queue.length > 0;

  // ---------- 再生 ----------
  useEffect(() => {
    alive.current = true;
    celebrate.setHome(true);
    return () => {
      celebrate.setHome(false);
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
          // ver3（ラグ対策）: 1つのリアクションが 何かで止まっても、しばらくしたら次へ進む（ずっと押せなくならないように）
          // お祝い画面（allDone）は、閉じるまで待つ
          const limit = q.event.type === 'allDone' ? 600_000 : q.event.type === 'graduate' || q.event.type === 'left' || q.event.type === 'eggBroken' ? 20000 : 9000;
          const r = await Promise.race([
            playEvent(q, current, (c, f) => {
              current = c;
              stage.setLook(structuredClone(c));
              setFace(f);
            }),
            wait(limit).then(() => null),
          ]);
          if (r) lastFace = r;
        } catch (e) {
          console.error(e);
        }
        await wait(220);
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

  // 下の「ホーム」を押したら、シートや成長画面をしまって ふだんの画面にもどる
  useEffect(() => {
    const onHome = () => {
      setSheetOpen(false);
      setView('main');
    };
    window.addEventListener(HOME_TAB_EVENT, onHome);
    return () => window.removeEventListener(HOME_TAB_EVENT, onHome);
  }, []);

  // ---------- ふきだし ----------
  let title = st.message || reminder(state) || greeting(state.chara, state.settings.userName);
  let sub: string | null = null;
  if (!st.message) {
    if (view === 'grow' && look.hatched) {
      const g = growth(look);
      // 性格でセリフが変わる
      const P = persona(look);
      if (g.next) [title, sub] = steady(P.want(g.need - g.have, g.next.name));
      else title = steady(P.maxed);
    } else if (!look.hatched) {
      title = `今日は ${look.eggDays + 1}日目！`;
      sub = '今日のやることを全部終わらせよう';
    } else if (items.length <= 1) {
      sub = 'タスクを入れて驚かせてね';
    } else if (todoCount > 0) {
      sub = `まだのやることが ${todoCount}つあるよ`;
    } else {
      sub = '今日の分は全部終わった！';
    }
  }

  const grow = view === 'grow';

  // 成長画面のキャラの置き場所（ver2: パネルに隠れないように、パネルの上に収まる大きさ・高さにする）
  const baseTop = px(190);
  const baseSize = px(170);
  let growScale = 255 / 170;
  let growY = px(12);
  if (panelTop != null) {
    const ceil = px(62) + 64; // ふきだしの下
    const floor = panelTop - px(14); // パネルの少し上（影の分）
    const size = Math.max(px(120), Math.min(px(255), floor - ceil));
    growScale = size / baseSize;
    growY = floor - size / 2 - (baseTop + baseSize / 2);
  }
  // ver4: ふだんの画面では、完全体・最終形態からは もう少し大きく出す（キラキラが ボタンに かぶってもいい）。
  // 上の ふきだしに 頭が隠れないように、おもに下へ大きくして、そのぶん Lvゲージとボタンを 下げる
  const boost = grow ? 1 : (STAGE_BOOST[Rules.stageOf(look).id] ?? 1);
  const boostY = (boost - 1) * baseSize * 0.3; // キャラを下げる量
  const feetY = (boost - 1) * baseSize * 0.42 + boostY; // 足もと（影）が下がる量
  const panelShift = Math.round((boost - 1) * baseSize * 0.8); // ゲージとボタンを下げる量
  const talk = () => {
    if (!stage.busy()) stage.enqueue([{ type: 'talk' }], structuredClone(state.chara), null);
  };

  return (
    <div
      ref={boxRef}
      className="relative overflow-hidden"
      style={{
        height: `max(100dvh, ${px(grow ? 700 : 620)}px)`,
      }}
    >
      {/* 背景（時間帯で 朝・昼・夜）。ダークモードでは scene-dim で少し暗くなる */}
      <div className="scene-dim absolute inset-0" style={{ background: scene.sky }} />
      <img src={scene.src} alt="" aria-hidden="true" className="scene-dim pointer-events-none absolute inset-x-0 top-0 w-full select-none" draggable={false} />
      <div className="scene-dim absolute inset-x-0 bottom-0" style={{ top: px(840), background: scene.ground }} />

      <div className="absolute inset-x-0 top-[env(safe-area-inset-top)] bottom-0">
        {/* 左上: もどる（成長）／今日やったことを Xに投稿（1つでも終わったら出る） */}
        <div className="absolute z-[1]" style={{ left: px(14), top: px(grow ? 16 : 10) }}>
          {grow ? (
            <button type="button" onClick={() => setView('main')} className="flex items-center gap-1 rounded-full bg-card/80 py-1 pr-3 pl-1.5 text-sm font-bold text-blue backdrop-blur">
              <Icon name="back" className="size-[22px]" />
              ホーム
            </button>
          ) : (
            done && (
              <a
                href={postUrl(state.chara, done)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`今日やったこと${done.count}つを Xに投稿する`}
                className="flex h-[38px] items-center gap-1.5 rounded-full bg-[#14171c] pr-3.5 pl-3 text-[length:calc(13px*var(--fs))] font-bold text-white shadow-[var(--shadow-soft)] transition-transform active:scale-[0.97]"
              >
                <Icon name="share" className="size-[18px]" />
                Xに投稿
              </a>
            )
          )}
        </div>

        {/* 右上: BP と 連続日数 */}
        <Pill className="absolute z-[1]" style={{ right: px(14), top: px(8) }} label={`びっくりポイント ${state.bp}`}>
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
        <AnimatePresence>{!grow && <DateTime today={today} top={px(58)} color={scene.text} />}</AnimatePresence>

        {/* ふきだし（成長画面では、大きくなったキャラに隠れないように上に出す） */}
        <div className="absolute inset-x-3 z-[2] flex justify-center" style={{ top: px(grow ? 62 : 132) }}>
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
          animate={{ y: grow ? baseTop + baseSize / 2 + growY + (baseSize * growScale) / 2 - px(16) * growScale - px(344) : feetY, scaleX: grow ? growScale * 0.75 : boost }}
          transition={{ type: 'spring', stiffness: 200, damping: 26 }}
          aria-hidden="true"
        />
        <motion.div
          className="absolute left-1/2"
          style={{ width: px(170), height: px(170), marginLeft: px(-85), top: px(190) }}
          animate={{ scale: grow ? growScale : boost, y: grow ? growY : boostY }}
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
              <div className="absolute inset-x-0 flex justify-center" style={{ top: px(366) + panelShift }}>
                <div className="flex flex-col items-center gap-1.5 rounded-2xl bg-card/85 px-3.5 py-2 shadow-[0_2px_8px_rgb(31_41_69/0.1)] backdrop-blur">
                  {look.hatched ? <LvGauge chara={look} /> : <EggGauge chara={look} />}
                </div>
              </div>
              <div className="absolute left-1/2 flex w-[300px] -translate-x-1/2 flex-col gap-2.5" style={{ top: px(448) + panelShift }}>
                {look.hatched ? (
                  <BigButton icon="grow" onClick={() => setView('grow')}>
                    成長
                  </BigButton>
                ) : (
                  <BigButton
                    icon="grow"
                    locked
                    onClick={(e) => act((s) => Rules.feed(s, 1), e.currentTarget.getBoundingClientRect())}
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
        <AnimatePresence>{grow && <GrowPanel chara={look} bp={state.bp} busy={busy} top={px(486)} onTop={setPanelTop} />}</AnimatePresence>

        {/* 今日のやること（下から出るシート）。景色を押すと しまう */}
        <AnimatePresence>
          {sheetOpen && !grow && (
            <motion.button
              key="sheet-backdrop"
              type="button"
              aria-label="タスクをしまう"
              className="absolute inset-0 z-[3] cursor-default"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheetOpen(false)}
            />
          )}
          {sheetOpen && !grow && <TodaySheet key="sheet" items={items} today={today} state={state} busy={busy} onClose={() => setSheetOpen(false)} />}
        </AnimatePresence>
      </div>

      {/* その日はじめて開いたときの「〇日連続！」 */}
      <AnimatePresence>{st.banner && <StreakBanner streak={st.banner.streak} />}</AnimatePresence>

      {/* 新しい卵のルーレット（いなくなった・卵が割れたあと） */}
      <RouletteOverlay />

      {/* 卵がかえったら 名前をつける（ver3） */}
      <Sheet open={st.naming} onClose={() => stage.setNaming(false)} title="名前をつけよう">
        {st.naming && <NameForm chara={state.chara} onDone={() => stage.setNaming(false)} />}
      </Sheet>
    </div>
  );
}

/** うまれた子の名前（ver3: 卵がかえったときに出す。あとから設定の「プロフィール」でも変えられる） */
function NameForm({ chara, onDone }: { chara: Chara; onDone: () => void }) {
  const kind = Rules.kindOf(chara);
  const [name, setName] = useState('');
  const save = (v: string) => {
    act((s) => {
      s.chara.name = v.trim();
    });
    stage.setMessage(v.trim() ? `${v.trim()}！ いい名前でしょ？ これからよろしくね！` : '');
    onDone();
  };
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save(name);
      }}
    >
      <div className="flex items-center gap-3">
        <CharaArt chara={chara} face="happy" className="w-[84px] shrink-0" />
        <p className="text-sm text-ink2">
          {SERIFS.askName}
          <br />
          <span className="text-xs text-sub">後から設定の「プロフィール」でも変えられます</span>
        </p>
      </div>
      <input
        className={inputClass}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={`例：${kind.name}`}
        maxLength={12}
        autoFocus
        aria-label="キャラの名前"
      />
      <MainButton type="submit" tone="blue" className="w-full" disabled={!name.trim()}>
        この名前にする
      </MainButton>
      <button type="button" className="w-full text-center text-xs font-bold text-mute" onClick={() => save('')}>
        後で（「{kind.name}」のまま）
      </button>
    </form>
  );
}

/** ふだんのホームで、姿ごとに どれだけ大きく出すか（ver4） */
const STAGE_BOOST: Partial<Record<string, number>> = { complete: 1.2, final: 1.32, ultimate: 1.4 };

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

function DateTime({ today, top, color }: { today: string; top: number; color: string }) {
  const now = useNow();
  const d = parseDate(today);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-x-0 text-center font-bold"
      style={{ top, color }}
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

/** 好感度のハート（5こ）。サボると減り、0になるといなくなる */
export function Hearts({ affection, className = '' }: { affection: number; className?: string }) {
  const n = Math.ceil((affection / CONFIG.AFFECTION_MAX) * 5);
  return (
    <span className={`inline-flex gap-px ${className}`} role="img" aria-label={`好感度 ${affection} / ${CONFIG.AFFECTION_MAX}`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < n ? 'text-[#ff6f8a]' : 'text-[#d5d8e0]'} aria-hidden="true">
          ♥
        </span>
      ))}
    </span>
  );
}

/** 好感度の気分（ハートの横に出す一言） */
export function moodLabel(affection: number) {
  const t = tierOf(affection);
  return t === 'high' ? '仲良し' : t === 'mid' ? '普通' : '寂しい…';
}

function LvGauge({ chara }: { chara: Chara }) {
  const need = Rules.expToNext(chara.lv);
  return (
    <>
      <p className="flex items-center gap-2 text-xs font-bold text-ink2">
        <span>
          {Rules.charaName(chara)} Lv.{chara.lv}
        </span>
        <span className="tabular text-sub">
          次まで {Math.min(chara.exp, need)} / {need}
        </span>
      </p>
      <div className="h-2 w-[220px] overflow-hidden rounded bg-gauge-bg">
        <motion.div
          className="h-full rounded bg-gauge"
          animate={{ width: `${Math.min(1, chara.exp / need) * 100}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>
      <p className="flex items-center gap-1.5 text-xs font-bold text-ink2">
        好感度
        <Hearts affection={chara.affection} className="text-[length:calc(15px*var(--fs))] leading-none" />
        <span className={tierOf(chara.affection) === 'low' ? 'text-ng' : 'text-sub'}>{moodLabel(chara.affection)}</span>
      </p>
    </>
  );
}

function EggGauge({ chara }: { chara: Chara }) {
  const days = Rules.eggDaysOf(chara.kind); // とくべつな卵だけ7日（ver7）
  const left = days - chara.eggDays;
  return (
    <>
      <p className="text-xs font-bold text-ink2">
        生まれるまであと{left}日　今日 {chara.eggDays + 1} / {days} 日目
      </p>
      <div className="flex w-[218px] gap-1">
        {Array.from({ length: days }, (_, i) => (
          <span
            key={i}
            className={`h-2 flex-1 rounded ${i < chara.eggDays ? 'bg-gauge' : i === chara.eggDays ? 'bg-[#b9e39a]' : 'bg-gauge-bg'}`}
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
          ? 'border-line/70 bg-white/70 text-mute'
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

// ---------- その日はじめて開いたとき ----------

function StreakBanner({ streak }: { streak: number }) {
  const big = Rules.isStreakMilestone(streak);
  return (
    <motion.div
      className="pointer-events-none absolute inset-0 z-40 grid place-items-center bg-[#1f2945]/25"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      role="status"
      aria-live="polite"
    >
      <motion.div
        className={`relative flex w-[270px] flex-col items-center rounded-[32px] border px-6 py-6 text-center text-[#1f2945] shadow-[var(--shadow-lift)] ${
          big ? 'border-[#f2c14e] bg-gradient-to-b from-[#fff3c4] to-[#ffe0ec]' : 'border-[#a9c8f2] bg-gradient-to-b from-[#fff7e6] to-[#e6f0ff]'
        }`}
        initial={{ scale: 0.7, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
      >
        {big && (
          <motion.span
            className="absolute -top-4 rounded-full bg-[#ff8f5a] px-4 py-1 text-sm font-black text-white shadow-[var(--shadow-soft)]"
            initial={{ scale: 0, rotate: -12 }}
            animate={{ scale: [0, 1.2, 1], rotate: [-12, 6, -4] }}
            transition={{ delay: 0.35, duration: 0.6 }}
          >
            おめでとう！
          </motion.span>
        )}
        <InfinityMark className="w-[46px]" />
        {streak > 0 ? (
          <>
            <p className="mt-2 text-sm font-bold text-[#4a5270]">きのうまでで</p>
            <p className="font-black">
              <CountUp to={streak} className={`tabular leading-none ${big ? 'text-[68px] text-[#d9480f]' : 'text-[56px]'}`} />
              <span className="text-2xl">日連続！</span>
            </p>
            <p className="mt-2 text-xs font-bold text-[#4a5270]">
              {big ? milestoneNote(streak) : '今日も全部終わらせて伸ばそう'}
            </p>
          </>
        ) : (
          <>
            <p className="mt-3 text-[28px] leading-tight font-black">今日から<br />スタート！</p>
            <p className="mt-2 text-xs font-bold text-[#4a5270]">やることを全部終わらせると 1日目</p>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

/** きりのいい数字の日の、ひとこと */
function milestoneNote(n: number) {
  if (n >= 100) return `${n}日！ もう立派な習慣だね。本当にすごい！`;
  if (n >= 30) return 'ひと月以上続いた！ 胸を張っていいよ';
  if (n >= 7) return '1週間以上続いた！ この調子！';
  return 'いい流れ！ このまま続けよう';
}

/** 0 から to まで数字が増えていく */
function CountUp({ to, className = '' }: { to: number; className?: string }) {
  const v = useMotionValue(0);
  const text = useTransform(v, (x) => String(Math.round(x)));
  useEffect(() => {
    const c = animate(v, to, { duration: Math.min(1.2, 0.3 + to * 0.08), ease: 'easeOut' });
    return () => c.stop();
  }, [to, v]);
  return <motion.span className={className}>{text}</motion.span>;
}

// ---------- 今日のやること（シート） ----------

function TodaySheet({
  items,
  today,
  state,
  busy,
  onClose,
}: {
  items: DayItem[];
  today: string;
  state: GameState;
  busy: boolean;
  onClose: () => void;
}) {
  // タスクが残っていなくて ルーティンが残っているときは、ルーティンから見せる（はじめての人は ルーティンだけのことが多い）
  const [mode, setMode] = useState<'task' | 'routine'>(() => {
    const todo = (type: DayItem['type']) => items.some((i) => i.type === type && i.status === 'todo');
    return !todo('task') && todo('routine') ? 'routine' : 'task';
  });
  const [editing, setEditing] = useState<Task | null>(null);
  const [viewing, setViewing] = useState<DayItem | null>(null); // 行を押して開いた「くわしく」（ver6）
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const viewingTask = viewing?.type === 'task' ? state.tasks.find((t) => t.id === viewing.id) : undefined;
  const drag = useDragControls();
  const login = items.filter((i) => i.type === 'login');
  const tasks = items.filter((i) => i.type === 'task');
  const routines = items
    .filter((i) => i.type === 'routine')
    .sort((a, b) => timeKey(routineTime(state, a.id)).localeCompare(timeKey(routineTime(state, b.id))));
  // まだのものを上に。完了したものは下に移動する
  const byStatus = (l: DayItem[]) => [...l].sort((a, b) => order(a.status) - order(b.status));
  // 同じ状態の中では、優先度（★）の多い順（ver6）
  const star = (i: DayItem) => state.tasks.find((t) => t.id === i.id)?.priority ?? 0;
  const byStar = [...tasks].sort((a, b) => star(b) - star(a));
  const list = mode === 'task' ? [...byStatus(byStar), ...login] : byStatus(routines);
  const expired = mode === 'task' ? Rules.expiredTasks(state, today) : [];
  const left = (l: DayItem[]) => l.filter((i) => i.status === 'todo').length;

  // 全部達成ボーナスまで あといくつ
  const real = items.filter((i) => i.type !== 'login');
  const notDone = items.filter((i) => i.status !== 'done').length;
  const bonusGot = !!state.bonusGiven[today];

  return (
    <motion.section
      aria-label="今日のやること"
      className="absolute inset-x-0 z-[4] flex flex-col rounded-t-[38px] border-[0.5px] border-line bg-card shadow-[var(--shadow-float)]"
      style={{ top: '44%', bottom: NAV }}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 32, stiffness: 320 }}
      drag="y"
      dragControls={drag}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.8 }}
      onDragEnd={(_, info) => {
        if (info.offset.y > 80 || info.velocity.y > 450) onClose();
      }}
    >
      {/* つまみ（ここを下にスワイプ・押すと しまう） */}
      <SheetHandle onClose={onClose} drag={drag} />
      <div className="px-5 pb-2">
        <Segmented
          id="home-sheet"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'task', label: `タスク ${left(tasks)}` },
            { value: 'routine', label: `ルーティン ${left(routines)}` },
          ]}
        />
        {real.length > 0 && state.chara.hatched && (
          <p
            className={`mt-2 flex items-center justify-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              bonusGot ? 'bg-[#fff1c2] text-[#6b4a00]' : 'bg-bg text-ink2'
            }`}
          >
            <BangBadge size={16} />
            {bonusGot ? `全部達成ボーナス +${CONFIG.ALL_DONE_BONUS} BP ゲット！` : `あと ${notDone}つ終わらせるとボーナス +${CONFIG.ALL_DONE_BONUS} BP`}
          </p>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        {list.length ? (
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {list.map((i) => {
                const key = `${i.type}-${i.id}`;
                const isDone = i.status === 'done';
                const task = i.type === 'task' ? state.tasks.find((t) => t.id === i.id) : undefined;
                return (
                  <motion.li key={key} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative">
                    <ItemRow
                      name={i.name}
                      tag={i.tag}
                      status={i.status}
                      busy={busy}
                      priority={task?.priority}
                      hasMemo={!!task?.memo}
                      onOpen={i.type === 'login' ? undefined : () => setViewing(i)}
                      // ログインは自動で完了。まだになっていたら（ver3: 完了しないことがあった）右スワイプで完了にできる
                      locked={i.type === 'login' && i.status !== 'todo'}
                      rightOnly={i.type === 'login'}
                      meta={i.type === 'login' ? '毎日・開くと自動で完了' : i.type === 'routine' ? routineMeta(state, i.id) : taskMeta(state, i.id, today)}
                      onStatus={(next, rect) => (i.type === 'login' ? next === 'done' && checkDate() : act((s) => Rules.setStatus(s, i, next), rect))}
                      trailing={
                        i.type === 'login' ? undefined : i.type === 'task' ? (
                          <MoreButton label={`「${i.name}」を編集`} onClick={() => setEditing(state.tasks.find((t) => t.id === i.id) ?? null)} />
                        ) : isDone ? (
                          <MoreButton label={`「${i.name}」のメニュー`} active={menuFor === key} onClick={() => setMenuFor(menuFor === key ? null : key)} />
                        ) : undefined
                      }
                    />
                    <AnimatePresence>
                      {menuFor === key && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setMenuFor(null)} />
                          <Menu className="top-[calc(100%-10px)] right-2">
                            <MenuItem
                              icon="back"
                              onClick={() => {
                                setMenuFor(null);
                                act((s) => Rules.setStatus(s, i, 'todo', undefined, true));
                              }}
                            >
                              完了を取り消す（BPも返す）
                            </MenuItem>
                          </Menu>
                        </>
                      )}
                    </AnimatePresence>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        ) : (
          <p className="py-6 text-center text-sm text-sub">{mode === 'task' ? '今日までのタスクはありません。タスクのタブから追加しよう' : '今日のルーティンはありません'}</p>
        )}

        {/* 期限切れ（終わらせると BPはないけど 好感度が上がる） */}
        {expired.length > 0 && (
          <section className="mt-5">
            <h3 className="mb-2 flex items-baseline gap-1.5 text-[length:calc(13px*var(--fs))] font-black text-ink2">
              期限切れ <span className="text-xs font-bold text-mute">終わらせると好感度 ♥+{CONFIG.AFFECTION_LATE}（BPはなし）</span>
            </h3>
            <ul className="space-y-2">
              {expired.map((t) => (
                <li key={t.id}>
                  <ItemRow
                    name={t.name}
                    tag={t.tag}
                    status="failed"
                    late
                    busy={busy}
                    priority={t.priority}
                    hasMemo={!!t.memo}
                    onOpen={() => setViewing({ type: 'task', id: t.id, name: t.name, tag: t.tag, due: t.due, status: t.status })}
                    meta={`期限 ${formatDate(t.due ?? t.failedDate!)}`}
                    onStatus={(next, rect) => act((s) => Rules.setStatus(s, { type: 'task', id: t.id }, next), rect)}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="pt-3 text-center text-[length:calc(11px*var(--fs))] text-mute">右にスワイプで完了・左でできなかった・押すと詳しく見られる</p>
      </div>

      <Sheet open={viewing !== null} onClose={() => setViewing(null)} title={viewing?.type === 'routine' ? 'ルーティンの内容' : 'タスクの内容'}>
        {viewingTask ? (
          <TaskDetail
            task={viewingTask}
            today={today}
            onEdit={() => {
              setViewing(null);
              setEditing(viewingTask);
            }}
          />
        ) : (
          viewing && <ItemDetail name={viewing.name} tag={viewing.tag} meta={routineMeta(state, viewing.id)} />
        )}
      </Sheet>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title="タスクを編集">
        {editing && <TaskForm task={editing} today={today} onDone={() => setEditing(null)} />}
      </Sheet>
    </motion.section>
  );
}

/** シートの上のつまみ。下にスワイプするとシートごと動いて しまう。押しても しまう */
function SheetHandle({ onClose, drag }: { onClose: () => void; drag: DragControls }) {
  return (
    <div className="flex touch-none justify-center pt-1 pb-1.5" onPointerDown={(e) => drag.start(e)}>
      <button type="button" onClick={onClose} aria-label="タスクをしまう" className="grid h-7 w-40 place-items-center">
        <span className="h-[5px] w-10 rounded-[3px] bg-[#c7ccd9]" />
      </button>
    </div>
  );
}

function MoreButton({ label, onClick, active }: { label: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`-mr-1 grid size-8 shrink-0 place-items-center rounded-full text-sub ${active ? 'bg-bg' : 'hover:bg-bg'}`}
    >
      <Icon name="more" className="size-5" />
    </button>
  );
}

function order(s: string) {
  return s === 'todo' ? 0 : s === 'failed' ? 1 : 2;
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

/** 次の姿まで、あといくつ BP がいるか */
function growth(chara: Chara) {
  // ひみつの段階（超最終形態）は 次の姿として出さない（ver3: ロードマップにも出さない）
  const stages = CONFIG.STAGES;
  const cur = Rules.stageOf(chara);
  const idx = stages.findIndex((x) => x.id === cur.id);
  const next = stages.slice(idx + 1).find((x) => !x.secret) ?? null;
  if (!next) return { cur, next: null, have: 0, need: 0 };
  const from = Math.max(cur.minLv, 1);
  const need = Rules.expTotal(next.minLv) - Rules.expTotal(from);
  const have = Math.min(need, Rules.expTotal(chara.lv) - Rules.expTotal(from) + chara.exp);
  return { cur, next, have, need };
}

function GrowPanel({
  chara,
  bp,
  busy,
  top,
  onTop,
}: {
  chara: Chara;
  bp: number;
  busy: boolean;
  top: number;
  /** パネルの上のふちの位置を知らせる（キャラをその上に置くため） */
  onTop: (y: number) => void;
}) {
  const g = growth(chara);
  const roadmap = CONFIG.STAGES.filter((x) => !x.secret);
  // ひみつの姿のときは、ロードマップの さいごまで チェックをつける
  const curIdx = g.cur.secret ? roadmap.length - 1 : roadmap.findIndex((x) => x.id === g.cur.id);
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => onTop(el.offsetTop); // offsetTop は 出てくる途中の動き（transform）を含まない
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [onTop]);
  return (
    <motion.section
      ref={ref}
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

      {/* 卵 → 幼体 → 成体 → 完全体 → 最終形態（いまの姿まで チェックがつく） */}
      <ol className="-mx-2 mt-4 flex items-start">
        {roadmap.map((x, i) => {
          const reached = i <= curIdx;
          const now = i === curIdx;
          const label = i > curIdx && i === roadmap.length - 1 ? '？？？' : x.name;
          return (
            <li key={x.id} className="relative flex flex-1 flex-col items-center gap-[6px]">
              {i < roadmap.length - 1 && (
                <span
                  className={`absolute top-[15px] left-[calc(50%+23px)] h-1 w-[calc(100%-46px)] rounded-sm ${i < curIdx ? 'bg-blue-strong' : 'bg-[#d8d8d9]'}`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`grid size-[34px] place-items-center rounded-full ${
                  reached ? `bg-blue-strong text-white ${now ? 'ring-4 ring-blue-light' : ''}` : 'border-2 border-[#bbbbbd]'
                }`}
              >
                {reached && <Icon name="check" className="size-4" strokeWidth={2.2} />}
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
          {g.next ? `${g.have} / ${g.need}` : '最後の姿！'}
        </span>
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-md bg-gauge-bg">
        <motion.div
          className="h-full rounded-md bg-gauge"
          animate={{ width: g.next ? `${(g.have / g.need) * 100}%` : '100%' }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>

      <FeedButtons chara={chara} bp={bp} busy={busy} />
    </motion.section>
  );
}

/**
 * BPをあげるボタン（12/11 決定: 「1Lv分」と「ぜんぶ」から選ぶ）
 * キャラが食べている間（リアクション中）は押せない。押しすぎてLvが上がりすぎるのを防ぐ
 * 1Lv分のBPがたまっていないときは「1Lv分」は押せず、「ぜんぶ」だけ押せる（ver2）
 */
function FeedButtons({ chara, bp, busy }: { chara: Chara; bp: number; busy: boolean }) {
  const oneLv = Math.max(1, Rules.expToNext(chara.lv) - chara.exp);
  const give = (amount: number, el: HTMLElement) => {
    if (stage.busy() || amount <= 0) return;
    act((s) => Rules.feed(s, amount), el.getBoundingClientRect());
  };
  const disabled = busy || bp <= 0;
  const oneDisabled = disabled || bp < oneLv;
  return (
    <>
      <div className="mt-3.5 flex gap-2">
        <button
          type="button"
          disabled={oneDisabled}
          onClick={(e) => give(oneLv, e.currentTarget)}
          className="flex h-[52px] flex-[3] items-center justify-center gap-2 rounded-[26px] bg-blue-strong text-base font-bold text-white shadow-[0_4px_5px_rgb(10_94_217/0.3)] transition-transform select-none active:scale-[0.97] disabled:opacity-45 disabled:shadow-none"
        >
          <BangBadge size={22} />
          <span>
            1Lv分あげる <span className="tabular text-sm opacity-90">（{oneLv}）</span>
          </span>
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={(e) => give(bp, e.currentTarget)}
          className="flex h-[52px] flex-[2] items-center justify-center rounded-[26px] border-2 border-blue-strong bg-card text-sm font-bold text-blue-strong transition-transform select-none active:scale-[0.97] disabled:opacity-45"
        >
          全部 <span className="tabular ml-1">（{bp}）</span>
        </button>
      </div>
      <p className="mt-1.5 text-center text-xs font-bold text-sub" aria-live="polite">
        {busy
          ? 'もぐもぐ… 食べ終わるまで待ってね'
          : bp <= 0
            ? 'タスクを完了すると ！（BP）がたまります'
            : bp < oneLv
              ? `1Lv分まであと ${oneLv - bp} BP。「全部」ならあげられる`
              : `次のLvまであと ${oneLv} BP`}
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
  return steady(persona(state.chara).deadline(near.name, daysBetween(today, near.due!)));
}

/** 進化した姿ごとの音（ver3）。ここにない段階は 'evolve' */
const EVOLVE_SOUND: Partial<Record<string, SoundName>> = { complete: 'evolve2', final: 'evolve3', ultimate: 'evolve4' };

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
  const low = tierOf(look.affection) === 'low'; // 好感度が低いと、反応がうすい

  switch (e.type) {
    case 'done':
      buzz(30);
      if (!look.hatched) {
        say(pick(SERIFS.egg));
        show(look, 'normal');
        await charaCtl.react('wobble', { sound: 'taskDone' });
        return 'normal';
      }
      say(doneLine(look));
      show(look, low ? 'normal' : 'surprised');
      await charaCtl.react(low ? P.motion.low : P.motion.done, { sound: 'taskDone' }); // ver4: 完了の音はチームが えらんだ音
      return low ? 'normal' : 'surprised';
    case 'failed':
      say(look.hatched ? pick(P.failed) : pick(SERIFS.egg));
      show(look, 'sad');
      await charaCtl.react(P.motion.failed, { sound: 'taskFail' }); // ver4: できなかった音
      return 'sad';
    case 'lateDone':
      say(look.hatched ? pick(P.lateDone) : SERIFS.lateEgg);
      show({ ...look, affection: e.affection }, look.hatched ? 'happy' : 'normal');
      if (look.hatched) charaCtl.mark('♥', 'heart');
      await charaCtl.react(look.hatched ? 'hop' : 'wobble');
      return 'normal';
    case 'allDone':
      // ver7: まず お祝い画面（ファンファーレ）。閉じたら キャラが喜ぶ（音は ファンファーレと重ならないように鳴らさない）
      await wait(250);
      await celebrate.flush();
      say(look.hatched ? pick(P.allDone) : pick(SERIFS.eggAllDone));
      show(look, 'surprised');
      await charaCtl.react(look.hatched ? P.motion.allDone : 'wobble', { sound: null });
      return 'surprised';
    case 'login': {
      // その日はじめて開いた → 「〇日連続！」
      // 3・7・10・30・100日など きりのいい数字の日は、いつもより大きく褒める（12/11 決定）
      const big = Rules.isStreakMilestone(e.streak);
      playSound('streak'); // ver6: いつも同じ音（チームが えらんだ音）
      stage.setBanner({ streak: e.streak });
      say(look.hatched ? pick(big ? P.milestone(e.streak) : P.streak(e.streak)) : SERIFS.eggStreak(e.streak));
      show(look, look.hatched ? 'surprised' : 'normal');
      if (big) {
        buzz([40, 60, 40, 60, 120]);
        charaCtl.mark('！', 'lv');
        charaCtl.confetti(22);
        if (look.hatched) void charaCtl.react(P.motion.allDone, { sound: undefined }); // 連続記録の音と重ならないように
      }
      await wait(big ? 3600 : 2600);
      stage.setBanner(null);
      await wait(250);
      return look.hatched ? 'surprised' : 'normal';
    }
    case 'fed':
      say(pick(P.fed));
      show(look, 'happy');
      // BPの量で玉の数が変わる（多くあげると たくさん飛んで、音も高くまで上がる）
      await fx.orbs(q.rect, Math.min(8, 4 + Math.floor(e.amount / 150)), playOrb);
      await charaCtl.react('munch');
      return 'happy';
    case 'levelUp': {
      const next = setLvKeepStage(look, e.lv);
      next.exp = Math.min(look.exp, Rules.expToNext(next.lv) - 1);
      buzz([30, 40, 30]);
      say(pick(P.levelUp(e.lv)));
      show(next, 'surprised');
      charaCtl.mark(`Lv.${e.lv}`, 'lv');
      await charaCtl.react('spin');
      return 'surprised';
    }
    case 'evolve':
      buzz([60, 80, 60, 80, 140]);
      say(pick(P.evolve(e.stage)));
      show({ ...look, lv: look.pendingLv ?? look.lv }, 'surprised');
      charaCtl.confetti(e.stage.id === 'ultimate' ? 36 : 18);
      // ver3: 完全体・最終形態・超最終形態は それぞれ別の音（上になるほど豪華）
      await charaCtl.react('evolve', { sound: EVOLVE_SOUND[e.stage.id] ?? 'evolve' });
      if (e.stage.id === 'ultimate') {
        charaCtl.mark('？？？', 'big');
        await wait(900);
      }
      return 'surprised';
    case 'cantFeedEgg':
      say(SERIFS.cantFeedEgg);
      show(look, 'normal');
      await charaCtl.react('wobble');
      return 'normal';
    case 'noBp':
      say(pick(P.noBp));
      show(look, 'sad');
      await charaCtl.react('shake');
      return 'sad';
    case 'eggCrack': {
      const cracked = Rules.eggCracks(look.kind, e.eggDays) > Rules.eggCracks(look.kind, look.eggDays);
      say(SERIFS.eggCrack(Rules.eggDaysOf(look.kind) - e.eggDays, cracked));
      if (cracked) playSmallCrack(); // ver3: ひびが入る「パキッ」
      show({ ...look, eggDays: e.eggDays }, 'normal');
      await charaCtl.react('wobble');
      return 'normal';
    }
    case 'hatch': {
      say(SERIFS.hatchBefore);
      show(look, 'normal');
      await charaCtl.react('wobble');
      await charaCtl.react('wobble', { sound: 'crack' }); // ver3: 殻が割れる「パキパキッ」
      buzz([60, 80, 140]);
      say(pick(P.hatch));
      show({ ...look, hatched: true, lv: 1, maxLv: 1, exp: 0, affection: CONFIG.AFFECTION_START }, 'surprised');
      charaCtl.mark('！');
      charaCtl.confetti(16);
      await charaCtl.react('hatch');
      // ver3: うまれたら 名前をつける
      await wait(500);
      playSound('evolve1'); // ver5: 続けて「幼体になった」音
      await wait(1500);
      const born = getState().chara;
      if (born.hatched && !born.name) stage.setNaming(true);
      return 'surprised';
    }
    case 'dayClear':
      say(pick(P.dayClear));
      show({ ...look, affection: e.affection }, 'happy');
      charaCtl.mark('♥', 'heart');
      await charaCtl.react('jump');
      return 'happy';
    case 'affectionDown': {
      say(pick(P.affectionDown(Math.round((e.unfinished / e.total) * 100), e.affection, e.zeroStreak)));
      show({ ...look, affection: e.affection }, 'sad');
      charaCtl.mark(`♥ −${e.drop}`, 'down');
      await charaCtl.react('droop');
      return 'sad';
    }
    case 'graduate': {
      // 完全体まで育った → なかまに入って、新しい卵がとどく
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
      say(`${eggLine(egg)} ${SERIFS.partyHint}`);
      await charaCtl.react('rollIn');
      return 'normal';
    }
    case 'newDay':
      // 音は このあとの「〇日連続！」で鳴らす（ver6）
      say(pick(SERIFS.newDay));
      await wait(1300);
      return 'normal';
    case 'starEgg': {
      // 12/12: とくべつな子の「夜空の卵」「太陽の卵」（すでに条件がそろっていたとき）。ふだんは 卒業などで 新しい卵がとどくときに 出る
      const egg = getState().chara;
      await roulette.play(egg.kind);
      show(egg, 'normal');
      say(look.hatched ? `${eggLine(egg)} ${SERIFS.partyHint}` : eggLine(egg));
      await charaCtl.react('rollIn');
      return 'normal';
    }
    case 'switch': {
      // モンスター変更
      // 「その他」から来るので、前の子は見せずに、新しい子が転がって入ってくる
      const now = getState().chara;
      show(now, now.hatched ? 'surprised' : 'normal');
      say(now.hatched ? pick(persona(now).hello) : pick(SERIFS.egg));
      await charaCtl.react('rollIn');
      return now.hatched ? 'surprised' : 'normal';
    }
    case 'eggBroken':
    case 'left': {
      say(e.type === 'left' ? pick(SERIFS.left(e.name, e.reason)) : SERIFS.eggBroken);
      show(look, 'sad');
      await wait(900);
      await charaCtl.react('vanish', { sound: 'runaway' }); // ver5: 逃げられた音（ver6: 卵が割れたときも）
      await wait(400);
      if (e.type === 'left') {
        // ver3: 家出しているだけ。また会えるかも…？
        say(pick(SERIFS.leftHint(e.name)));
        await wait(3200);
      }
      // 新しい卵をルーレットでえらぶ（何が生まれるかはランダム）
      const egg = getState().chara;
      await roulette.play(egg.kind);
      show({ ...egg, hatched: false, eggDays: 0, lv: 0, exp: 0 }, 'normal');
      say(eggLine(egg));
      await charaCtl.react('rollIn');
      return 'normal';
    }
    case 'talk':
      say(talkLine(look, getState().settings.userName));
      show(look, look.hatched && !low ? 'happy' : 'normal');
      // ver3: さわったときは「ぽよ」
      await charaCtl.react(look.hatched ? (low ? P.motion.low : P.motion.talk) : 'wobble', { sound: 'poyo' });
      return look.hatched && !low ? 'happy' : 'normal';
    case 'returned':
      // ver3: 家出していた子が 改心して帰ってきた（なかまに入る）
      buzz([40, 60, 40]);
      say(pick(SERIFS.returned(e.name)));
      show(look, look.hatched ? 'happy' : 'normal');
      charaCtl.mark('♥', 'heart');
      charaCtl.confetti(18);
      await charaCtl.react(look.hatched ? 'jump' : 'wobble', { sound: 'party' });
      await wait(1200);
      return look.hatched ? 'happy' : 'normal';
  }
  return 'normal';
}
