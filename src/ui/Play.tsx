import type { Key } from '../i18n';
import { ORDERS, ORDER_KEYS, RECIPES, type Result } from '../sim';
import { wake } from '../sound';
import { configure, pull, reset, setOrder, stop, useGame, useT } from '../store';
import { Range, Seg, Tick } from './controls';

function Setup() {
  const { t, n } = useT(), c = useGame(g => g.cfg), off = useGame(g => g.phase === 'run'), hint = useGame(g => (g.tries[g.order] ?? 0) >= 2 && (g.best[g.order] ?? 0) < 90), order = useGame(g => g.order);
  return <>
    <Seg label={t('beans')} value={c.bean} disabled={off} options={[['arabica', t('arabica')], ['blend', t('blend')], ['robusta', t('robusta')]]} onChange={bean => configure({ bean })} />
    <Range id="grind" label={t('grind')} min={1} max={10} step={0.5} value={c.grind} show={n(c.grind, 1)} ends={[t('fine'), t('coarse')]} disabled={off} onChange={grind => configure({ grind })} />
    <div className="two">
      <Range id="dose" label={t('dose')} min={14} max={20} step={0.5} value={c.dose} show={`${n(c.dose, 1)} g`} disabled={off} onChange={dose => configure({ dose })} />
      <Range id="tamp" label={t('tamp')} min={0} max={25} value={c.tamp} show={`${c.tamp} kg`} disabled={off} onChange={tamp => configure({ tamp })} />
      <Tick id="wdt" label={t('wdt')} value={c.wdt} disabled={off} onChange={wdt => configure({ wdt })} />
      <Tick id="level" label={t('level')} value={c.level} disabled={off} onChange={level => configure({ level })} />
      <Range id="temp" label={t('temp')} min={86} max={98} value={c.temp} show={`${c.temp} °C`} disabled={off} onChange={temp => configure({ temp })} />
      <Range id="bar" label={t('pressure')} min={3} max={12} value={c.bar} show={`${c.bar} bar`} disabled={off} onChange={bar => configure({ bar })} />
    </div>
    {hint && !off && <button className="alt" onClick={() => configure(RECIPES[order])}>{t('recipe')}</button>}
  </>;
}

/** Weight over time, with the target window and the previous shot for comparison. */
function Curve({ r, prev }: { r: Result; prev: Result | null }) {
  const { t } = useT(), o = ORDERS[r.order], W = 340, H = 150, L = 30, B = 22;
  const tx = Math.max(40, r.t, prev?.t ?? 0) * 1.04, wy = Math.max(o.target * 1.3, r.w, prev?.w ?? 0) * 1.05;
  const x = (v: number) => L + v / tx * (W - L - 6), y = (v: number) => H - B - v / wy * (H - B - 8), line = (l: Result['log']) => l.map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`).join(' ');
  return <figure className="curve"><figcaption>{t('chart')}</figcaption>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${t('chart')}: ${r.w.toFixed(1)} g, ${r.t.toFixed(1)} s`}>
      <rect x={x(o.time[0])} width={x(o.time[1]) - x(o.time[0])} y={y(o.target * 1.1)} height={y(o.target * 0.9) - y(o.target * 1.1)} rx="4" className="goal" />
      <path d={`M${L} 4V${H - B}H${W - 4}`} className="axis" />
      <text x={L - 5} y={y(o.target) + 4} textAnchor="end">{o.target}</text><text x={L - 5} y={H - B + 2} textAnchor="end">0</text>
      {[10, 20, 30, 40, 50, 60, 70].filter(v => v < tx && (tx < 50 || v % 20 === 0)).map(v => <text key={v} x={x(v)} y={H - 5} textAnchor="middle">{v} s</text>)}
      {prev && <polyline points={line(prev.log)} className="old" />}<polyline points={line(r.log)} className="new" /><circle cx={x(r.t)} cy={y(r.w)} r="4.5" />
    </svg>
    <div className="key"><span className="n"><i />{t('thisShot')}</span>{prev && <span className="o"><i />{t('prevShot')}</span>}<span className="g"><i />{t('target')}</span></div></figure>;
}

function Outcome({ r }: { r: Result }) {
  const { t, n } = useT(), prev = useGame(g => g.prev), rank: Key = r.score >= 90 ? 'r90' : r.score >= 70 ? 'r70' : r.score >= 40 ? 'r40' : 'r0';
  const nums: [Key, string][] = [['time', `${n(r.t, 1)} s`], ['weight', `${n(r.w, 1)} g`], ['extraction', `${n(r.ey, 1)} %`], ['tds', `${n(r.tds, 1)} %`]];
  return <>
    <div className="score" role="status"><b>{r.score}</b><div><strong>{t(rank)}</strong><span className="muted">{t('points')}</span></div></div>
    <ul className="tips">{r.notes.map(k => <li key={k}>{t(k)}</li>)}</ul>
    <div className="taste"><div className="rail"><i style={{ left: `${Math.min(97, Math.max(3, (r.ey - 12) / 16 * 100))}%` }} /></div><div className="ends"><span>{t('sour')}</span><span>{t('balanced')}</span><span>{t('bitterEnd')}</span></div></div>
    <div className="nums">{nums.map(([k, v]) => <div key={k}><small>{t(k)}</small><b>{v}</b></div>)}</div>
    <Curve r={r} prev={prev} />
  </>;
}

export function Play() {
  const { t } = useT(), { order, phase, result, best, speed, cfg } = useGame(), o = ORDERS[order], run = phase === 'run';
  return <>
    <div className="body" key={phase === 'done' ? 'r' : 's'}>
      <div className="order"><q>{t(`o${order}`)}</q><div className="meta"><span><b>{t(order === 'crema' ? 'cremaCup' : order)}</b>, {o.target} g, {o.time[0]}–{o.time[1]} s</span>
        {best[order] !== undefined && <span>{t('best')} {best[order]}</span>}
        <button disabled={run} onClick={() => setOrder(ORDER_KEYS[(ORDER_KEYS.indexOf(order) + 1) % ORDER_KEYS.length])}>{t('otherOrder')}</button></div></div>
      {run && <p className="note">{t('stopTip')}</p>}{result ? <Outcome r={result} /> : <Setup />}
    </div>
    <div className="foot">
      {phase === 'done' ? <button className="go" onClick={reset}>{t('retry')}</button> : run ? <button className="go stop" onClick={stop}>{t('stop')}</button> : <button className="go" onClick={() => { wake(); pull(cfg, order); }}>{t('pull')}</button>}
      {phase !== 'done' && <button className="alt" aria-label={`${t('speed')} ${speed}×`} onClick={() => useGame.setState({ speed: speed === 1 ? 3 : 1 })}>{speed}×</button>}
    </div>
  </>;
}
