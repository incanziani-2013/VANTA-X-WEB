import { useMemo } from 'react'
import { CanvasView, INK, drawGrid } from '../CanvasView'
import { filterMagnitude, getSpectrum, lfoValue, renderCycle, type SynthParams } from '../../audio/synthModel'
import { useSynth } from '../../state/SynthContext'
import { toLog, fromLog } from '../../utils/math'

const F_MIN = 20
const F_MAX = 20000

/** Waveform of the current engine (computed from parameters) with live audio overlaid when sound is playing. */
export function Oscilloscope({ className }: { className?: string }) {
  const { resolved, getAnalyser } = useSynth()
  const cycle = useMemo(() => renderCycle(resolved, 320), [resolved])
  const buf = useMemo(() => new Float32Array(2048), [])
  return (
    <CanvasView
      className={className}
      label="Oscilloscope showing the waveform of the selected engine"
      draw={(ctx, w, h, t) => {
        drawGrid(ctx, w, h, 8, 4)
        const mid = h / 2
        ctx.strokeStyle = INK.faint
        ctx.beginPath()
        ctx.moveTo(0, mid)
        ctx.lineTo(w, mid)
        ctx.stroke()
        const cycles = 2
        const shift = Math.floor(((t * 0.35) % 1) * cycle.length)
        ctx.lineWidth = 1.8
        ctx.strokeStyle = INK.hi
        ctx.shadowColor = 'rgba(255,255,255,0.5)'
        ctx.shadowBlur = 8
        ctx.beginPath()
        const n = cycle.length * cycles
        for (let i = 0; i <= n; i++) {
          const v = cycle[(i + shift) % cycle.length]
          const x = (i / n) * w
          const y = mid - v * (h * 0.38)
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
        }
        ctx.stroke()
        ctx.shadowBlur = 0
        const an = getAnalyser()
        if (an) {
          an.getFloatTimeDomainData(buf)
          let peak = 0
          for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]))
          if (peak > 0.004) {
            ctx.strokeStyle = INK.mid
            ctx.lineWidth = 1
            ctx.beginPath()
            const g = 1 / Math.max(0.25, peak)
            for (let i = 0; i < 1024; i++) {
              const x = (i / 1023) * w
              const y = mid - buf[i] * g * h * 0.34
              i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
            }
            ctx.stroke()
          }
        }
      }}
    />
  )
}

/** Harmonic/partial spectrum shaped by the filter, with a live FFT overlay. */
export function SpectrumAnalyzer({ className, f0 = 110 }: { className?: string; f0?: number }) {
  const { resolved, getAnalyser } = useSynth()
  const partials = useMemo(() => getSpectrum(resolved), [resolved])
  const fft = useMemo(() => new Uint8Array(1024), [])
  return (
    <CanvasView
      className={className}
      label="Spectrum analyzer"
      draw={(ctx, w, h) => {
        drawGrid(ctx, w, h, 10, 4)
        const base = h - 14
        ctx.fillStyle = INK.fg
        for (const p of partials) {
          const f = f0 * p.ratio
          if (f < F_MIN || f > F_MAX) continue
          const mag = p.amp * filterMagnitude(resolved.filter, f)
          const db = 20 * Math.log10(Math.max(mag, 1e-4))
          const nh = Math.max(0, Math.min(1, (db + 60) / 66))
          const x = toLog(f, F_MIN, F_MAX) * w
          ctx.globalAlpha = 0.35 + nh * 0.65
          ctx.fillRect(x - 1, base - nh * (base - 6), 2.2, nh * (base - 6))
        }
        ctx.globalAlpha = 1
        const an = getAnalyser()
        if (an) {
          an.getByteFrequencyData(fft)
          const sr = an.context.sampleRate
          ctx.strokeStyle = INK.mid
          ctx.lineWidth = 1
          ctx.beginPath()
          let started = false
          for (let i = 2; i < fft.length; i++) {
            const f = (i * sr) / 2 / fft.length
            if (f < F_MIN || f > F_MAX) continue
            const x = toLog(f, F_MIN, F_MAX) * w
            const y = base - (fft[i] / 255) * (base - 6)
            started ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
            started = true
          }
          ctx.stroke()
        }
        ctx.fillStyle = INK.lo
        ctx.font = '10px "JetBrains Mono Variable", monospace'
        for (const f of [100, 1000, 10000]) {
          const x = toLog(f, F_MIN, F_MAX) * w
          ctx.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, x + 3, h - 3)
        }
      }}
    />
  )
}

