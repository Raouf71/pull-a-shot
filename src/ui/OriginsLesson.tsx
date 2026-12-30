import { LANGS } from '../i18n';
import { ORIGINS } from '../origins';
import { useGame, useT } from '../store';

const pick = (origin: number) => useGame.setState({ origin });

export function OriginsLesson() {
  const { t, n } = useT(), i = useGame(g => g.origin), l = useGame(g => LANGS.indexOf(g.lang)), o = ORIGINS[i];
  return <>
    <div className="chips" role="group" aria-label={t('c8')}>{ORIGINS.map((x, k) => <button key={x.id} className={x.kind} aria-pressed={k === i} onClick={() => pick(k === i ? -1 : k)}><i />{x.country[l]}</button>)}</div>
    <div className="key pins"><span className="arabica"><i />{t('arabica')}</span><span className="robusta"><i />{t('robusta')}</span><span className="both"><i />{t('both')}</span></div>
    {o ? <div className="note origin" role="status">
      <h3>{o.region}, {o.country[l]}</h3><p>{o.note[l]}</p>
      <dl><dt>{t('taste')}</dt><dd>{o.taste[l]}</dd><dt>{t('altitude')}</dt><dd>{n(o.alt[0])}–{n(o.alt[1])} m</dd></dl>
      <button className="link" onClick={() => pick(-1)}>{t('wholeMap')}</button>
    </div> : <p className="note">{t('c8n')}</p>}
  </>;
}
