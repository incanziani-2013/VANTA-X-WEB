import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, Square } from 'lucide-react'
import { CanvasView, INK, drawGrid } from '../components/CanvasView'
import { FilePicker, Waveform } from '../components/AudioWidgets'
import { Slider } from '../components/Controls'
import { MultiPlayer } from '../audio/MultiPlayer'
import type { LoadedAudio } from '../audio/decode'
import { averageSpectrum, spectralCentroid } from '../utils/fft'
import { fmtBytes, fmtDb, fmtHz, fmtTime, toDb } from '../utils/format'
import { toLog } from '../utils/math'

function useSpectrum(a: LoadedAudio | null) {
  return useMemo(() => (a ? averageSpectrum(a.buffer, 4096) : null), [a])
}

function specDb(spec: Float32Array, hz: number, sr: number) {
  const i = Math.min(spec.length - 1, Math.max(1, Math.round((hz / (sr / 2)) * spec.length)))
  return toDb(spec[i])
}

function Slot({ id, audio, setAudio, spec }: { id: 'A' | 'B'; audio: LoadedAudio | null; setAudio: (a: LoadedAudio | null) => void; spec: Float32Array | null }) {
  const player = useRef<MultiPlayer | null>(null)
  const [playing, setPlaying] = useState(false)
  const [vol, setVol] = useState(0.8)
  const [, tick] = useState(0)
  const fft = useMemo(() => new Uint8Array(2048), [])

  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 300)
    return () => {
      window.clearInterval(t)
      player.current?.dispose()
      player.current = null
    }
  }, [])

  const onLoaded = (a: LoadedAudio) => {
    const p = (player.current ??= new MultiPlayer(1))
    p.stop()
    p.setBuffer(0, a.buffer)
    p.setVolume(vol)
    p.setOnEnded(() => setPlaying(false))
    setPlaying(false)
    setAudio(a)
  }
  const toggle = async () => {
    const p = player.current
    if (!p) return
    if (p.isPlaying) { p.pause(); setPlaying(false) } else { await p.play(); setPlaying(p.isPlaying) }
  }

  const w = audio?.wav
  const rows: [string, string][] = audio
    ? [
        ['File', audio.name],
        ['Format', w ? `${w.container} · ${w.encoding} ${w.bitDepth}-bit` : audio.mime],
        ['Channels', String(audio.buffer.numberOfChannels)],
        ['Sample rate', `${audio.buffer.sampleRate} Hz`],
        ['Duration', fmtTime(audio.buffer.duration) + ` (${audio.buffer.duration.toFixed(2)} s)`],
        ['Size', fmtBytes(audio.size)],
        ['Peak', fmtDb(audio.peakDb)],
        ['RMS', fmtDb(audio.rmsDb)],
      ]
    : []

  return (
    <div className="slot panel">
      <div className="panel-head"><span className="mono">SLOT {id}</span>{audio && <button className="link" onClick={() => { player.current?.stop(); setPlaying(false); setAudio(null) }}>Clear</button>}</div>
      {!audio ? (
        <FilePicker onLoaded={onLoaded} accept="audio/wav,audio/x-wav,.wav,audio/*" label={`Import WAV for slot ${id}`} />
      ) : (
        <>
          <Waveform
            peaks={audio.peaks}
            getPos={() => (player.current && audio.buffer.duration ? player.current.position / audio.buffer.duration : 0)}
            onSeek={(f) => player.current?.seek(f * audio.buffer.duration)}
          />
          <div className="transport">
            <button className="btn btn-icon" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
            <button className="btn btn-icon" onClick={() => { player.current?.stop(); setPlaying(false) }} aria-label="Stop"><Square size={14} /></button>
            <span className="mono">{fmtTime(player.current?.position ?? 0)} / {fmtTime(audio.buffer.duration)}</span>
          </div>
          <Slider label="VOLUME" value={vol} min={0} max={1} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => { setVol(v); player.current?.setVolume(v) }} />
          <CanvasView
            className="mini-canvas tall"
            label={`Frequency analysis of slot ${id}`}
            draw={(ctx, cw, ch) => {
              drawGrid(ctx, cw, ch, 10, 4)
              if (spec) {
                ctx.beginPath()
                const sr = audio.buffer.sampleRate
                let started = false
                for (let x = 0; x < cw; x += 2) {
                  const hz = 20 * Math.pow(1000, x / cw)
                  const db = specDb(spec, hz, sr)
                  const y = ch - Math.max(0, Math.min(1, (db + 100) / 100)) * (ch - 6)
                  started ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
                  started = true
                }
                ctx.strokeStyle = INK.mid
                ctx.lineWidth = 1.4
                ctx.stroke()
              }
              const an = player.current?.analyser
              if (an && player.current?.isPlaying) {
                an.getByteFrequencyData(fft)
                const sr = an.context.sampleRate
                ctx.fillStyle = 'rgba(255,255,255,0.18)'
                for (let i = 2; i < fft.length; i++) {
                  const hz = (i * sr) / 2 / fft.length
                  if (hz < 20 || hz > 20000) continue
                  const x = toLog(hz, 20, 20000) * cw
                  const bh = (fft[i] / 255) * (ch - 6)
                  ctx.fillRect(x, ch - bh, 2, bh)
                }
              }
              ctx.fillStyle = INK.lo
              ctx.font = '10px "JetBrains Mono Variable", monospace'
              ctx.fillText('20', 4, ch - 4)
              ctx.fillText('1k', cw * 0.5, ch - 4)
              ctx.fillText('20k', cw - 26, ch - 4)
            }}
          />
          <dl className="info">
            {rows.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </>
      )}
    </div>
  )
}

