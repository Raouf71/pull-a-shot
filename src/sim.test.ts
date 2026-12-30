import { describe, expect, it } from 'vitest';
import { QUIZ, S } from './i18n';
import { BELT, ORIGINS } from './origins';
import { IDEAL, ORDERS, ORDER_KEYS, RECIPES, START, judge, newShot, step, type Config, type OrderKey } from './sim';

/** Pulls a shot and stops slightly early, as the game advises. */
function shoot(c: Partial<Config>, order: OrderKey = 'espresso') {
  const s = newShot({ ...IDEAL, ...c }, order);
  while (!s.done) { step(s, 1 / 60); if (s.w >= ORDERS[order].target - s.flow * 0.7) s.on = false; }
  return judge(s);
}

describe('shots', () => {
  it.each(ORDER_KEYS)('the %s recipe scores at least 90', k => {
    const r = shoot(RECIPES[k], k);
    expect(r.score).toBeGreaterThanOrEqual(90); expect(r.notes).toEqual(['nGood']);
  });
  it('the opening setup is flawed and says why', () => {
    const r = shoot(START); expect(r.score).toBeLessThan(60); expect(r.notes).toEqual(['nWdt', 'nFast']);
  });
  it('finer is slower, coarser is faster', () => {
    expect(shoot({ grind: 2 }).t).toBeGreaterThan(shoot({}).t); expect(shoot({ grind: 4 }).t).toBeLessThan(shoot({}).t);
  });
  it('fast is sour, slow is bitter', () => { expect(shoot({ grind: 6 }).ey).toBeLessThan(18); expect(shoot({ grind: 1.5 }).ey).toBeGreaterThan(22); });
  it('blames prep, not the grind, for a tunnel', () => {
    expect(shoot({ wdt: false }).notes).toEqual(['nWdt']); expect(shoot({ level: false }).notes).toEqual(['nLevel']);
  });
  it('names a loose tamp, wrong water and wrong beans', () => {
    expect(shoot({ tamp: 3 }).notes).toContain('nTamp'); expect(shoot({ temp: 97 }).notes).toContain('nHot'); expect(shoot({ temp: 88 }).notes).toContain('nCold');
    expect(shoot({ bean: 'robusta' }).notes).toContain('nBean'); expect(shoot({ bar: 12 }).notes).toContain('nBarHi');
  });
  it('never overfills the cup', () => {
    const s = newShot({ ...IDEAL, grind: 10 }, 'espresso'); while (!s.done) step(s, 1 / 60); expect(s.w).toBeLessThan(ORDERS.espresso.cap * 1.35);
  });
});

it('every text exists in three languages', () => { for (const [k, r] of Object.entries(S)) expect(r.length === 3 && r.every(x => x.trim()), k).toBe(true); });
it('has one answer key per lesson', () => expect(QUIZ).toHaveLength(8));
it('every coffee region is inside the belt and fully translated', () => {
  for (const o of ORIGINS) {
    expect(o.lat > BELT[0] && o.lat < BELT[1], o.id).toBe(true); expect(o.alt[0]).toBeLessThan(o.alt[1]);
    for (const r of [o.country, o.taste, o.note]) expect(r.every(x => x.trim()), o.id).toBe(true);
  }
});
