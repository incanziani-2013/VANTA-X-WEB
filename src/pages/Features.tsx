import { useState } from 'react'
import { CanvasView, INK, drawGrid, type DrawFn } from '../components/CanvasView'
import { mulberry32 } from '../utils/math'

const rnd = mulberry32(5)
const BARS = Array.from({ length: 28 }, () => rnd())

type Demo = (hover: boolean) => DrawFn

const engines: Demo = (hv) => (ctx, w, h, t) => {
  const rows = 5
  for (let r = 0; r < rows; r++) {
    ctx.beginPath()
    const y0 = ((r + 0.5) / rows) * h
    for (let x = 0; x <= w; x += 2) {
      const p = x / w
      let v = 0
      if (r === 0) v = ((p * 4 + t * 0.3) % 1) * 2 - 1
      else if (r === 1) v = Math.sin(p * 18 + t) * (0.5 + 0.5 * Math.sin(p * 4 + t * 0.5))
      else if (r === 2) v = Math.sin(p * 14 + 2.5 * Math.sin(p * 28 + t * 2))
      else if (r === 3) v = Math.sin(p * 40 + t * 3) * Math.exp(-Math.pow(((p * 3 + t * 0.2) % 1) - 0.5, 2) * 40)
      else v = [1, 2, 3, 5].reduce((s, k) => s + Math.sin(p * 7 * k + t) / k, 0) * 0.5
      const y = y0 + v * (h / rows) * (hv ? 0.5 : 0.38)
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.strokeStyle = r === Math.floor(t * 0.8) % rows ? INK.hi : INK.lo
    ctx.stroke()
  }
}

const matrix: Demo = (hv) => (ctx, w, h, t) => {
  const n = 4
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = w * 0.2 + (j * w * 0.6) / (n - 1)
      const y = h * 0.2 + (i * h * 0.6) / (n - 1)
      const on = Math.sin(t * (hv ? 2 : 1) + i * 1.7 + j * 2.3) > 0.3
      ctx.beginPath()
      ctx.arc(x, y, on ? 5 : 3, 0, Math.PI * 2)
      ctx.fillStyle = on ? INK.hi : INK.lo
      ctx.fill()
      if (on) {
        ctx.beginPath()
        ctx.moveTo(w * 0.06, y)
        ctx.lineTo(x, y)
        ctx.lineTo(x, h * 0.94)
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'
        ctx.stroke()
      }
    }
  }
}

const filters: Demo = (hv) => (ctx, w, h, t) => {
  drawGrid(ctx, w, h, 6, 3)
  const fc = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(t * (hv ? 2.4 : 1.2)))
  const q = 3 + Math.sin(t * 0.7) * 2
  ctx.beginPath()
  for (let x = 0; x <= w; x += 2) {
    const r = x / w / fc
    const m = 1 / Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(r / q, 2))
    const y = h - Math.min(1.9, m) * h * 0.42 - 8
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  }
  ctx.strokeStyle = INK.hi
  ctx.lineWidth = 1.8
  ctx.stroke()
}

const fxrack: Demo = (hv) => (ctx, w, h, t) => {
  const slots = 4
  for (let i = 0; i < slots; i++) {
    const y = 8 + i * ((h - 16) / slots)
    const sh = (h - 16) / slots - 6
    ctx.strokeStyle = INK.lo
    ctx.strokeRect(10.5, y + 0.5, w - 21, sh)
    const lvl = 0.3 + 0.6 * Math.abs(Math.sin(t * (hv ? 2.5 : 1.3) + i * 1.3))
    ctx.fillStyle = i === Math.floor(t) % slots ? INK.hi : INK.mid
    ctx.fillRect(14, y + 4, (w - 28) * lvl, sh - 7)
  }
}

const macros: Demo = (hv) => (ctx, w, h, t) => {
  for (let i = 0; i < 4; i++) {
    const cx = w * ((i + 0.5) / 4)
    const cy = h / 2
    const r = Math.min(w / 9, h / 3)
    const a = -2.3 + (0.5 + 0.5 * Math.sin(t * (hv ? 2 : 1) + i * 1.4)) * 4.6
    ctx.beginPath()
    ctx.arc(cx, cy, r, -2.3 - Math.PI / 2 + 0.0, 2.3 - Math.PI / 2 + 0.0)
    ctx.strokeStyle = INK.faint
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(a - Math.PI / 2) * r, cy + Math.sin(a - Math.PI / 2) * r)
    ctx.strokeStyle = INK.hi
    ctx.lineWidth = 2
    ctx.stroke()
  }
  ctx.lineWidth = 1
}

