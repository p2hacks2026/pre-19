// =============================================================
// CharaArt.tsx  キャラの絵
//
// 絵は Figma「キャラデザまとめ v2（豪華な進化）」から書き出したもの（ver3 で差し替え。卵だけ前のまま）。
//   卵:     public/images/chara/<種類>/egg-<ひびの数 0〜2>.png
//   うまれたあと: public/images/chara/<種類>/<段階>-<表情>.png
//   種類: mochidora / cookie / mokumoku / mochikko / tsunokko（config.ts の CHARA_KINDS）
//   段階: baby（幼体）/ adult（成体）/ complete（完全体）/ final（最終形態）/ ultimate（超最終形態・Lv50・ひみつ）
//   表情: normal（ふつう）/ happy（うれしい）/ surprised（びっくり）/ sad（がっかり）
//         ultimate は normal と surprised だけ（ほかの表情は normal を出す）
// 絵が見つからないときは、下の SVG（仮の絵）を出す。
// =============================================================

import { useState } from 'react';
import { CONFIG, type StageId } from '../game/config';
import { kindOf, stageOf } from '../game/rules';
import type { Chara } from '../game/types';

export type Face = 'normal' | 'happy' | 'surprised' | 'sad';

const missing = new Set<string>(); // 見つからなかった絵（何度も読みに行かない）

export function charaSrc(kindId: string, stageId: StageId, face: Face, eggDays = 0) {
  const f = stageId === 'ultimate' && face !== 'surprised' ? 'normal' : face;
  const file = stageId === 'egg' ? `egg-${Math.min(Math.max(eggDays, 0), CONFIG.EGG_DAYS - 1)}` : `${stageId}-${f}`;
  return `${import.meta.env.BASE_URL}images/chara/${kindId}/${file}.png`;
}

