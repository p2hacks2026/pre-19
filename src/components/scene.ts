// =============================================================
// scene.ts  ホームとカレンダーの背景（時間帯で 朝・昼・夜 が変わる。12/11 決定）
//   朝 5時〜11時 / 昼 11時〜17時 / 夜 17時〜5時
// 絵は public/images/ui/bg-<morning|day|night>.svg（空の色はここでぬる）
// =============================================================

import { useEffect, useState } from 'react';

export type SceneId = 'morning' | 'day' | 'night';

export interface Scene {
  id: SceneId;
  src: string;
  /** 空のグラデーション（上 → 地面のきわ） */
  sky: string;
  /** 地面の色（絵の下につづく部分） */
  ground: string;
  /** 空の上に置く文字の色（日付・時刻） */
  text: string;
}

const img = (name: string) => `${import.meta.env.BASE_URL}images/ui/${name}`;

export const SCENES: Record<SceneId, Scene> = {
  morning: { id: 'morning', src: img('bg-morning.svg'), sky: 'linear-gradient(to bottom, #bcdcff, #fff0db 42%, #cdebc2 42%)', ground: '#cdebc2', text: '#3a4aa8' },
  day: { id: 'day', src: img('bg-day.svg'), sky: 'linear-gradient(to bottom, #6fb6ff, #d6ecff 42%, #c4ebb5 42%)', ground: '#c4ebb5', text: '#26358f' },
  night: { id: 'night', src: img('bg-night.svg'), sky: 'linear-gradient(to bottom, #18224a, #3a4677 42%, #4a7a61 42%)', ground: '#4a7a61', text: '#f3f1ff' },
};

export function sceneAt(hour: number): SceneId {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  return 'night';
}

/** いまの時間帯の背景（1分ごとに見なおす） */
export function useScene(): Scene {
  const [id, setId] = useState<SceneId>(() => sceneAt(new Date().getHours()));
  useEffect(() => {
    const t = setInterval(() => setId(sceneAt(new Date().getHours())), 60_000);
    return () => clearInterval(t);
  }, []);
  return SCENES[id];
}
