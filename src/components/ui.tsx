// =============================================================
// ui.tsx  どのタブでも使う、小さな部品
// =============================================================

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import { CONFIG, TAG_COLORS, type Size } from '../game/config';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-card p-4 shadow-[var(--shadow-soft)] ${className}`}>{children}</section>;
}

export function PageTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h1 className="text-2xl font-black tracking-wide">{children}</h1>
      {right}
    </div>
  );
}

export function TagDot({ tag }: { tag: string }) {
  return <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: TAG_COLORS[tag] ?? '#ccc' }} />;
}

export function TagLabel({ tag }: { tag: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <TagDot tag={tag} />
      {tag}
    </span>
  );
}

/** 横に並ぶ選択ボタン（タグ・驚きレベル・曜日など） */
export function Choice<T extends string | number>({
  options,
  value,
  onChange,
  render,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  render?: (v: T) => ReactNode;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          aria-pressed={o === value}
          className={`rounded-full px-3 py-1.5 text-sm font-bold transition-colors ${
            o === value ? 'bg-ink text-white' : 'bg-bg text-ink hover:bg-line'
          }`}
        >
          {render ? render(o) : o}
        </button>
      ))}
    </div>
  );
}

export function TagPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <Choice options={CONFIG.TAGS} value={value} onChange={onChange} render={(t) => <TagLabel tag={t} />} />;
}

export const SIZE_EMOJI: Record<Size, string> = { s: '？', m: '！', l: '！！' };

export function SizePicker({ value, onChange }: { value: Size; onChange: (v: Size) => void }) {
  return (
    <Choice
      options={['s', 'm', 'l'] as const}
      value={value}
      onChange={onChange}
      render={(s) => (
        <>
          {CONFIG.SIZE_LABEL[s]} <span className="opacity-70">+{CONFIG.BP_BY_SIZE[s]}BP</span>
        </>
      )}
    />
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="text-sm font-bold text-sub">{label}</div>
      {children}
    </div>
  );
}

export const inputClass =
  'w-full rounded-2xl border-2 border-line bg-bg px-4 py-2.5 text-base outline-none transition-colors focus:border-main';

export function MainButton({
  children,
  onClick,
  disabled,
  type = 'button',
  className = '',
  tone = 'main',
}: {
  children: ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  tone?: 'main' | 'sub' | 'danger';
}) {
  const tones = {
    main: 'bg-main text-white shadow-[0_4px_0_var(--color-main-dark)] active:shadow-none active:translate-y-1',
    sub: 'bg-bg text-ink',
    danger: 'bg-coral-light text-[#c4574a]',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-2xl px-5 py-3 font-black transition-all disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none ${tones[tone]} ${className}`}
    >
      {children}
    </button>
  );
}

/** 下から出てくるシート（追加・編集の画面） */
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

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center">
          <motion.div
            className="absolute inset-0 bg-ink/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative max-h-[88dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] bg-card px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+20px)]"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-black">{title}</h2>
              <button type="button" onClick={onClose} className="rounded-full px-3 py-1 text-sm font-bold text-sub hover:bg-bg">
                とじる
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border-2 border-dashed border-line px-4 py-6 text-center text-sm text-sub">{children}</p>;
}
