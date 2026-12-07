import { useCallback, useEffect, useRef } from 'react'
import { clamp, fromLog, toLog } from '../utils/math'

interface KnobProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (v: number) => void
  step?: number
  log?: boolean
  defaultValue?: number
  format?: (v: number) => string
  size?: number
  className?: string
}

const START = -135
const END = 135

function polar(cx: number, cy: number, r: number, deg: number) {
  const a = ((deg - 90) * Math.PI) / 180
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const [x0, y0] = polar(cx, cy, r, a0)
  const [x1, y1] = polar(cx, cy, r, a1)
  return `M ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`
}

/**
 * Rotary control. Drag vertically (Shift = fine), mouse wheel while focused,
 * arrow keys / PageUp / PageDown / Home / End, double-click to reset.
 */
export function Knob({ label, value, min, max, onChange, step, log = false, defaultValue, format, size = 64, className }: KnobProps) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y: number; x: number; n: number } | null>(null)
  const norm = log ? toLog(value, min, max) : (value - min) / (max - min)

  const fromNorm = useCallback(
    (n: number) => {
      let v = log ? fromLog(n, min, max) : min + clamp(n, 0, 1) * (max - min)
      if (step && !log) v = Math.round(v / step) * step
      return clamp(v, min, max)
    },
    [log, min, max, step],
  )

  const setNorm = useCallback((n: number) => onChange(fromNorm(clamp(n, 0, 1))), [onChange, fromNorm])

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y: e.clientY, x: e.clientX, n: norm }
    ref.current?.focus({ preventScroll: true })
    document.body.classList.add('is-dragging')
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const sens = e.shiftKey ? 0.0008 : 0.005
    setNorm(d.n + (d.y - e.clientY) * sens + (e.clientX - d.x) * sens * 0.4)
  }
  const end = () => {
    drag.current = null
    document.body.classList.remove('is-dragging')
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    const fine = e.shiftKey ? 0.2 : 1
    const inc = (step && !log ? step / (max - min) : 0.02) * fine
    let n = norm
    switch (e.key) {
      case 'ArrowUp': case 'ArrowRight': n += inc; break
      case 'ArrowDown': case 'ArrowLeft': n -= inc; break
      case 'PageUp': n += 0.1; break
      case 'PageDown': n -= 0.1; break
      case 'Home': n = 0; break
      case 'End': n = 1; break
      default: return
    }
    e.preventDefault()
    setNorm(n)
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (document.activeElement !== el) return
      e.preventDefault()
      setNorm(norm - Math.sign(e.deltaY) * (e.shiftKey ? 0.004 : 0.03))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [norm, setNorm])

  const c = size / 2
  const r = size / 2 - 7
  const angle = START + norm * (END - START)
  const [tx, ty] = polar(c, c, r - 8, angle)
  const [tx2, ty2] = polar(c, c, r - 18, angle)
  const shown = format ? format(value) : value.toFixed(2)

  return (
    <div className={`knob ${className ?? ''}`} style={{ width: size + 18 }}>
      <div
        ref={ref}
        className="knob-body"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={Number(value.toFixed(3))}
        aria-valuetext={shown}
        data-cursor="drag"
        style={{ width: size, height: size }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={onKeyDown}
        onDoubleClick={() => defaultValue !== undefined && onChange(defaultValue)}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
          <circle cx={c} cy={c} r={r - 4} className="knob-cap" />
          <path d={arc(c, c, r, START, END)} className="knob-track" />
          {norm > 0.002 && <path d={arc(c, c, r, START, angle)} className="knob-value" />}
          <line x1={tx2} y1={ty2} x2={tx} y2={ty} className="knob-needle" />
        </svg>
      </div>
      <span className="knob-label">{label}</span>
      <span className="knob-readout">{shown}</span>
    </div>
  )
}
