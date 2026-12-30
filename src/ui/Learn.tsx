import { useEffect, useRef, useState } from 'react';
import { QUIZ, type Key } from '../i18n';
import { IDEAL, ORDERS, ORDER_KEYS, puck } from '../sim';
import { wake } from '../sound';
import { CHAPTERS, LESSON_ORDER, go, pull, reset, useGame, useT } from '../store';
import { Range, Seg } from './controls';
import { OriginsLesson } from './OriginsLesson';

const set = useGame.setState;
const TRAITS: [Key, number, number][] = [['caffeine', 50, 92], ['sweet', 85, 40], ['acid', 80, 30], ['bitter', 40, 88], ['crema', 50, 90]];

function BeansLesson() {
  const { t } = useT();
  return <><div className="cmp"><div className="key"><span><i />{t('arabica')}</span><span className="r"><i />{t('robusta')}</span></div>
    {TRAITS.map(([k, a, r]) => <div className="row" key={k}><span>{t(k)}</span><div><div className="bar" style={{ width: `${a}%` }} /><div className="bar r" style={{ width: `${r}%` }} /></div></div>)}
    <p className="muted">{t('caffNote')}</p></div>
    <p className="note"><b>{t('arabica')}:</b> {t('shapeA')}<br /><b>{t('robusta')}:</b> {t('shapeR')}</p></>;
}
function MachineLesson() {
  const { t, n } = useT(), v = useGame(g => g.explode);
  return <Range id="explode" label={t('explode')} min={0} max={1} step={0.01} value={v} show={`${n(v * 100)} %`} onChange={explode => set({ explode })} />;
}
function GrindLesson() {
  const { t, n } = useT(), v = useGame(g => g.grind), p = puck({ ...IDEAL, grind: v }), secs = p.drip + 36 / p.flow;
  return <><Range id="lgrind" label={t('grind')} min={1} max={10} step={0.5} value={v} show={n(v, 1)} ends={[t('fine'), t('coarse')]} onChange={grind => set({ grind })} />
    <div className="note"><b>{t(v < 2 ? 'g1' : v <= 4 ? 'g2' : v <= 7 ? 'g3' : 'g4')}</b><br />{t('est')} {secs > 120 ? '> 120' : n(secs)} s</div></>;
}
function PrepLesson() {
  const { t } = useT(), v = useGame(g => g.prep);
  return <><Seg label={t('c4')} value={v} options={[[0, t('p1')], [1, t('p2')], [2, t('p3')]]} onChange={prep => set({ prep })} /><p className="note">{t((['p1b', 'p2b', 'p3b'] as const)[v])}</p></>;
}
function ExtractionLesson() {
  const { t } = useT(), v = useGame(g => g.demoBar), running = useGame(g => g.phase === 'run');
  return <><Range id="lbar" label={t('pressure')} min={3} max={12} value={v} show={`${v} bar`} disabled={running} onChange={demoBar => { reset(); set({ demoBar }); }} />
    <button className="go wide" disabled={running} onClick={() => { wake(); pull({ ...IDEAL, bar: v }, 'espresso', true); }}>{t('runDemo')}</button><p className="note">{t('c5n')}</p></>;
}
function TunnelLesson() {
  const { t } = useT(), v = useGame(g => g.tunnel);
  return <><Seg label={t('c6')} value={v} options={[[false, t('even')], [true, t('tunnel')]]} onChange={tunnel => set({ tunnel })} /><p className="note">{t('c6n')}</p></>;
}
function DrinksLesson() {
  const { t } = useT(), list = ORDER_KEYS.map(k => [k, ORDERS[k].target] as const).sort((a, b) => a[1] - b[1]);
  return <><div className="cmp">{list.map(([k, g]) => <div className="row" key={k}><span>{t(k === 'crema' ? 'cremaCup' : k)}</span><div><b>{g} g</b><div className="bar" style={{ width: `${g / 1.3}%` }} /></div></div>)}</div><p className="note">{t('c7n')}</p></>;
}
const LESSONS = [BeansLesson, MachineLesson, GrindLesson, PrepLesson, ExtractionLesson, TunnelLesson, DrinksLesson, OriginsLesson];

function Quiz({ ch }: { ch: number }) {
  const { t } = useT(), done = useGame(g => g.lessons.includes(ch)), [pick, setPick] = useState<number | null>(done ? QUIZ[ch] : null), q = `q${ch + 1}`;
  const choose = (i: number) => { setPick(i); if (i === QUIZ[ch]) set(g => ({ lessons: [...new Set([...g.lessons, ch])] })); };
  return <section className="quiz"><h3>{t('quiz')}</h3><p>{t(q as Key)}</p>
    {['a', 'b', 'c'].map((l, i) => <button key={l} aria-pressed={pick === i} data-ok={pick === i ? i === QUIZ[ch] : undefined} onClick={() => choose(i)}>{t((q + l) as Key)}</button>)}
    <p role="status" className="say">{pick !== null && t(pick === QUIZ[ch] ? 'right' : 'wrong')}</p></section>;
}

export function Learn() {
  const { t } = useT(), ch = useGame(g => g.ch), lessons = useGame(g => g.lessons), lang = useGame(g => g.lang), nav = useRef<HTMLElement>(null), Lesson = LESSONS[ch], at = LESSON_ORDER.indexOf(ch), next = LESSON_ORDER[at + 1], c = (s: string) => `c${ch + 1}${s}` as Key;
  useEffect(() => { nav.current?.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [ch, lang]);
  return <>
    <nav className="steps" aria-label={t('learn')} ref={nav}>{LESSON_ORDER.map(i => <button key={CHAPTERS[i]} aria-current={i === ch} onClick={() => go({ ch: i })}>{t(`c${i + 1}` as Key)}{lessons.includes(i) &&
      <svg viewBox="0 0 12 12" role="img" aria-label={t('done')}><path d="M2 6.5 5 9.5 10 3" /></svg>}</button>)}</nav>
    <div className="body" key={ch}><h2>{t(c('h'))}</h2><p>{t(c('b'))}</p><Lesson /><Quiz ch={ch} /></div>
    <div className="foot"><button className="alt" disabled={at === 0} onClick={() => go({ ch: LESSON_ORDER[at - 1] })}>{t('back')}</button>
      <button className="go" onClick={() => go(next === undefined ? { mode: 'play' } : { ch: next })}>{t(next === undefined ? 'toGame' : 'next')}</button></div>
  </>;
}
