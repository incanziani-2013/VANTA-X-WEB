import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, Sparkles } from 'lucide-react'
import { CanvasView, INK } from '../components/CanvasView'
import { FilePicker, Waveform } from '../components/AudioWidgets'
import { Segmented, Slider } from '../components/Controls'
import { MultiPlayer } from '../audio/MultiPlayer'
import { bufferToLoaded, type LoadedAudio } from '../audio/decode'
import { renderDemoBuffer } from '../audio/demoAudio'
import { fmtTime } from '../utils/format'
import { mulberry32 } from '../utils/math'

type Mode = 'bars' | 'wave' | 'radial' | 'particles'
interface P { a: number; r: number; v: number; s: number; life: number }

export default function Visualizer() {
  const [audio, setAudio] = useState<LoadedAudio | null>(null)
  const [mode, setMode] = useState<Mode>('particles')
  const [playing, setPlaying] = useState(false)
  const [vol, setVol] = useState(0.8)
  const [busy, setBusy] = useState(false)
  const [, tick] = useState(0)
  const player = useRef<MultiPlayer | null>(null)
  const freq = useMemo(() => new Uint8Array(2048), [])
  const time = useMemo(() => new Float32Array(2048), [])
  const parts = useRef<P[]>([])
  const rnd = useRef(mulberry32(9))
  const smooth = useRef({ bass: 0, mid: 0, high: 0 })

  const ensure = () => (player.current ??= new MultiPlayer(1))

  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 500)
    return () => {
      window.clearInterval(id)
      player.current?.dispose()
      player.current = null
    }
  }, [])

  const load = (a: LoadedAudio) => {
    const p = ensure()
    p.stop()
    p.setBuffer(0, a.buffer)
    p.setVolume(vol)
    p.setOnEnded(() => setPlaying(false))
    setPlaying(false)
    setAudio(a)
  }
  const demo = async () => {
    setBusy(true)
    try {
      load(bufferToLoaded('generated-demo.wav (original, rendered in-browser)', await renderDemoBuffer('processed', 8), 'generated'))
    } finally {
      setBusy(false)
    }
  }
  const toggle = async () => {
    const p = player.current
    if (!p) return
    if (p.isPlaying) { p.pause(); setPlaying(false) } else { await p.play(); setPlaying(p.isPlaying) }
  }

  return (
    <div className="viz-section">
      <div className="viz-main panel">
        <CanvasView
          className="viz-canvas"
          label="Audio reactive visualisation"
          draw={(ctx, w, h) => {
            const an = player.current?.analyser
            const live = !!an && player.current!.isPlaying
            if (an) {
              an.getByteFrequencyData(freq)
              an.getFloatTimeDomainData(time)
            }
            if (!live) freq.fill(0)
            const bins = freq.length
            const avg = (a: number, b: number) => {
              let s = 0
              for (let i = a; i < b; i++) s += freq[i]
              return s / (b - a) / 255
            }
            const sm = smooth.current
            sm.bass += (avg(1, 12) - sm.bass) * 0.35
            sm.mid += (avg(12, 90) - sm.mid) * 0.35
            sm.high += (avg(90, 400) - sm.high) * 0.35
            const cx = w / 2
            const cy = h / 2

            if (mode === 'bars') {
              const n = 96
              const bw = w / n
              for (let i = 0; i < n; i++) {
                const idx = Math.floor(Math.pow(i / n, 2) * 700) + 1
                const v = freq[idx] / 255
                const bh = v * h * 0.85
                ctx.fillStyle = `rgba(245,246,248,${0.25 + v * 0.75})`
                ctx.fillRect(i * bw + 1, h - bh, bw - 2, bh)
                ctx.fillStyle = 'rgba(255,255,255,0.06)'
                ctx.fillRect(i * bw + 1, h, bw - 2, -bh * 0.25)
              }
            } else if (mode === 'wave') {
              ctx.beginPath()
              for (let i = 0; i < 1024; i++) {
                const x = (i / 1023) * w
                const y = cy + time[i] * h * 0.42
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
              }
              ctx.strokeStyle = INK.hi
              ctx.lineWidth = 2
              ctx.shadowColor = 'rgba(255,255,255,0.5)'
              ctx.shadowBlur = 12
              ctx.stroke()
              ctx.shadowBlur = 0
            } else if (mode === 'radial') {
              const R = Math.min(w, h) * 0.22
              const n = 140
              for (let i = 0; i < n; i++) {
                const a = (i / n) * Math.PI * 2 - Math.PI / 2
                const idx = Math.floor(Math.pow(i < n / 2 ? i / (n / 2) : 2 - i / (n / 2), 1.6) * 500) + 1
                const v = freq[idx] / 255
                const r2 = R + v * Math.min(w, h) * 0.26
                ctx.strokeStyle = `rgba(245,246,248,${0.3 + v * 0.7})`
                ctx.lineWidth = 2
                ctx.beginPath()
                ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R)
                ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2)
                ctx.stroke()
              }
              ctx.beginPath()
              ctx.arc(cx, cy, R * (0.9 + sm.bass * 0.15), 0, Math.PI * 2)
              ctx.strokeStyle = INK.mid
              ctx.lineWidth = 1
              ctx.stroke()
            } else {
              const maxP = 260
              const spawn = Math.floor(sm.bass * 9 + sm.mid * 5)
              for (let i = 0; i < spawn && parts.current.length < maxP; i++) {
                parts.current.push({ a: rnd.current() * Math.PI * 2, r: Math.min(w, h) * 0.12, v: 0.6 + rnd.current() * 2.4 + sm.bass * 4, s: 0.8 + rnd.current() * 1.8 + sm.high * 2, life: 1 })
              }
              for (const p of parts.current) {
                p.r += p.v * (1 + sm.mid * 2)
                p.a += 0.002 + sm.high * 0.01
                p.life -= 0.009
                const x = cx + Math.cos(p.a) * p.r
                const y = cy + Math.sin(p.a) * p.r
                ctx.fillStyle = `rgba(245,246,248,${Math.max(0, p.life) * 0.85})`
                ctx.beginPath()
                ctx.arc(x, y, p.s, 0, Math.PI * 2)
                ctx.fill()
              }
              parts.current = parts.current.filter((p) => p.life > 0)
              const R = Math.min(w, h) * (0.1 + sm.bass * 0.06)
              const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 2)
              g.addColorStop(0, `rgba(255,255,255,${0.12 + sm.bass * 0.5})`)
              g.addColorStop(1, 'rgba(255,255,255,0)')
              ctx.fillStyle = g
              ctx.beginPath()
              ctx.arc(cx, cy, R * 2, 0, Math.PI * 2)
              ctx.fill()
              ctx.beginPath()
              ctx.arc(cx, cy, R, 0, Math.PI * 2)
              ctx.strokeStyle = INK.hi
              ctx.lineWidth = 1.4
              ctx.stroke()
            }
            if (!audio) {
              ctx.fillStyle = INK.mid
              ctx.font = '12px "JetBrains Mono Variable", monospace'
              ctx.textAlign = 'center'
              ctx.fillText('LOAD A WAV / MP3 TO START — OR GENERATE THE ORIGINAL DEMO SIGNAL', cx, cy)
              ctx.textAlign = 'start'
            }
          }}
        />
      </div>

      <div className="viz-side">
        <Segmented
          label="MODE"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'particles', label: 'PARTICLES' },
            { value: 'bars', label: 'SPECTRUM' },
            { value: 'wave', label: 'WAVEFORM' },
            { value: 'radial', label: 'RADIAL' },
          ]}
        />
        <FilePicker onLoaded={load} />
        <button className="btn" onClick={demo} disabled={busy}><Sparkles size={14} /> {busy ? 'Rendering…' : 'Generate original demo signal'}</button>
        {audio && (
          <>
            <p className="mono small dim">{audio.name}</p>
            <div className="transport">
              <button className="btn btn-icon" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
              <span className="mono">{fmtTime(player.current?.position ?? 0)} / {fmtTime(audio.buffer.duration)}</span>
            </div>
            <Waveform
              peaks={audio.peaks}
              getPos={() => (player.current && audio.buffer.duration ? player.current.position / audio.buffer.duration : 0)}
              onSeek={(f) => player.current?.seek(f * audio.buffer.duration)}
              className="wave-sm"
            />
            <Slider label="VOLUME" value={vol} min={0} max={1} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => { setVol(v); player.current?.setVolume(v) }} />
          </>
        )}
      </div>
    </div>
  )
}
