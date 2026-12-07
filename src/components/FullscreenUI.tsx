import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { SECTIONS } from '../data/sections'
import { useExperience } from '../state/ExperienceContext'

/** Controls shown while the Fullscreen Experience is active + the transition curtain. */
export function FullscreenUI() {
  const { fsMode, index, next, prev, exit, goTo } = useExperience()
  return (
    <>
      <div className="fs-curtain" aria-hidden style={{ display: 'none' }} />
      {fsMode && (
        <div className="fs-ui" role="region" aria-label="Fullscreen experience controls">
          <button className="fs-exit" onClick={exit} data-cursor="esc"><X size={14} /> Exit <kbd>Esc</kbd></button>
          <div className="fs-indicator" aria-live="polite">
            <span className="fs-count">{String(index + 1).padStart(2, '0')} / {String(SECTIONS.length).padStart(2, '0')}</span>
            <span className="fs-name">{SECTIONS[index].label}</span>
            <div className="fs-dots">
              {SECTIONS.map((s, i) => (
                <button key={s.id} className={i === index ? 'on' : ''} onClick={() => goTo(i)} aria-label={s.label} />
              ))}
            </div>
          </div>
          <div className="fs-arrows">
            <button onClick={prev} disabled={index === 0} aria-label="Previous section"><ChevronLeft size={18} /></button>
            <button onClick={next} disabled={index === SECTIONS.length - 1} aria-label="Next section"><ChevronRight size={18} /></button>
          </div>
          <span className="fs-hint">← → to navigate</span>
        </div>
      )}
    </>
  )
}