export default function SoundLab() {
  const [a, setA] = useState<LoadedAudio | null>(null)
  const [b, setB] = useState<LoadedAudio | null>(null)
  const specA = useSpectrum(a)
  const specB = useSpectrum(b)
  const both = a && b && specA && specB

  const cmp = useMemo(() => {
    if (!a || !b || !specA || !specB) return null
    return {
      cA: spectralCentroid(specA, a.buffer.sampleRate),
      cB: spectralCentroid(specB, b.buffer.sampleRate),
      dPeak: b.peakDb - a.peakDb,
      dRms: b.rmsDb - a.rmsDb,
      dDur: b.buffer.duration - a.buffer.duration,
    }
  }, [a, b, specA, specB])

  return (
    <div className="soundlab">
      <div className="slots">
        <Slot id="A" audio={a} setAudio={setA} spec={specA} />
        <Slot id="B" audio={b} setAudio={setB} spec={specB} />
      </div>
      <div className="compare panel">
        <div className="panel-head"><span className="mono">COMPARE A / B</span><span className="mono dim small">average spectrum overlay</span></div>
        <CanvasView
          className="compare-canvas"
          label="Overlay of the average spectra of both files"
          draw={(ctx, w, h) => {
            drawGrid(ctx, w, h, 10, 5)
            const plot = (spec: Float32Array | null, sr: number, stroke: string, dash: number[]) => {
              if (!spec) return
              ctx.beginPath()
              ctx.setLineDash(dash)
              let s = false
              for (let x = 0; x < w; x += 2) {
                const hz = 20 * Math.pow(1000, x / w)
                const db = specDb(spec, hz, sr)
                const y = h - Math.max(0, Math.min(1, (db + 100) / 100)) * (h - 8)
                s ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
                s = true
              }
              ctx.strokeStyle = stroke
              ctx.lineWidth = 1.6
              ctx.stroke()
              ctx.setLineDash([])
            }
            plot(specA, a?.buffer.sampleRate ?? 44100, INK.hi, [])
            plot(specB, b?.buffer.sampleRate ?? 44100, INK.mid, [5, 4])
            ctx.font = '10px "JetBrains Mono Variable", monospace'
            ctx.fillStyle = INK.hi
            ctx.fillText('— A', 12, 16)
            ctx.fillStyle = INK.mid
            ctx.fillText('- - B', 48, 16)
            if (!both) {
              ctx.fillStyle = INK.lo
              ctx.fillText('LOAD A FILE IN EACH SLOT TO COMPARE', 12, h - 12)
            }
          }}
        />
        {cmp && (
          <dl className="info cols">
            <div><dt>Brightness (centroid)</dt><dd>A {fmtHz(cmp.cA)} · B {fmtHz(cmp.cB)}</dd></div>
            <div><dt>Peak difference (B − A)</dt><dd>{cmp.dPeak.toFixed(1)} dB</dd></div>
            <div><dt>RMS difference (B − A)</dt><dd>{cmp.dRms.toFixed(1)} dB</dd></div>
            <div><dt>Duration difference</dt><dd>{cmp.dDur.toFixed(2)} s</dd></div>
          </dl>
        )}
      </div>
    </div>
  )
}
