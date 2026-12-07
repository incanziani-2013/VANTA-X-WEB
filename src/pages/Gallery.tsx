import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { DEFAULT_SHOTS, type Shot } from '../data/screenshots'
import { asset, fetchJsonIfExists } from '../utils/probe'

function Pic({ shot, className, lazy = true }: { shot: Shot; className?: string; lazy?: boolean }) {
  const [bad, setBad] = useState(false)
  if (bad)
    return (
      <div className={`img-ph ${className ?? ''}`}>
        <span className="mono">PLACEHOLDER — SCREENSHOT NOT PROVIDED</span>
        <span className="mono dim small">public/images/screenshots/{shot.file}</span>
      </div>
    )
  return <img className={className} src={asset(`images/screenshots/${shot.file}`)} alt={shot.caption} loading={lazy ? 'lazy' : 'eager'} draggable={false} onError={() => setBad(true)} />
}

export default function Gallery() {
  const [shots, setShots] = useState<Shot[]>(DEFAULT_SHOTS)
  const [idx, setIdx] = useState<number | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null)

  useEffect(() => {
    let alive = true
    fetchJsonIfExists<Shot[]>(asset('images/screenshots/manifest.json')).then((m) => {
      if (alive && Array.isArray(m) && m.length && m.every((s) => typeof s.file === 'string')) {
        setShots(m.map((s) => ({ file: s.file, caption: s.caption ?? s.file })))
      }
    })
    return () => {
      alive = false
    }
  }, [])

  const reset = () => { setZoom(1); setPan({ x: 0, y: 0 }) }
  const go = useCallback((d: number) => {
    setIdx((i) => (i === null ? i : (i + d + shots.length) % shots.length))
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [shots.length])
  const close = useCallback(() => { setIdx(null); reset() }, [])

  useEffect(() => {
    if (idx === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close() }
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(4, z + 0.5))
      else if (e.key === '-') setZoom((z) => Math.max(1, z - 0.5))
    }
    window.addEventListener('keydown', onKey, true)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = ''
    }
  }, [idx, go, close])

  const cur = idx !== null ? shots[idx] : null
  return (
    <div className="gallery">
      <ul className="gallery-grid">
        {shots.map((s, i) => (
          <li key={s.file} data-reveal>
            <button onClick={() => setIdx(i)} data-cursor="view" aria-label={`Open ${s.caption}`}>
              <Pic shot={s} />
              <span className="mono">{s.caption}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="note">Captures of VANTA X running in a host. Any missing image is shown as a clearly-labelled placeholder.</p>

      <AnimatePresence>
        {cur && idx !== null && (
          <motion.div className="lightbox" role="dialog" aria-modal="true" aria-label="Screenshot viewer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
            <div className="lb-bar" onClick={(e) => e.stopPropagation()}>
              <span className="mono">{String(idx + 1).padStart(2, '0')} / {String(shots.length).padStart(2, '0')} — {cur.caption}</span>
              <span className="lb-tools">
                <button onClick={() => setZoom((z) => Math.max(1, z - 0.5))} aria-label="Zoom out"><ZoomOut size={18} /></button>
                <button onClick={() => setZoom((z) => Math.min(4, z + 0.5))} aria-label="Zoom in"><ZoomIn size={18} /></button>
                <button onClick={close} aria-label="Close"><X size={20} /></button>
              </span>
            </div>
            <button className="lb-nav prev" onClick={(e) => { e.stopPropagation(); go(-1) }} aria-label="Previous"><ChevronLeft size={26} /></button>
            <button className="lb-nav next" onClick={(e) => { e.stopPropagation(); go(1) }} aria-label="Next"><ChevronRight size={26} /></button>
            <AnimatePresence mode="wait">
              <motion.div
                key={cur.file}
                className="lb-stage"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={() => (zoom > 1 ? reset() : setZoom(2.5))}
                onWheel={(e) => setZoom((z) => Math.min(4, Math.max(1, z - e.deltaY * 0.002)))}
                onPointerDown={(e) => { if (zoom > 1) { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y } } }}
                onPointerMove={(e) => drag.current && setPan({ x: drag.current.px + e.clientX - drag.current.x, y: drag.current.py + e.clientY - drag.current.y })}
                onPointerUp={() => { drag.current = null }}
                style={{ cursor: zoom > 1 ? 'grab' : 'zoom-in' }}
              >
                <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transition: drag.current ? 'none' : 'transform .2s' }}>
                  <Pic shot={cur} className="lb-img" lazy={false} />
                </div>
              </motion.div>
            </AnimatePresence>
            <p className="lb-hint mono dim">← → navigate · + / − or wheel zoom · double-click toggles zoom · Esc closes</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
