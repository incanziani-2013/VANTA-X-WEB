import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { TIMELINE } from '../data/timeline'
import { Badge } from '../components/Controls'
import { asset } from '../utils/probe'

function Img({ file }: { file: string }) {
  const [bad, setBad] = useState(false)
  return bad ? (
    <div className="img-ph mono">IMAGE NOT FOUND<br /><span className="dim">{file}</span></div>
  ) : (
    <img src={asset(`images/timeline/${file}`)} alt="" loading="lazy" onError={() => setBad(true)} />
  )
}

export default function Timeline() {
  const [i, setI] = useState(0)
  const stage = TIMELINE[i]
  const pct = (i / (TIMELINE.length - 1)) * 100
  return (
    <div className="timeline">
      <div
        className="tl-track"
        role="tablist"
        aria-label="Development stages"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setI((n) => Math.min(TIMELINE.length - 1, n + 1))
          if (e.key === 'ArrowLeft') setI((n) => Math.max(0, n - 1))
        }}
      >
        <div className="tl-line"><motion.div className="tl-fill" animate={{ width: `${pct}%` }} transition={{ duration: 0.5, ease: 'easeOut' }} /></div>
        {TIMELINE.map((s, idx) => (
          <button key={s.id} role="tab" aria-selected={idx === i} tabIndex={idx === i ? 0 : -1} className={`tl-node ${idx <= i ? 'past' : ''} ${idx === i ? 'on' : ''}`} onClick={() => setI(idx)} data-cursor="select">
            <i />
            <span className="mono">{s.label}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={stage.id} className="tl-panel panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
          <div>
            <Badge>PLACEHOLDER</Badge>
            <h3>{stage.title}</h3>
            <p>{stage.description}</p>
            <dl className="info">
              {stage.info.map((r) => (
                <div key={r.k}><dt>{r.k}</dt><dd>{r.v}</dd></div>
              ))}
            </dl>
          </div>
          <div className="tl-images">
            {stage.images.length ? stage.images.map((f) => <Img key={f} file={f} />) : <div className="img-ph mono">NO IMAGES PROVIDED<br /><span className="dim">public/images/timeline/</span></div>}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
