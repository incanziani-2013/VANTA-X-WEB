import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { CanvasView, INK } from './CanvasView'
import { loadAudioFile, type LoadedAudio } from '../audio/decode'

/** Waveform from min/max peaks with playhead; click or drag to seek. */
export function Waveform({
  peaks, getPos, onSeek, className, clipTo,
}: {
  peaks: Float32Array | null
  getPos: () => number
  onSeek?: (frac: number) => void
  className?: string
  /** optional [from,to] horizontal fractions to draw (used for A/B reveal) */
  clipTo?: () => [number, number]
}) {
  const ref = useRef<HTMLDivElement>(null)
  const seek = (x: number) => {
    const r = ref.current?.getBoundingClientRect()
    if (r && onSeek) onSeek(Math.min(1, Math.max(0, (x - r.left) / r.width)))
  }
  return (
    <div
      ref={ref}
      className={`wave ${className ?? ''}`}
      data-cursor={onSeek ? 'seek' : undefined}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        seek(e.clientX)
      }}
      onPointerMove={(e) => e.buttons === 1 && seek(e.clientX)}
    >
      <CanvasView
        label="Audio waveform"
        draw={(ctx, w, h) => {
          const mid = h / 2
          ctx.strokeStyle = INK.faint
          ctx.beginPath()
          ctx.moveTo(0, mid)
          ctx.lineTo(w, mid)
          ctx.stroke()
          if (!peaks) return
          const cols = peaks.length / 2
          const [a, b] = clipTo ? clipTo() : [0, 1]
          const pos = getPos()
          for (let x = Math.floor(a * w); x < Math.ceil(b * w); x++) {
            const i = Math.min(cols - 1, Math.floor((x / w) * cols))
            const mn = peaks[i * 2]
            const mx = peaks[i * 2 + 1]
            ctx.fillStyle = x / w < pos ? INK.hi : 'rgba(170,173,180,0.55)'
            ctx.fillRect(x, mid - mx * mid * 0.92, 1, Math.max(1, (mx - mn) * mid * 0.92))
          }
          ctx.fillStyle = '#fff'
          ctx.fillRect(Math.round(pos * w), 0, 1.5, h)
        }}
      />
    </div>
  )
}

/** Drag-and-drop / click file picker. Processes locally; nothing is uploaded. */
export function FilePicker({
  onLoaded, accept = 'audio/wav,audio/x-wav,audio/mpeg,audio/mp3,.wav,.mp3,audio/*', label = 'Drop an audio file or click to browse',
}: {
  onLoaded: (a: LoadedAudio) => void
  accept?: string
  label?: string
}) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const handle = async (f: File | undefined) => {
    if (!f) return
    setBusy(true)
    setErr('')
    try {
      onLoaded(await loadAudioFile(f))
    } catch {
      setErr('This file could not be decoded by your browser. Try a standard WAV or MP3.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div
      className={`drop ${over ? 'over' : ''}`}
      role="button"
      tabIndex={0}
      data-cursor="load"
      onClick={() => input.current?.click()}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.current?.click())}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); void handle(e.dataTransfer.files[0]) }}
    >
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => { void handle(e.target.files?.[0]); e.target.value = '' }} />
      <Upload size={18} />
      <span>{busy ? 'Decoding locally…' : label}</span>
      <span className="mono dim small">Processed in your browser — never uploaded</span>
      {err && <span className="error" role="alert">{err}</span>}
    </div>
  )
}
