import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Sparkles } from 'lucide-react'
import { FilePicker, Waveform } from '../components/AudioWidgets'
import { Segmented, Slider } from '../components/Controls'
import { MultiPlayer } from '../audio/MultiPlayer'
import { bufferToLoaded, type LoadedAudio } from '../audio/decode'
import { renderDemoBuffer } from '../audio/demoAudio'
import { fmtTime } from '../utils/format'

export default function BeforeAfter() {
  const [a, setA] = useState<LoadedAudio | null>(null)
  const [b, setB] = useState<LoadedAudio | null>(null)
  const [mix, setMix] = useState(0) // 0 = A, 1 = B
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [, tick] = useState(0)
  const player = useRef<MultiPlayer | null>(null)
  const mixRef = useRef(0)

  const ensure = () => {
    if (!player.current) {
      const p = new MultiPlayer(2)
      p.setVolume(0.85)
      p.setOnEnded(() => setPlaying(false))
      player.current = p
    }
    return player.current
  }

  const applyMix = (m: number) => {
    mixRef.current = m
    setMix(m)
    const p = player.current
    if (!p) return
    // equal-power crossfade
    p.setGain(0, Math.cos((m * Math.PI) / 2))
    p.setGain(1, Math.sin((m * Math.PI) / 2))
  }

  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 300)
    return () => {
      window.clearInterval(id)
      player.current?.dispose()
      player.current = null
    }
  }, [])

  const setSlot = (slot: 0 | 1, x: LoadedAudio | null) => {
    const p = ensure()
    p.setBuffer(slot, x ? x.buffer : null)
    slot === 0 ? setA(x) : setB(x)
    applyMix(mixRef.current)
  }

  const demo = async () => {
    setBusy(true)
    try {
      const [d, pr] = await Promise.all([renderDemoBuffer('dry'), renderDemoBuffer('processed')])
      setSlot(0, bufferToLoaded('demo-A-dry.wav (generated)', d, 'generated'))
      setSlot(1, bufferToLoaded('demo-B-processed.wav (generated)', pr, 'generated'))
    } finally {
      setBusy(false)
    }
  }

  const dur = Math.max(a?.buffer.duration ?? 0, b?.buffer.duration ?? 0)
  const ready = !!(a || b)
  const toggle = async () => {
    const p = player.current
    if (!p) return
    if (p.isPlaying) { p.pause(); setPlaying(false) } else { await p.play(); setPlaying(p.isPlaying) }
  }
  const label = mix < 0.02 ? 'A' : mix > 0.98 ? 'B' : `${Math.round((1 - mix) * 100)}% A · ${Math.round(mix * 100)}% B`
  const pos = () => (player.current && dur ? player.current.position / dur : 0)

  return (
    <div className="ab">
      <div className="ab-main panel">
        <div className="ab-compare">
          <Waveform
            peaks={a?.peaks ?? null}
            getPos={pos}
            onSeek={(f) => player.current?.seek(f * dur)}
            clipTo={() => [0, mixRef.current]}
            className="wave-xl"
          />
          <div className="ab-overlay">
            <Waveform peaks={b?.peaks ?? null} getPos={pos} clipTo={() => [mixRef.current, 1]} className="wave-xl ab-b" />
          </div>
          <div className="ab-handle" style={{ left: `${mix * 100}%` }} aria-hidden />
          <span className="ab-tag a mono">A · BEFORE</span>
          <span className="ab-tag b mono">B · AFTER</span>
        </div>
        <p className="note">The divider shows waveform A on the left and B on the right, and also sets the audible blend (equal-power crossfade).</p>

        <div className="ab-controls">
          <button className="btn btn-icon" onClick={toggle} disabled={!ready} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
          <span className="mono">{fmtTime(player.current?.position ?? 0)} / {fmtTime(dur)}</span>
          <Segmented
            label="LISTEN"
            value={mix < 0.5 ? 'a' : 'b'}
            onChange={(v) => applyMix(v === 'a' ? 0 : 1)}
            options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]}
          />
          <button className="btn" onClick={() => applyMix(mix < 0.5 ? 1 : 0)} disabled={!ready}>Toggle A ⇄ B</button>
        </div>
        <Slider label={`COMPARE · ${label}`} value={mix} min={0} max={1} step={0.005} format={() => ''} onChange={applyMix} />
      </div>

      <div className="ab-side">
        <button className="btn" onClick={demo} disabled={busy}><Sparkles size={14} /> {busy ? 'Rendering…' : 'Load original demo pair'}</button>
        <p className="note">The demo pair is an original test signal rendered in your browser with Web Audio (A: plain filtered saw arpeggio, B: the same notes through resonant filter, saturation and delay). It is not a recording of VANTA X.</p>
        <div className="panel mini">
          <span className="mono">A</span>
          {a ? <p className="mono small">{a.name}</p> : <FilePicker onLoaded={(x) => setSlot(0, x)} label="Your Audio A" />}
          {a && <button className="link" onClick={() => setSlot(0, null)}>Clear</button>}
        </div>
        <div className="panel mini">
          <span className="mono">B</span>
          {b ? <p className="mono small">{b.name}</p> : <FilePicker onLoaded={(x) => setSlot(1, x)} label="Your Audio B" />}
          {b && <button className="link" onClick={() => setSlot(1, null)}>Clear</button>}
        </div>
      </div>
    </div>
  )
}