export function FilterCurve({ className }: { className?: string }) {
  const { resolved } = useSynth()
  return (
    <CanvasView
      className={className}
      label="Filter frequency response curve"
      draw={(ctx, w, h) => {
        drawGrid(ctx, w, h, 10, 4)
        const f = resolved.filter
        const dbToY = (db: number) => h - ((Math.max(-36, Math.min(24, db)) + 36) / 60) * (h - 12) - 6
        ctx.beginPath()
        for (let i = 0; i <= 160; i++) {
          const hz = fromLog(i / 160, F_MIN, F_MAX)
          const db = 20 * Math.log10(Math.max(filterMagnitude(f, hz), 1e-4))
          const x = (i / 160) * w
          const y = dbToY(db)
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
        }
        ctx.strokeStyle = INK.hi
        ctx.lineWidth = 1.8
        ctx.stroke()
        ctx.lineTo(w, h)
        ctx.lineTo(0, h)
        ctx.closePath()
        ctx.fillStyle = 'rgba(255,255,255,0.07)'
        ctx.fill()
        const cx = toLog(f.cutoff, F_MIN, F_MAX) * w
        ctx.setLineDash([3, 4])
        ctx.strokeStyle = INK.lo
        ctx.beginPath()
        ctx.moveTo(cx, 0)
        ctx.lineTo(cx, h)
        ctx.stroke()
        ctx.setLineDash([])
      }}
    />
  )
}

export function EnvelopeGraph({ className }: { className?: string }) {
  const { resolved } = useSynth()
  return (
    <CanvasView
      className={className}
      label="ADSR envelope"
      draw={(ctx, w, h) => {
        drawGrid(ctx, w, h, 8, 4)
        const { a, d, s, r } = resolved.env
        const hold = 0.5
        const total = a + d + hold + r
        const X = (t: number) => (t / total) * (w - 8) + 4
        const Y = (v: number) => h - 6 - v * (h - 14)
        ctx.beginPath()
        ctx.moveTo(X(0), Y(0))
        ctx.lineTo(X(a), Y(1))
        for (let i = 1; i <= 20; i++) ctx.lineTo(X(a + (d * i) / 20), Y(s + (1 - s) * Math.exp((-3 * i) / 20)))
        ctx.lineTo(X(a + d + hold), Y(s))
        for (let i = 1; i <= 20; i++) ctx.lineTo(X(a + d + hold + (r * i) / 20), Y(s * Math.exp((-4 * i) / 20)))
        ctx.strokeStyle = INK.hi
        ctx.lineWidth = 1.8
        ctx.stroke()
        ctx.lineTo(X(total), Y(0))
        ctx.lineTo(X(0), Y(0))
        ctx.fillStyle = 'rgba(255,255,255,0.07)'
        ctx.fill()
        ctx.fillStyle = INK.mid
        ctx.font = '10px "JetBrains Mono Variable", monospace'
        ctx.fillText('A', X(a / 2) - 3, h - 8)
        ctx.fillText('D', X(a + d / 2) - 3, h - 8)
        ctx.fillText('S', X(a + d + hold / 2) - 3, Y(s) - 6)
        ctx.fillText('R', X(a + d + hold + r / 2) - 3, h - 8)
      }}
    />
  )
}

export function LfoGraph({ className }: { className?: string }) {
  const { resolved } = useSynth()
  return (
    <CanvasView
      className={className}
      label="LFO shape"
      draw={(ctx, w, h, t) => {
        drawGrid(ctx, w, h, 8, 4)
        const { shape, rate, depth } = resolved.lfo
        const mid = h / 2
        ctx.beginPath()
        const span = 2
        for (let i = 0; i <= 200; i++) {
          const ph = (i / 200) * span * Math.min(4, Math.max(1, rate / 3)) - t * 0.3
          const v = lfoValue(shape, ph)
          const x = (i / 200) * w
          const y = mid - v * depth * (h * 0.4) - (depth === 0 ? 0 : 0)
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
        }
        ctx.strokeStyle = INK.hi
        ctx.lineWidth = 1.6
        ctx.stroke()
        ctx.strokeStyle = INK.faint
        ctx.beginPath()
        ctx.moveTo(0, mid)
        ctx.lineTo(w, mid)
        ctx.stroke()
      }}
    />
  )
}

export function paramSummary(p: SynthParams) {
  return `${p.engine.toUpperCase()} · ${p.filter.type.toUpperCase()} ${Math.round(p.filter.cutoff)} Hz`
}
