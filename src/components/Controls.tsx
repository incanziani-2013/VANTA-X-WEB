import { toLog, fromLog, clamp } from '../utils/math'

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  log?: boolean
  onChange: (v: number) => void
  format?: (v: number) => string
  className?: string
}

/** Horizontal slider based on a native range input (full keyboard + touch support). */
export function Slider({ label, value, min, max, step = 0.01, log = false, onChange, format, className }: SliderProps) {
  const n = log ? toLog(value, min, max) : (value - min) / (max - min)
  const shown = format ? format(value) : value.toFixed(2)
  return (
    <label className={`slider ${className ?? ''}`} data-cursor="drag">
      <span className="slider-head">
        <span>{label}</span>
        <output>{shown}</output>
      </span>
      <input
        type="range"
        min={log ? 0 : min}
        max={log ? 1000 : max}
        step={log ? 1 : step}
        value={log ? Math.round(n * 1000) : value}
        style={{ ['--p' as string]: `${clamp(n, 0, 1) * 100}%` }}
        onChange={(e) => {
          const raw = Number(e.target.value)
          onChange(log ? fromLog(raw / 1000, min, max) : raw)
        }}
        aria-valuetext={shown}
      />
    </label>
  )
}

interface SegProps<T extends string | number> {
  label?: string
  options: { value: T; label: string; hint?: string }[]
  value: T
  onChange: (v: T) => void
  className?: string
}

/** Radio-style segmented selector. */
export function Segmented<T extends string | number>({ label, options, value, onChange, className }: SegProps<T>) {
  return (
    <div className={`seg ${className ?? ''}`} role="radiogroup" aria-label={label}>
      {label && <span className="seg-label">{label}</span>}
      <div className="seg-row">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            title={o.hint}
            className={o.value === value ? 'on' : ''}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)}>
      <span className="toggle-led" />
      {label}
    </button>
  )
}

export function Badge({ children, tone = 'default' }: { children: React.ReactNode; tone?: 'default' | 'solid' }) {
  return <span className={`badge ${tone === 'solid' ? 'badge-solid' : ''}`}>{children}</span>
}