export function CharaArt({ chara, face = 'normal', className = '' }: { chara: Chara; face?: Face; className?: string }) {
  const kind = kindOf(chara);
  const stage = stageOf(chara);
  const src = charaSrc(kind.id, stage.id, face, chara.eggDays);
  const [, rerender] = useState(0);

  return (
    <div className={`relative aspect-square ${className}`}>
      {missing.has(src) ? (
        <Placeholder kindId={kind.id} color={kind.color} stageId={stage.id} face={face} cracks={chara.eggDays} />
      ) : (
        <img
          src={src}
          alt={stage.id === 'egg' ? '不思議な卵' : `${kind.name}（${stage.name}）`}
          className="size-full object-contain"
          draggable={false}
          onError={() => {
            missing.add(src);
            rerender((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}

// ---------- 仮の絵 ----------

const INK = '#2F3441';

function Placeholder({
  kindId,
  color,
  stageId,
  face,
  cracks,
}: {
  kindId: string;
  color: string;
  stageId: StageId;
  face: Face;
  cracks: number;
}) {
  if (stageId === 'egg') return <Egg cracks={Math.min(cracks, CONFIG.EGG_DAYS - 1)} />;

  // 段階が進むほど大きくなる
  const scale = stageId === 'baby' ? 0.72 : stageId === 'adult' ? 0.88 : 1;
  const shade = `color-mix(in srgb, ${color} 75%, #2F3441)`;

  return (
    <svg viewBox="0 0 200 200" className="size-full overflow-visible" role="img" aria-label="キャラ">
      {(stageId === 'final' || stageId === 'complete' || stageId === 'ultimate') && <Aura color={color} />}
      <g transform={`translate(100 196) scale(${scale}) translate(-100 -196)`}>
        {/* 影 */}
        <ellipse cx="100" cy="190" rx="58" ry="8" fill="#2F3441" opacity="0.08" />
        {/* 種類ごとの頭の飾り（体の後ろ） */}
        {kindId === 'pomu' && (
          <>
            <circle cx="52" cy="70" r="22" fill={color} />
            <circle cx="148" cy="70" r="22" fill={color} />
            <circle cx="52" cy="70" r="11" fill="#fff" opacity="0.45" />
            <circle cx="148" cy="70" r="11" fill="#fff" opacity="0.45" />
          </>
        )}
        {kindId === 'tsunorin' && (
          <>
            <path d="M70 62 L60 22 L88 54 Z" fill={(stageId === 'final' || stageId === 'complete' || stageId === 'ultimate') ? '#FFD66E' : shade} strokeLinejoin="round" />
            <path d="M130 62 L140 22 L112 54 Z" fill={(stageId === 'final' || stageId === 'complete' || stageId === 'ultimate') ? '#FFD66E' : shade} strokeLinejoin="round" />
          </>
        )}
        {/* 体 */}
        <path
          d="M100 46 C150 46 176 92 176 136 C176 172 146 188 100 188 C54 188 24 172 24 136 C24 92 50 46 100 46 Z"
          fill={color}
        />
        {/* おなか */}
        <ellipse cx="100" cy="150" rx="46" ry="30" fill="#fff" opacity="0.35" />
        {/* つや */}
        <ellipse cx="66" cy="80" rx="14" ry="8" fill="#fff" opacity="0.55" transform="rotate(-30 66 80)" />
        {kindId === 'mochikko' && (
          <path d="M100 48 C96 30 112 20 124 24 C120 34 112 44 100 48 Z" fill="#5BBF95" stroke={shade} strokeWidth="2" />
        )}
        {/* 成体からは ほっぺ・手がつく */}
        {stageId !== 'baby' && (
          <>
            <ellipse cx="30" cy="140" rx="12" ry="9" fill={color} stroke={shade} strokeWidth="2" />
            <ellipse cx="170" cy="140" rx="12" ry="9" fill={color} stroke={shade} strokeWidth="2" />
          </>
        )}
        <FaceParts face={face} />
      </g>
    </svg>
  );
}

function FaceParts({ face }: { face: Face }) {
  const cheeks = (
    <>
      <ellipse cx="56" cy="128" rx="11" ry="7" fill="#FF8A7A" opacity="0.35" />
      <ellipse cx="144" cy="128" rx="11" ry="7" fill="#FF8A7A" opacity="0.35" />
    </>
  );

  if (face === 'surprised') {
    return (
      <g>
        {cheeks}
        <circle cx="74" cy="108" r="13" fill="#fff" stroke={INK} strokeWidth="4" />
        <circle cx="126" cy="108" r="13" fill="#fff" stroke={INK} strokeWidth="4" />
        <circle cx="74" cy="108" r="5" fill={INK} />
        <circle cx="126" cy="108" r="5" fill={INK} />
        <ellipse cx="100" cy="140" rx="10" ry="13" fill={INK} />
        <ellipse cx="100" cy="146" rx="6" ry="5" fill="#FF8A7A" />
      </g>
    );
  }
  if (face === 'sad') {
    return (
      <g fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round">
        {cheeks}
        <path d="M62 112 Q74 104 86 112" />
        <path d="M114 112 Q126 104 138 112" />
        <path d="M88 144 Q100 134 112 144" />
        <path d="M60 96 L82 102" strokeWidth="3.5" />
        <path d="M140 96 L118 102" strokeWidth="3.5" />
      </g>
    );
  }
  return (
    <g>
      {cheeks}
      {/* まばたき（目が上下につぶれるだけ。点滅ではない） */}
      <g className="origin-[100px_108px] animate-[blink_4.5s_ease-in-out_infinite]">
        <ellipse cx="74" cy="108" rx="7" ry="9" fill={INK} />
        <ellipse cx="126" cy="108" rx="7" ry="9" fill={INK} />
        <circle cx="76" cy="104" r="2.5" fill="#fff" />
        <circle cx="128" cy="104" r="2.5" fill="#fff" />
      </g>
      <path d="M90 134 Q100 144 110 134" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
    </g>
  );
}

/** 卵。ひびは全部終わらせた日の数だけ増える */
function Egg({ cracks }: { cracks: number }) {
  return (
    <svg viewBox="0 0 200 200" className="size-full" role="img" aria-label="不思議な卵">
      <ellipse cx="100" cy="188" rx="48" ry="7" fill="#2F3441" opacity="0.08" />
      <path d="M100 26 C140 26 160 96 160 128 C160 164 134 186 100 186 C66 186 40 164 40 128 C40 96 60 26 100 26 Z" fill="#FFF8E8" stroke="#E9DFC8" strokeWidth="3" />
      <circle cx="78" cy="96" r="10" fill="#FFD66E" opacity="0.7" />
      <circle cx="124" cy="140" r="14" fill="#FFD66E" opacity="0.7" />
      <circle cx="116" cy="70" r="6" fill="#FFD66E" opacity="0.7" />
      <circle cx="70" cy="150" r="7" fill="#FFD66E" opacity="0.7" />
      <ellipse cx="78" cy="64" rx="9" ry="14" fill="#fff" opacity="0.8" transform="rotate(25 78 64)" />
      <g fill="none" stroke="#8A7F6A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        {cracks >= 1 && <path d="M62 112 L76 104 L84 116 L96 106" />}
        {cracks >= 2 && <path d="M104 98 L116 110 L128 100 L140 112" />}
      </g>
    </svg>
  );
}

/** 最終形態のオーラ（ゆっくり回るだけ。点滅しない） */
function Aura({ color }: { color: string }) {
  return (
    <g>
      <circle cx="100" cy="120" r="92" fill={color} opacity="0.16" />
      <g className="origin-[100px_120px] animate-[spin_18s_linear_infinite]" fill="#FFD66E">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <path
            key={deg}
            transform={`rotate(${deg} 100 120) translate(100 22)`}
            d="M0 -8 L2.5 -2.5 L8 0 L2.5 2.5 L0 8 L-2.5 2.5 L-8 0 L-2.5 -2.5 Z"
          />
        ))}
      </g>
    </g>
  );
}
