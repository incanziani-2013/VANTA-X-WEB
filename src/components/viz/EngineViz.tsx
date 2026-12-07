import { useMemo, useRef } from 'react'
import { CanvasView, INK, drawGrid } from '../CanvasView'
import { useSynth } from '../../state/SynthContext'
import { grainCloud, harmonicAmps, renderCycle, wavetableFrame, getSpectrum, MAX_HARMONICS } from '../../audio/synthModel'
import { mulberry32 } from '../../utils/math'

function cycleFromAmps(amps: Float32Array, n: number) {
  const out = new Float32Array(n)
  let peak = 0
  for (let k = 1; k <= MAX_HARMONICS; k++) {
    if (!amps[k]) continue
    for (let i = 0; i < n; i++) out[i] += amps[k] * Math.sin((2 * Math.PI * k * i) / n)
  }
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]))
  if (peak > 0) for (let i = 0; i < n; i++) out[i] /= peak
  return out
}

interface Grain { x: number; y: number; born: number; life: number; r: number }

/** A different animated visualisation for each synthesis engine, driven by the shared demo state. */
export function EngineViz({ className }: { className?: string }) {
  const { resolved } = useSynth()
  const grains = useRef<Grain[]>([])
  const lastSpawn = useRef(0)
  const rnd = useRef(mulberry32(42))

  const warpFrames = useMemo(
    () => Array.from({ length: 16 }, (_, i) => cycleFromAmps(wavetableFrame(i / 15, resolved.wavetable.warp), 96)),
    [resolved.wavetable.warp],
  )
  const wtCurrent = useMemo(
    () => cycleFromAmps(wavetableFrame(resolved.wavetable.position, resolved.wavetable.warp), 96),
    [resolved.wavetable.position, resolved.wavetable.warp],
  )
  const vaCycles = useMemo(() => renderCycle(resolved, 200), [resolved])
  const fmCycle = useMemo(() => renderCycle(resolved, 240), [resolved])
  const fmPartials = useMemo(() => getSpectrum(resolved), [resolved])
  const addAmps = useMemo(() => harmonicAmps(resolved), [resolved])
  const cloud = useMemo(() => grainCloud(resolved), [resolved])

  return (
    <CanvasView
      className={className}
      label={`Animated visualisation of the ${resolved.engine} engine`}
      draw={(ctx, w, h, t) => {
        drawGrid(ctx, w, h, 10, 6)
        const mid = h / 2
        switch (resolved.engine) {
          case 'va': {
            const n = Math.round(resolved.va.unison)
            for (let u = n - 1; u >= 0; u--) {
              const spread = n === 1 ? 0 : (u / (n - 1)) * 2 - 1
              const main = u === Math.floor((n - 1) / 2)
              ctx.beginPath()
              const steps = 300
              for (let i = 0; i <= steps; i++) {
                const ph = (i / steps) * 3 + spread * (resolved.osc.detune / 50) * 0.35 * Math.sin(t * 0.8 + u) + t * 0.12 * (1 + spread * 0.04)
                const f = ((ph % 1) + 1) % 1
                const v = vaCycles[Math.floor(f * (vaCycles.length - 1))]
                const x = (i / steps) * w
                const y = mid - v * h * 0.3 - spread * 6
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
              }
              ctx.strokeStyle = main ? INK.hi : `rgba(200,203,210,${0.25 + 0.1 * (1 - Math.abs(spread))})`
              ctx.lineWidth = main ? 2 : 1
              ctx.stroke()
            }
            if (resolved.va.sub > 0.02) {
              ctx.beginPath()
              for (let i = 0; i <= 200; i++) {
                const x = (i / 200) * w
                const y = h - 26 - Math.sin((i / 200) * Math.PI * 3 - t) * resolved.va.sub * 14
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
              }
              ctx.strokeStyle = INK.lo
              ctx.lineWidth = 1
              ctx.stroke()
            }
            break
          }
          case 'wavetable': {
            const rows = warpFrames.length
            const cur = resolved.wavetable.position * (rows - 1)
            const fw = w * 0.62
            const fh = h * 0.07
            for (let r = rows - 1; r >= 0; r--) {
              const fr = warpFrames[r]
              const ox = w * 0.1 + r * (w * 0.02)
              const oy = h * 0.78 - r * (h * 0.045)
              const active = Math.abs(r - cur) < 0.55
              ctx.beginPath()
              for (let i = 0; i < fr.length; i++) {
                const x = ox + (i / (fr.length - 1)) * fw
                const y = oy - fr[i] * fh * 1.6
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
              }
              ctx.strokeStyle = active ? INK.hi : 'rgba(190,193,200,0.22)'
              ctx.lineWidth = active ? 1.6 : 1
              ctx.stroke()
            }
            ctx.beginPath()
            for (let i = 0; i < wtCurrent.length; i++) {
              const x = w * 0.8 + (i / (wtCurrent.length - 1)) * (w * 0.17)
              const y = mid - wtCurrent[i] * h * 0.18
              i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
            }
            ctx.strokeStyle = INK.hi
            ctx.lineWidth = 2
            ctx.stroke()
            ctx.fillStyle = INK.lo
            ctx.font = '10px "JetBrains Mono Variable", monospace'
            ctx.fillText('FRAME ' + (Math.round(cur) + 1).toString().padStart(2, '0') + '/16', w * 0.8, mid + h * 0.3)
            break
          }
          case 'fm': {
            const cx = w * 0.17
            const R = Math.min(w * 0.13, h * 0.2)
            const ratio = resolved.fm.ratio
            const idx = resolved.fm.index
            ctx.strokeStyle = INK.faint
            ctx.beginPath()
            ctx.arc(cx, mid * 0.82, R, 0, Math.PI * 2)
            ctx.stroke()
            const ca = t * 1.2
            const cxp = cx + Math.cos(ca) * R
            const cyp = mid * 0.82 + Math.sin(ca) * R
            const r2 = R * 0.34 * Math.min(1, 0.3 + idx / 8)
            ctx.beginPath()
            ctx.arc(cxp, cyp, r2, 0, Math.PI * 2)
            ctx.stroke()
            const ma = t * 1.2 * ratio
            const mx = cxp + Math.cos(ma) * r2
            const my = cyp + Math.sin(ma) * r2
            ctx.beginPath()
            ctx.moveTo(cx, mid * 0.82)
            ctx.lineTo(cxp, cyp)
            ctx.lineTo(mx, my)
            ctx.strokeStyle = INK.mid
            ctx.stroke()
            ctx.fillStyle = INK.hi
            ctx.beginPath()
            ctx.arc(mx, my, 3.2, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = INK.lo
            ctx.font = '10px "JetBrains Mono Variable", monospace'
            ctx.fillText('CARRIER + MODULATOR', cx - R, mid * 0.82 + R + 18)

            const x0 = w * 0.36
            ctx.beginPath()
            for (let i = 0; i <= 260; i++) {
              const f = ((i / 260) * 2 + t * 0.1) % 1
              const v = fmCycle[Math.floor(f * (fmCycle.length - 1))]
              const x = x0 + (i / 260) * (w - x0 - 16)
              const y = mid * 0.72 - v * h * 0.22
              i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
            }
            ctx.strokeStyle = INK.hi
            ctx.lineWidth = 1.8
            ctx.stroke()
            // sideband bars
            const base = h - 20
            const maxR = 14
            for (const p of fmPartials) {
              if (p.ratio > maxR) continue
              const x = x0 + (p.ratio / maxR) * (w - x0 - 16)
              const bh = Math.min(1, p.amp) * h * 0.26
              ctx.fillStyle = p.ratio === 1 ? INK.hi : INK.mid
              ctx.fillRect(x - 1, base - bh, 2.4, bh)
            }
            ctx.fillStyle = INK.lo
            ctx.fillText('SIDEBANDS  (x carrier freq)', x0, h - 5)
            break
          }
          case 'granular': {
            const g = resolved.granular
            const now = t
            const rate = g.density
            const dt = 1 / rate
            if (now < lastSpawn.current - 1) lastSpawn.current = now
            let guard = 0
            while (now - lastSpawn.current > dt && guard++ < 6) {
              lastSpawn.current += dt * (1 + (rnd.current() - 0.5) * g.jitter)
              grains.current.push({
                x: rnd.current(),
                y: 0.5 + (rnd.current() * 2 - 1) * g.spread * 0.45,
                born: lastSpawn.current,
                life: 0.25 + g.size / 300,
                r: 4 + (g.size / 300) * 26 * (0.6 + rnd.current() * 0.8),
              })
            }
            grains.current = grains.current.filter((gr) => now - gr.born < gr.life).slice(-160)
            for (const gr of grains.current) {
              const k = (now - gr.born) / gr.life
              const a = Math.sin(k * Math.PI)
              ctx.beginPath()
              ctx.arc(gr.x * w, gr.y * h, gr.r * (0.5 + a * 0.5), 0, Math.PI * 2)
              ctx.fillStyle = `rgba(235,236,240,${a * 0.22})`
              ctx.fill()
              ctx.strokeStyle = `rgba(255,255,255,${a * 0.6})`
              ctx.lineWidth = 1
              ctx.stroke()
            }
            // static cloud preview of grain pitch/time layout
            for (const c of cloud) {
              ctx.fillStyle = INK.lo
              ctx.fillRect(c.centre * w - 1, h - 14 - Math.log2(c.mult) * 14 - 6, 2, 2)
            }
            ctx.fillStyle = INK.lo
            ctx.font = '10px "JetBrains Mono Variable", monospace'
            ctx.fillText(`TIME →   PITCH ↑   ${Math.round(g.density)} grains/s`, 12, 16)
            break
          }
          case 'additive': {
            const n = Math.round(resolved.additive.harmonics)
            const bw = (w - 24) / 48
            for (let k = 1; k <= Math.min(48, MAX_HARMONICS); k++) {
              const a = addAmps[k]
              const shimmer = 1 + 0.06 * Math.sin(t * 2 + k * 0.7)
              const bh = Math.min(1, a * 1.6 * shimmer) * (h - 40)
              const x = 12 + (k - 1) * bw
              ctx.fillStyle = k <= n ? `rgba(240,241,244,${0.35 + Math.min(0.6, a * 2)})` : INK.faint
              ctx.fillRect(x + 1, h - 22 - bh, Math.max(1.5, bw - 2.5), Math.max(1, bh))
            }
            ctx.fillStyle = INK.lo
            ctx.font = '10px "JetBrains Mono Variable", monospace'
            ctx.fillText('HARMONIC NUMBER →', 12, h - 6)
            break
          }
        }
      }}
    />
  )
}
