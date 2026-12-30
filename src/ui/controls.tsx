import type { CSSProperties } from 'react';

interface SegProps<T> { label: string; value: T; options: [T, string][]; onChange: (v: T) => void; disabled?: boolean }
export function Seg<T extends string | number | boolean>({ label, value, options, onChange, disabled }: SegProps<T>) {
  return <div className="seg" role="group" aria-label={label}>{options.map(([v, text]) =>
    <button key={String(v)} disabled={disabled} aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}</div>;
}

interface RangeProps { id: string; label: string; value: number; min: number; max: number; step?: number; show: string; ends?: [string, string]; onChange: (v: number) => void; disabled?: boolean }
export function Range({ id, label, value, min, max, step = 1, show, ends, onChange, disabled }: RangeProps) {
  return <div className="ctl">
    <div className="top"><label htmlFor={id}>{label}</label><output htmlFor={id}>{show}</output></div>
    <input id={id} type="range" {...{ min, max, step, value, disabled }} aria-valuetext={show}
      style={{ '--f': `${(value - min) / (max - min) * 100}%` } as CSSProperties} onChange={e => onChange(+e.target.value)} />
    {ends && <div className="ends"><span>{ends[0]}</span><span>{ends[1]}</span></div>}
  </div>;
}

export function Tick({ id, label, value, onChange, disabled }: { id: string; label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return <label className="tick" htmlFor={id}><input id={id} type="checkbox" checked={value} disabled={disabled} onChange={e => onChange(e.target.checked)} />{label}</label>;
}