const midi: Demo = (hv) => (ctx, w, h, t) => {
  const n = 14
  const kw = (w - 20) / n
  const lit = Math.floor(t * (hv ? 6 : 3)) % n
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i === lit || i === (lit * 3) % n ? INK.hi : 'rgba(255,255,255,0.12)'
    ctx.fillRect(10 + i * kw + 1, h * 0.35, kw - 2, h * 0.5)
  }
  ctx.fillStyle = INK.lo
  for (let i = 0; i < 24; i++) ctx.fillRect(10 + ((i * 37 + t * 40) % (w - 20)), 10 + (i % 3) * 6, 2, 2)
}

const presets: Demo = (hv) => (ctx, w, h, t) => {
  const rows = 6
  const sel = Math.floor(t * (hv ? 2.4 : 1.2)) % rows
  for (let i = 0; i < rows; i++) {
    const y = 8 + i * ((h - 16) / rows)
    ctx.fillStyle = i === sel ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.04)'
    ctx.fillRect(10, y, w - 20, (h - 16) / rows - 4)
    ctx.fillStyle = i === sel ? INK.hi : INK.lo
    ctx.fillRect(18, y + 5, 20 + ((i * 53) % 60), 3)
  }
}

const scope: Demo = (hv) => (ctx, w, h, t) => {
  drawGrid(ctx, w, h, 6, 3)
  ctx.beginPath()
  for (let x = 0; x <= w; x += 2) {
    const y = h / 2 + Math.sin(x * 0.06 + t * (hv ? 6 : 3)) * h * 0.25 * (0.6 + 0.4 * Math.sin(x * 0.02 - t))
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  }
  ctx.strokeStyle = INK.hi
  ctx.lineWidth = 1.6
  ctx.shadowColor = 'rgba(255,255,255,.5)'
  ctx.shadowBlur = 6
  ctx.stroke()
  ctx.shadowBlur = 0
}

const spectrum: Demo = (hv) => (ctx, w, h, t) => {
  const bw = (w - 16) / BARS.length
  BARS.forEach((b, i) => {
    const v = (0.15 + 0.85 * b * (0.5 + 0.5 * Math.sin(t * (hv ? 4 : 2) + i * 0.6))) * Math.exp(-i / 22) * 1.4
    const bh = Math.min(1, v) * (h - 16)
    ctx.fillStyle = INK.mid
    ctx.fillRect(8 + i * bw + 1, h - 8 - bh, bw - 2, bh)
  })
}

const FEATURES: { title: string; text: string; demo: Demo }[] = [
  { title: 'Five Synthesis Engines', text: 'Virtual Analog, Wavetable, FM, Granular and Additive.', demo: engines },
  { title: 'Modulation Matrix', text: 'Route modulation sources to parameters across the instrument.', demo: matrix },
  { title: 'Advanced Filters', text: 'Shape the sound with resonant filtering.', demo: filters },
  { title: 'FX Rack', text: 'A chain of effects after the filters.', demo: fxrack },
  { title: 'Macro Controls', text: 'Move multiple parameters with a single control.', demo: macros },
  { title: 'MIDI Support', text: 'Play and control VANTA X from MIDI.', demo: midi },
  { title: 'Preset Browser', text: 'Search, filter and organise sounds.', demo: presets },
  { title: 'Oscilloscope', text: 'See the waveform in real time.', demo: scope },
  { title: 'Spectrum Analyzer', text: 'See the frequency content in real time.', demo: spectrum },
]

export default function Features() {
  const [hover, setHover] = useState<number | null>(null)
  return (
    <ul className="features">
      {FEATURES.map((f, i) => (
        <li key={f.title} className="feature panel" data-reveal onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
          <CanvasView className="feature-canvas" label={`${f.title} animation`} draw={f.demo(hover === i)} />
          <span className="mono dim">{String(i + 1).padStart(2, '0')}</span>
          <h3>{f.title}</h3>
          <p>{f.text}</p>
        </li>
      ))}
    </ul>
  )
}
