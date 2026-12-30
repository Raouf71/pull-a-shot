import { Component, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/gabarito';
import './app.css';
import { LANGS, type Key } from './i18n';
import { Stage } from './scene/Stage';
import { wake } from './sound';
import { go, readHash, saved, useGame, useT, type Game } from './store';
import { Seg } from './ui/controls';
import { Learn } from './ui/Learn';
import { Play } from './ui/Play';

/** Hot-reload hooks that claude.ai offers to hosted pages; absent elsewhere. */
declare global { interface Window { claude?: { hot?: { data?: Partial<Game>; ready?: (f: (d: Partial<Game>) => void) => void; snapshot?: (f: () => unknown) => void } } } }

class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? this.props.fallback : this.props.children; }
}
const hasGl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();

function Hud() {
  const { t, n } = useT(), { t: time, w, p } = useGame(g => g.hud), rows: [Key, string][] = [['time', `${n(time, 1)} s`], ['weight', `${n(w, 1)} g`], ['pressure', `${n(p, 1)} bar`]];
  return <><div className="hud">{rows.map(([k, v]) => <div key={k}><small>{t(k)}</small><b>{v}</b></div>)}</div>
    {hasGl && <div className="inset"><div id="inset" /><p>{t('inside')}</p></div>}</>;
}

function App() {
  const { t } = useT(), lang = useGame(g => g.lang), mode = useGame(g => g.mode), sound = useGame(g => g.sound), bar = useGame(g => g.mode === 'play' || g.ch === 4);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { readHash(); addEventListener('hashchange', readHash); return () => removeEventListener('hashchange', readHash); }, []);
  const noGl = <p className="nogl">{t('noGl')}</p>;
  return <div className="app">
    <header><h1>Pull a Shot</h1><Seg label="Pull a Shot" value={mode} options={[['learn', t('learn')], ['play', t('play')]]} onChange={m => go({ mode: m })} />
      <button className="icon" aria-pressed={sound} aria-label={t('sound')} title={t('sound')} onClick={() => { useGame.setState({ sound: !sound }); wake(); }}>
        <svg viewBox="0 0 24 24"><path className="f" d="M4 9v6h4l5 4V5L8 9z" />{sound ? <path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" /> : <path d="m17 9 5 6m0-6-5 6" />}</svg></button>
      <Seg label={t('lang')} value={lang} options={LANGS.map(l => [l, l.toUpperCase()])} onChange={l => useGame.setState({ lang: l })} /></header>
    <main className="stage">{hasGl ? <Guard fallback={noGl}><Stage /></Guard> : noGl}{bar && <Hud />}</main>
    <section className="panel">{mode === 'learn' ? <Learn /> : <Play />}</section>
  </div>;
}

function boot(data?: Partial<Game>) { if (data) useGame.setState(data); createRoot(document.getElementById('root')!).render(<App />); }
const hot = window.claude?.hot;
hot?.snapshot?.(() => saved(useGame.getState()));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
