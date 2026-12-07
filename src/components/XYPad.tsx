import { useRef } from 'react'
import { clamp, fromLog, toLog } from '../utils/math'
import { fmtHz } from '../utils/format'

interface Props {
  cutoff: number
  res: number
  onChange: (cutoff: number, res: number) => void
}

/** X = filter cutoff (log), Y = resonance. Pointer and arrow-key controllable. */
export function XYPad({ cutoff, res, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const nx = toLog(cutoff, 20, 20000)
  const set = (cx: number, cy: number) => {
    const r = ref.current!.getBoundingClientRect()
    const x = clamp((cx - r.left) / r.width, 0, 1)
    const y = clamp(1 - (cy - r.top) / r.height, 0, 1)
    onChange(fromLog(x, 20, 20000), y)
  }
  return (
    <div
      ref={ref}
      className="xy"
      role="group"
      tabIndex={0}
      aria-label={`XY pad: cutoff ${fmtHz(cutoff)}, resonance ${Math.round(res * 100)} percent. Arrow keys move.`}
      data-cursor="drag"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        set(e.clientX, e.clientY)
      }}
      onPointerMove={(e) => e.buttons === 1 && set(e.clientX, e.clientY)}
      onKeyDown={(e) => {
        const s = e.shiftKey ? 0.01 : 0.04
        if (e.key === 'ArrowLeft') onChange(fromLog(nx - s, 20, 20000), res)
        else if (e.key === 'ArrowRight') onChange(fromLog(nx + s, 20, 20000), res)
        else if (e.key === 'ArrowUp') onChange(cutoff, clamp(res + s, 0, 1))
        else if (e.key === 'ArrowDown') onChange(cutoff, clamp(res - s, 0, 1))
        else return
        e.preventDefault()
      }}
    >
      <span className="xy-label xy-x mono">CUTOFF {fmtHz(cutoff)}</span>
      <span className="xy-label xy-y mono">RES {Math.round(res * 100)}%</span>
      <div className="xy-h" style={{ top: `${(1 - res) * 100}%` }} />
      <div className="xy-v" style={{ left: `${nx * 100}%` }} />
      <div className="xy-dot" style={{ left: `${nx * 100}%`, top: `${(1 - res) * 100}%` }} />
    </div>
  )
}
