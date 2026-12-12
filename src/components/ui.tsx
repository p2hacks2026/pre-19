// =============================================================
// ui.tsx  どのタブでも使う、小さな部品
// 見た目は Figma「UI」ページの「画面案 v3実験」に合わせている
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CONFIG, tagStyle } from '../game/config';
import { Icon, type IconName } from './icons';

/** 白いカード（角が大きく丸い・うすい線と影） */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[28px] border border-line bg-card p-4 shadow-[0_2px_8px_rgb(31_41_69/0.08)] ${className}`}>
      {children}
    </section>
  );
}

/** 画面の上の見出し。back があると「‹ もどる先」を出す */
export function PageTitle({
  children,
  right,
  back,
  sub,
}: {
  children: ReactNode;
  right?: ReactNode;
  back?: { label: string; onClick: () => void };
  sub?: ReactNode;
}) {
  return (
    <div className="mb-4">
      {back && <BackLink label={back.label} onClick={back.onClick} />}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[length:calc(26px*var(--fs))] font-black tracking-wide">
          {children}
          {sub && <span className="ml-2 text-base font-bold text-ink2">{sub}</span>}
        </h1>
        {right}
      </div>
    </div>
  );
}

export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-ml-1 mb-1 flex items-center gap-0.5 py-1 text-sm font-bold text-blue">
      <Icon name="back" className="size-5" />
      {label}
    </button>
  );
}

/** タグ（色つきの小さなラベル） */
export function TagChip({ tag, className = '' }: { tag: string; className?: string }) {
  const c = tagStyle(tag);
  return (
    <span
      className={`inline-block shrink-0 rounded-full px-2 py-[2px] text-[length:calc(11px*var(--fs))] leading-[1.4] font-bold whitespace-nowrap ${className}`}
      style={{ background: c.bg, color: c.fg }}
    >
      {tag}
    </span>
  );
}

/** 優先度の★（1〜3。付けていなければ何も出さない。ver6） */
export function Stars({ n = 0, className = '' }: { n?: number; className?: string }) {
  if (!n) return null;
  return (
    <span role="img" aria-label={`優先度 星${n}`} className={`shrink-0 text-[length:calc(11px*var(--fs))] leading-none tracking-tight text-[#e09600] ${className}`}>
      {'★'.repeat(n)}
    </span>
  );
}

/** タグの色の点 */
export function TagDot({ tag }: { tag: string }) {
  return <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: tagStyle(tag).fg }} />;
}

/** 横に並ぶ選択ボタン（期限・驚きレベルなど）。選んだものは黒 */
export function Choice<T extends string | number>({
  options,
  value,
  onChange,
  render,
  label,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  render?: (v: T) => ReactNode;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          aria-pressed={o === value}
          className={`rounded-full px-4 py-2 text-[length:calc(13px*var(--fs))] font-bold transition-colors ${
            o === value ? 'bg-ink text-white' : 'bg-bg text-ink2 hover:bg-line2'
          }`}
        >
          {render ? render(o) : o}
        </button>
      ))}
    </div>
  );
}

/** タグを選ぶ。選んだタグはその色で塗る */
export function TagPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="タグ">
      {CONFIG.TAGS.map((t) => {
        const c = tagStyle(t);
        const on = t === value;
        return (
          <button
            key={t}
            type="button"
            onClick={() => onChange(t)}
            aria-pressed={on}
            className="rounded-full px-4 py-2 text-[length:calc(13px*var(--fs))] font-bold transition-colors"
            style={on ? { background: c.fg, color: '#fff' } : { background: c.bg, color: c.fg }}
          >
            {t}
          </button>
        );
      })}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="text-[length:calc(13px*var(--fs))] font-bold text-ink2">{label}</div>
      {children}
    </div>
  );
}

export const inputClass =
  'w-full rounded-2xl border-2 border-transparent bg-bg px-4 py-3 text-base font-bold outline-none transition-colors placeholder:font-normal placeholder:text-mute focus:border-blue/40';

/**
 * 文字の入力。長いときは下にのびて、全文が見える（ver6）
 * singleLine: 改行を入れない（Enter で決定）。タスクやルーティンの名前に使う
 */
