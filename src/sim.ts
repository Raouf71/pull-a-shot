// Game model of an espresso shot: tuned to common recipes, not lab physics.
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export type Bean = 'arabica' | 'blend' | 'robusta';
export type OrderKey = 'espresso' | 'ristretto' | 'lungo' | 'crema';
export interface Config { bean: Bean; grind: number; dose: number; wdt: boolean; tamp: number; level: boolean; temp: number; bar: number }
export interface Order { target: number; time: [number, number]; beans: Bean[]; cap: number }
export type Note = 'nWdt' | 'nLevel' | 'nChan' | 'nFast' | 'nTamp' | 'nSlow' | 'nLate' | 'nEarly' | 'nHot' | 'nCold' | 'nBarHi' | 'nBarLo' | 'nBean' | 'nGood';
export interface Shot {
  c: Config; order: OrderKey; demo: boolean;
  /** relative flow, channel severity, seconds to first drop */
  k: number; sev: number; drip: number;
  t: number; w: number; flow: number; p: number; front: number; chan: number; on: boolean; done: boolean;
  log: [t: number, w: number][];
}
export interface Result { order: OrderKey; score: number; ey: number; tds: number; t: number; w: number; notes: Note[]; log: Shot['log'] }

export const ORDERS: Record<OrderKey, Order> = {
  espresso: { target: 36, time: [25, 30], beans: ['arabica', 'blend'], cap: 90 },
  ristretto: { target: 22, time: [22, 30], beans: ['blend', 'robusta'], cap: 90 },
  lungo: { target: 54, time: [25, 35], beans: ['arabica'], cap: 90 },
  crema: { target: 130, time: [25, 35], beans: ['arabica', 'blend'], cap: 200 },
};
export const ORDER_KEYS = Object.keys(ORDERS) as OrderKey[];
/** Deliberately flawed: the first shot should teach something. */
export const START: Config = { bean: 'arabica', grind: 5, dose: 18, wdt: false, tamp: 15, level: true, temp: 93, bar: 9 };
export const IDEAL: Config = { ...START, grind: 3, wdt: true };
export const RECIPES: Record<OrderKey, Config> = {
  espresso: IDEAL, ristretto: { ...IDEAL, grind: 2, bean: 'blend' }, lungo: { ...IDEAL, grind: 4 }, crema: { ...IDEAL, grind: 6 },
};
const BASE_FLOW = 1.64; // g/s for 18 g, grind 3, 15 kg, 9 bar

export function puck(c: Config) {
  const p = c.bar / 9;
  const k = Math.exp(0.42 * (c.grind - 3)) * Math.exp(-0.12 * (c.dose - 18))
    * (c.tamp < 15 ? 1 + (15 - c.tamp) / 15 * 0.8 : 1 - (c.tamp - 15) * 0.006)
    * p * Math.exp(0.6 * (1 - p)); // more pressure also compresses the puck
  const risk = 0.05 + (c.wdt ? 0 : 0.4) + (c.level ? 0 : 0.35) + (c.tamp < 8 ? 0.15 : 0)
    + (c.grind < 1.5 ? 0.2 : 0) + (c.bar > 10 ? 0.25 : 0);
  return { k, flow: BASE_FLOW * k, sev: clamp(risk - 0.15, 0, 1), drip: clamp(6 / Math.sqrt(k), 2, 14) };
}

export function newShot(c: Config, order: OrderKey, demo = false): Shot {
  const { k, sev, drip } = puck(c);
  return { c, order, demo, k, sev, drip, t: 0, w: 0, flow: 0, p: 0, front: 0, chan: 0, on: true, done: false, log: [[0, 0]] };
}

export function step(s: Shot, dt: number): Shot {
  if (s.done) return s;
  if (s.on) {
    s.t += dt;
    s.p += (s.c.bar - s.p) * (1 - Math.exp(-dt / 0.9));
    s.front = clamp(s.t / s.drip, 0, 1);
    const x = s.t - s.drip;
    if (x > 0) {
      s.chan = s.sev * clamp((x - 1) / 3, 0, 1);
      const erode = 0.8 + 0.4 * clamp(x / 22, 0, 1);
      s.flow = BASE_FLOW * s.k * erode * (1 + 1.2 * s.chan) * clamp(x / 1.5, 0, 1);
    }
    if (s.w >= ORDERS[s.order].cap * 0.95 || s.t >= 75) s.on = false;
    if (s.demo && s.w >= ORDERS[s.order].target - s.flow * 0.7) s.on = false;
  } else {
    s.p *= Math.exp(-dt / 0.3);
    s.flow *= Math.exp(-dt / 0.7);
    if (s.flow < 0.05) { s.flow = 0; s.done = true; }
  }
  s.w += s.flow * dt;
  if (s.t - s.log[s.log.length - 1][0] >= 0.5 || s.done) s.log.push([s.t, s.w]);
  return s;
}

export function judge(s: Shot): Result {
  const o = ORDERS[s.order], c = s.c, [lo, hi] = o.time;
  const ey = s.w < 1 ? 8 : clamp(19.5 + 3.5 * Math.log(s.w / c.dose / 2) + 5 * Math.log(s.t / 28)
    + 0.35 * (c.temp - 93) - 1.1 * (c.grind - 3) - 4 * s.sev, 8, 28);
  const dw = (s.w - o.target) / o.target, late = s.t > hi ? s.t - hi : s.t < lo ? s.t - lo : 0;
  const beanOk = o.beans.includes(c.bean), tasteOff = Math.max(0, Math.abs(ey - 20) - 1.5);
  const score = Math.round(25 * clamp(1 - Math.max(0, Math.abs(dw) - 0.06) * 2.5, 0, 1)
    + 20 * clamp(1 - Math.abs(late) / 12, 0, 1) + 30 * clamp(1 - tasteOff / 6, 0, 1)
    + 15 * (1 - clamp(s.sev * 1.6, 0, 1)) + (beanOk ? 10 : 0));
  // Speed at the target weight with channeling factored out, so neither is blamed on the grind.
  const full = s.drip + Math.max(0.5, s.t - s.drip) * (1 + s.sev) * o.target / Math.max(s.w, 1);
  const notes: Note[] = [];
  if (s.sev > 0) notes.push(!c.wdt ? 'nWdt' : !c.level ? 'nLevel' : 'nChan');
  if (full < lo - 1) notes.push(c.tamp < 10 ? 'nTamp' : 'nFast'); else if (full > hi + 1) notes.push('nSlow');
  if (dw > 0.1) notes.push('nLate'); else if (dw < -0.1) notes.push('nEarly');
  if (c.temp >= 96) notes.push('nHot'); else if (c.temp <= 89) notes.push('nCold');
  if (c.bar > 10) notes.push('nBarHi'); else if (c.bar < 7) notes.push('nBarLo');
  if (!beanOk) notes.push('nBean');
  if (!notes.length) notes.push('nGood');
  return { order: s.order, score, ey, tds: ey * c.dose / Math.max(s.w, 1), t: s.t, w: s.w, notes: notes.slice(0, 3), log: s.log };
}
