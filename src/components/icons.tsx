// =============================================================
// icons.tsx  アイコン（Figma「画面案 v3実験」の線のアイコンを写したもの）
// 色は文字の色（currentColor）になる。<Icon name="clock" className="size-3 text-sub" />
// =============================================================

import type { ReactNode } from 'react';

const ICONS: Record<string, { box: number; body: ReactNode }> = {
  task: {
    box: 22,
    body: (
      <>
        <circle cx="11" cy="11" r="8.25" />
        <path d="M7.33 11l2.75 2.75 4.59-5.5" />
      </>
    ),
  },
  routine: {
    box: 22,
    body: (
      <path d="M15.58 1.83 19.25 5.5l-3.67 3.67M2.75 10.08V8.25A2.75 2.75 0 0 1 5.5 5.5h13.75M6.42 20.17 2.75 16.5l3.67-3.67M19.25 11.92v1.83a2.75 2.75 0 0 1-2.75 2.75H2.75" />
    ),
  },
  home: {
    box: 22,
    body: <path d="M2.75 9.63 11 2.75l8.25 6.88v8.7a.92.92 0 0 1-.92.92h-4.58v-5.5h-5.5v5.5H3.67a.92.92 0 0 1-.92-.92z" />,
  },
  calendar: {
    box: 22,
    body: (
      <>
        <rect x="2.75" y="4.58" width="16.5" height="14.67" rx="1.83" />
        <path d="M14.67 2.75v3.67M7.33 2.75v3.67M2.75 9.17h16.5" />
      </>
    ),
  },
  gear: {
    box: 22,
    body: (
      <>
        <path d="M8.64 3.99 8.36 1.15h5.28l-.28 2.84 1.34.6 1.19.86 2.32-1.66 2.64 4.57-2.6 1.18.15 1.46-.15 1.46 2.6 1.18-2.64 4.57-2.32-1.66-1.19.86-1.34.6.28 2.84H8.36l.28-2.84-1.34-.6-1.19-.86-2.32 1.66-2.64-4.57 2.6-1.18L3.6 11l.15-1.46-2.6-1.18 2.64-4.57 2.32 1.66 1.19-.86z" />
        <circle cx="11" cy="11" r="2.6" />
      </>
    ),
  },
  clock: {
    box: 12,
    body: (
      <>
        <circle cx="6" cy="6" r="4.5" />
        <path d="M6 3.5V6l1.5 1" />
      </>
    ),
  },
  sort: { box: 16, body: <path d="M4.67 2.67v10.66m2-2-2 2-2-2M9.33 4H14M9.33 8h3.34M9.33 12h2" /> },
  plus: { box: 26, body: <path d="M13 5.42v15.16M5.42 13h15.16" /> },
  back: { box: 22, body: <path d="M13.75 4.58 7.33 11l6.42 6.42" /> },
  next: { box: 22, body: <path d="M8.25 4.58 14.67 11l-6.42 6.42" /> },
  pencil: {
    box: 20,
    body: (
      <path d="m11.25 5.42 3.33 3.33M3.33 16.67h3.34l8.75-8.75a2.36 2.36 0 0 0-3.34-3.34l-8.75 8.75z" />
    ),
  },
  trash: {
    box: 20,
    body: (
      <path d="M3.33 5.83h13.34M8.33 9.17v5m3.34-5v5M5 5.83l.83 10a1.67 1.67 0 0 0 1.67 1.67h5a1.67 1.67 0 0 0 1.67-1.67l.83-10M7.5 5.83v-2.5h5v2.5" />
    ),
  },
  grow: {
    box: 30,
    body: (
      <path d="M15 26.25v-7.5m0 0v-2.5m0 2.5c0-3.75-2.5-6.25-7.5-6.25 0 3.75 2.5 6.25 7.5 6.25m0-2.5c0-5 3.75-7.5 8.75-7.5 0 5-3.75 7.5-8.75 7.5" />
    ),
  },
  list: {
    box: 30,
    body: (
      <>
        <path d="M11.25 7.5H25M11.25 15H25M11.25 22.5H25" />
        <circle cx="5.63" cy="7.5" r="1.25" fill="currentColor" />
        <circle cx="5.63" cy="15" r="1.25" fill="currentColor" />
        <circle cx="5.63" cy="22.5" r="1.25" fill="currentColor" />
      </>
    ),
  },
  note: { box: 16, body: <path d="M3.5 2.5h9v11h-9zM5.8 5.8h4.4M5.8 8h4.4M5.8 10.2h2.4" /> },
  check: { box: 16, body: <path d="M3.33 8.33 6.33 11.33 12.67 5" /> },
  x: { box: 18, body: <path d="m4.5 4.5 9 9m0-9-9 9" /> },
  more: {
    box: 20,
    body: (
      <>
        <circle cx="4.17" cy="10" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="10" cy="10" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="15.83" cy="10" r="1.4" fill="currentColor" stroke="none" />
      </>
    ),
  },
  lock: {
    box: 16,
    body: (
      <>
        <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="currentColor" stroke="none" />
        <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
      </>
    ),
  },
  copy: {
    box: 16,
    body: (
      <>
        <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
        <path d="M10.5 3.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1" />
      </>
    ),
  },
  star: {
    box: 16,
    body: (
      <path
        d="m8 1.5 1.9 4 4.35.5-3.22 2.98.87 4.3L8 11.1l-3.9 2.18.87-4.3L1.75 6l4.35-.5z"
        fill="currentColor"
        stroke="none"
      />
    ),
  },
  sound: {
    box: 20,
    body: <path d="M3.5 7.5h3l4-3.5v12l-4-3.5h-3zM13.5 7a4 4 0 0 1 0 6M15.5 5a7 7 0 0 1 0 10" />,
  },
  user: {
    box: 20,
    body: (
      <>
        <circle cx="10" cy="7" r="3.2" />
        <path d="M3.8 17c.7-3.2 3.2-5 6.2-5s5.5 1.8 6.2 5" />
      </>
    ),
  },
  share: { box: 20, body: <path d="M10 12.5v-10M6.5 5.5 10 2.5l3.5 3M6 8.5H4.5v8h11v-8H14" /> },
  play: { box: 20, body: <path d="M6 4.5v11l9-5.5z" /> },
  egg: { box: 20, body: <path d="M10 2.5c3 0 5.5 4.6 5.5 8.3A5.5 5.5 0 0 1 4.5 10.8C4.5 7.1 7 2.5 10 2.5z" /> },
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, className = 'size-5', strokeWidth }: { name: IconName; className?: string; strokeWidth?: number }) {
  const icon = ICONS[name];
  return (
    <svg
      viewBox={`0 0 ${icon.box} ${icon.box}`}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth ?? icon.box / 12}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icon.body}
    </svg>
  );
}

const ui = (file: string) => `${import.meta.env.BASE_URL}images/ui/${file}`;

/** 「！」のバッジ（BPのしるし） */
export function BangBadge({ size = 24 }: { size?: number }) {
  return (
    <span
      className="relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full border-[0.6px] border-[#ffc773]"
      style={{ width: size, height: size, background: 'linear-gradient(135deg, #fff6dc 14%, #ffcf73 86%)' }}
      aria-hidden="true"
    >
      <img src={ui('bang.svg')} alt="" className="rotate-[18deg]" style={{ height: size * 0.82 }} draggable={false} />
    </span>
  );
}

/** 「∞」（連続日数のしるし） */
export function InfinityMark({ className = 'w-[18px]' }: { className?: string }) {
  return <img src={ui('infinity.svg')} alt="" className={className} draggable={false} aria-hidden="true" />;
}

/** ホームなどの背景（朝の景色）。幅いっぱいに置く */
export const SCENE_SRC = ui('bg-morning.svg');