export function GrowInput({
  value,
  onChange,
  singleLine = false,
  rows = 1,
  ...rest
}: {
  value: string;
  onChange: (v: string) => void;
  singleLine?: boolean;
  rows?: number;
  placeholder?: string;
  maxLength?: number;
  autoFocus?: boolean;
  required?: boolean;
  'aria-label'?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`; // 枠線の分も足す
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={`${inputClass} block resize-none overflow-hidden ${singleLine ? '' : 'font-normal'}`}
      value={value}
      onChange={(e) => onChange(singleLine ? e.target.value.replace(/\n/g, ' ') : e.target.value)}
      onKeyDown={(e) => {
        // 日本語の変換を決める Enter では送らない
        if (!singleLine || e.key !== 'Enter' || e.nativeEvent.isComposing) return;
        e.preventDefault();
        e.currentTarget.form?.requestSubmit();
      }}
      {...rest}
    />
  );
}

/**
 * ボタン
 *   lime   … 追加する・保存する（黄緑）
 *   blue   … 大事な決定（青）
 *   white  … ホームの「成長」「タスク」（白・線つき）
 *   sub    … 目立たないもの
 *   danger … 削除（赤い文字）
 */
export function MainButton({
  children,
  onClick,
  disabled,
  type = 'button',
  className = '',
  tone = 'lime',
}: {
  children: ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  tone?: 'lime' | 'blue' | 'white' | 'sub' | 'danger';
}) {
  const tones = {
    lime: 'rounded-full bg-lime text-[#1f2430] shadow-[0_6px_16px_rgb(77_128_26/0.25)]',
    blue: 'rounded-full bg-blue-strong text-white shadow-[0_4px_10px_rgb(10_94_217/0.3)]',
    white: 'rounded-[20px] border border-line bg-card text-ink shadow-[var(--shadow-soft)]',
    sub: 'rounded-full bg-bg text-ink2',
    danger: 'rounded-full bg-transparent text-ng',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`px-5 py-3.5 font-black transition-[transform,opacity] active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 ${tones[tone]} ${className}`}
    >
      {children}
    </button>
  );
}

/** 右下の丸い「＋」 */
export function Fab({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="fixed right-[max(20px,calc(50%-195px))] bottom-[calc(env(safe-area-inset-bottom)+92px)] z-20 grid size-[60px] place-items-center rounded-full bg-lime text-[#1f2430] shadow-[0_6px_16px_rgb(77_128_26/0.25)] transition-transform active:scale-95"
    >
      <Icon name="plus" className="size-[26px]" strokeWidth={2.4} />
    </button>
  );
}

/** 2つ・3つの切り替え（グレーの下地に白いつまみ） */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  id,
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  id: string;
}) {
  return (
    <div className="flex rounded-[14px] bg-line2 p-1" role="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.value)}
            className={`relative h-[34px] flex-1 rounded-[10px] text-[length:calc(13px*var(--fs))] font-bold transition-colors ${on ? 'text-ink' : 'text-sub'}`}
          >
            {on && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-[10px] bg-card shadow-[0_1px_3px_rgb(31_41_69/0.12)]"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** オン・オフのスイッチ */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[26px] w-[44px] shrink-0 rounded-full transition-colors ${checked ? 'bg-blue-strong' : 'bg-[#d5d9e2]'}`}
    >
      <motion.span
        className="absolute top-[3px] left-[3px] size-5 rounded-full bg-white shadow"
        animate={{ x: checked ? 18 : 0 }}
        transition={{ type: 'spring', stiffness: 600, damping: 35 }}
      />
    </button>
  );
}

/** 下から出てくるシート（追加・編集の画面）。後ろは暗くなる */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // ver6: 画面のいちばん手前（body）に出す。ホームのシートの中から開くと、下のボタンがタブバーに隠れていたため
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center">
          <motion.div
            className="absolute inset-0 bg-[#3c4150]/45"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative max-h-[90dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[32px] bg-card px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+20px)]"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[length:calc(22px*var(--fs))] font-black">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="閉じる"
                className="grid size-9 place-items-center rounded-full text-ink2 hover:bg-bg"
              >
                <Icon name="x" className="size-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-[28px] border-2 border-dashed border-[#c9ceda] px-4 py-6 text-center text-sm text-sub">{children}</p>
  );
}

/** 設定などの1行（左に文字、右に › やスイッチ） */
export function ListRow({
  children,
  right,
  onClick,
  sub,
}: {
  children: ReactNode;
  right?: ReactNode;
  onClick?: () => void;
  sub?: ReactNode;
}) {
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{children}</span>
        {sub && <span className="block text-xs text-mute">{sub}</span>}
      </span>
      {right ?? (onClick && <Icon name="next" className="size-4 text-mute" />)}
    </>
  );
  const cls = 'flex w-full items-center gap-3 border-b border-line py-3.5 text-left text-[length:calc(15px*var(--fs))] last:border-b-0';
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} hover:bg-bg/60`}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** 時刻の入力（なくてもOK）。値は "18:00" か ''。 */
export function TimeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-bg px-4 py-3">
      <label htmlFor="time-input" className="text-[length:calc(15px*var(--fs))] text-ink2">
        時間（なくてもOK）
      </label>
      <span className="flex items-center gap-2">
        <input
          id="time-input"
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="bg-transparent text-right font-black text-blue outline-none"
        />
        {value && (
          <button type="button" onClick={() => onChange('')} className="text-xs font-bold text-mute" aria-label="時間を消す">
            なし
          </button>
        )}
      </span>
    </div>
  );
}

/** 小さいメニュー（「…」を押したときなど）。親に relative をつけて使う */
export function Menu({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -4, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.12 }}
      className={`absolute z-20 mt-1 flex min-w-[168px] flex-col gap-0.5 rounded-[20px] border-[0.5px] border-line bg-card p-1.5 shadow-[var(--shadow-lift)] ${className}`}
      role="menu"
    >
      {children}
    </motion.div>
  );
}

export function MenuItem({
  children,
  onClick,
  icon,
  danger,
  active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  icon?: IconName;
  danger?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex h-11 items-center gap-2.5 rounded-[14px] px-3.5 text-left text-[length:calc(15px*var(--fs))] font-bold whitespace-nowrap hover:bg-bg ${
        danger ? 'text-ng' : active ? 'bg-bg text-blue' : 'text-ink'
      }`}
    >
      {icon && <Icon name={icon} className="size-5" />}
      {children}
    </button>
  );
}
