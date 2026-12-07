import { useMemo, useRef } from 'react'
import { CanvasView, INK } from '../CanvasView'
import { useSynth } from '../../state/SynthContext'
import { lfoValue, renderCycle } from '../../audio/synthModel'
import { toLog } from '../../utils/math'

/**
 * The "morph orb": the engine's own waveform wrapped around a circle.
 * Cutoff brightens it, drive roughens it, LFO makes it breathe/rotate, reverb adds
 * outer halos, release length adds trailing ghosts, live audio level makes it pulse.
 */
export function Orb({ className }: { className?: string }) {
  const { resolved, getAnalyser, active } = useSynth()
  const cycle = useMemo(() => renderCycle(resolved, 256), [resolved])
  const buf = useMemo(() => new Float32Array(512), [])
  const level = useRef(0)

  return (
    <CanvasView
      className={className}
      label="Morph orb reacting to the synth parameters"
      draw={(ctx, w, h, t) => {
        const cx = w / 2
        const cy = h / 2
        const base = Math.min(w, h) * 0.26
        const an = getAnalyser()
        let rms = 0
        if (an) {
          an.getFloatTimeDomainData(buf)
          for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i]
          rms = Math.sqrt(rms / buf.length)
        }
        level.current += (Math.min(1, rms * 5) - level.current) * 0.2
        const lf = resolved.lfo
        const breathe = lfoValue(lf.shape, t * lf.rate * 0.25) * lf.depth
        const bright = toLog(resolved.filter.cutoff, 20, 20000)
        const rough = resolved.filter.drive + resolved.fx.drive
        const harmonics = 3 + Math.round(resolved.filter.res * 8)
        const ghosts = 1 + Math.round(Math.min(4, resolved.env.r * 2))
        const heldBoost = active.size > 0 ? 1.08 : 1

        // reverb halos
        const halos = Math.round(resolved.fx.reverb * 6)
        for (let i = 1; i <= halos; i++) {
          ctx.beginPath()
          ctx.arc(cx, cy, base * (1.45 + i * 0.2) * (1 + level.current * 0.1), 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(255,255,255,${0.06 * (1 - i / (halos + 1))})`
          ctx.stroke()
        }

        for (let g = ghosts; g >= 0; g--) {
          const N = 220
          ctx.beginPath()
          const rot = t * (0.15 + lf.rate * 0.02) - g * 0.18
          for (let i = 0; i <= N; i++) {
            const a = (i / N) * Math.PI * 2
            const v = cycle[Math.floor(((i / N) * harmonics) % 1 * (cycle.length - 1))]
            const jag = rough * 0.05 * Math.sin(a * 23 + t * 3)
            const r = (base * (1 + breathe * 0.2) * heldBoost + g * 5 * (1 + resolved.env.r * 0.3)) * (1 + v * 0.22 * (0.5 + bright * 0.7) + jag) * (1 + level.current * 0.18)
            const x = cx + Math.cos(a + rot) * r
            const y = cy + Math.sin(a + rot) * r
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
          }
          ctx.closePath()
          const alpha = g === 0 ? 0.95 : 0.4 / (g + 1)
          ctx.strokeStyle = `rgba(245,246,248,${alpha})`
          ctx.lineWidth = g === 0 ? 1.8 : 1
          if (g === 0) {
            ctx.shadowColor = `rgba(255,255,255,${0.25 + bright * 0.5})`
            ctx.shadowBlur = 10 + bright * 24
          }
          ctx.stroke()
          ctx.shadowBlur = 0
          if (g === 0) {
            ctx.fillStyle = `rgba(255,255,255,${0.03 + bright * 0.06})`
            ctx.fill()
          }
        }
        // core
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, base * 0.5)
        grad.addColorStop(0, `rgba(255,255,255,${0.18 + level.current * 0.4})`)
        grad.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(cx, cy, base * 0.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = INK.lo
        ctx.font = '10px "JetBrains Mono Variable", monospace'
        ctx.fillText(resolved.engine.toUpperCase() + ' · LIVE FROM PARAMETERS', 12, h - 10)
      }}
    />
  )
}
