import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { LANGS, S, type Key, type Lang } from './i18n';
import { START, judge, newShot, step, type Config, type OrderKey, type Result, type Shot } from './sim';

export const CHAPTERS = ['beans', 'machine', 'grind', 'prep', 'extraction', 'channeling', 'drinks', 'origins'] as const;
/** Teaching order. Lesson numbers themselves stay fixed because saved progress uses them. */
export const LESSON_ORDER = [0, 7, 1, 2, 3, 4, 5, 6];
type Phase = 'setup' | 'run' | 'done';

export interface Game {
  lang: Lang; mode: 'learn' | 'play'; ch: number; cfg: Config; order: OrderKey;
  best: Partial<Record<OrderKey, number>>; tries: Partial<Record<OrderKey, number>>; lessons: number[]; sound: boolean;
  phase: Phase; result: Result | null; lastResult: Result | null; prev: Result | null; hud: { t: number; w: number; p: number }; speed: 1 | 3;
  explode: number; grind: number; prep: 0 | 1 | 2; demoBar: number; tunnel: boolean; /** selected coffee region, -1 for the whole map */ origin: number;
}

const old = <T,>(k: string): T | undefined => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') ?? undefined; } catch { return undefined; } };
const guess = LANGS.find(l => navigator.language?.startsWith(l)) ?? 'en';
const zero = { t: 0, w: 0, p: 0 };

export const useGame = create<Game>()(persist((): Game => ({
  // The two old keys come from the first mockup.
  lang: old<Lang>('crema-lang') ?? guess, mode: 'play', ch: 0, cfg: START, order: 'espresso',
  best: old<Game['best']>('crema-best') ?? {}, tries: {}, lessons: [], sound: true,
  phase: 'setup', result: null, lastResult: null, prev: null, hud: zero, speed: 1,
  explode: 0, grind: 3, prep: 0, demoBar: 9, tunnel: true, origin: -1,
}), { name: 'pull-a-shot', storage: createJSONStorage(() => localStorage), partialize: saved }));

export function saved(g: Game) {
  const { lang, mode, ch, cfg, order, best, tries, lessons, sound } = g;
  return { lang, mode, ch, cfg, order, best, tries, lessons, sound };
}

const set = useGame.setState, get = useGame.getState;

/** The running shot changes every frame, so it lives outside React state. */
export const live: { shot: Shot | null } = { shot: null };

export function reset() { live.shot = null; set({ phase: 'setup', result: null, hud: zero }); }
export function go(o: Partial<Pick<Game, 'mode' | 'ch'>>) {
  reset(); set(o); const g = get();
  history.replaceState(null, '', '#' + (g.mode === 'play' ? 'play' : CHAPTERS[g.ch]));
}
export function readHash() {
  const h = location.hash.slice(1), ch = (CHAPTERS as readonly string[]).indexOf(h);
  if (ch >= 0) { reset(); set({ mode: 'learn', ch }); } else if (h === 'play') { reset(); set({ mode: 'play' }); }
}
export function configure(o: Partial<Config>) { if (get().phase === 'done') reset(); set(g => ({ cfg: { ...g.cfg, ...o } })); }
export function setOrder(order: OrderKey) { reset(); set({ order, prev: null, lastResult: null }); }
export function pull(c: Config, order: OrderKey, demo = false) { live.shot = newShot(c, order, demo); set({ phase: 'run', result: null }); }
export function stop() { if (live.shot) live.shot.on = false; }

let since = 0;
export function advance(dt: number) {
  const s = live.shot; if (!s || s.done) return;
  for (let i = 0; i < get().speed; i++) step(s, dt);
  since += dt;
  const hud = { t: s.t, w: s.w, p: s.p };
  if (!s.done) { if (since > 0.08) { since = 0; set({ hud }); } return; }
  if (s.demo) { set({ hud, phase: 'done' }); return; }
  const r = judge(s);
  set(g => ({
    hud, phase: 'done', result: r, prev: g.lastResult?.order === r.order ? g.lastResult : null, lastResult: r,
    best: { ...g.best, [r.order]: Math.max(g.best[r.order] ?? 0, r.score) }, tries: { ...g.tries, [r.order]: (g.tries[r.order] ?? 0) + 1 },
  }));
}

export function useT() {
  const lang = useGame(g => g.lang), i = LANGS.indexOf(lang);
  return {
    t: (k: Key): string => S[k][i],
    n: (v: number, d = 0) => v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d }),
  };
}
