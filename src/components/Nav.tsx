import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Maximize2, Menu, Zap, ZapOff, Cpu, X } from 'lucide-react'
import { SECTIONS } from '../data/sections'
import { useExperience } from '../state/ExperienceContext'
import { useSettings } from '../state/SettingsContext'
import { unlockEgg } from '../utils/eggs'

export function Nav() {
  const { enter, scrollToSection, fsMode } = useExperience()
  const { reducedMotion, setReducedMotion, quality, setQuality } = useSettings()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const clicks = useRef({ n: 0, t: 0 })

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  const logo = () => {
    const now = performance.now()
    const c = clicks.current
    c.n = now - c.t < 900 ? c.n + 1 : 1
    c.t = now
    if (c.n >= 7) {
      c.n = 0
      unlockEgg('logo', 'VANTA // the signal was always here.')
    } else window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  if (fsMode) return null
  return (
    <>
      <nav className={`nav ${scrolled ? 'is-scrolled' : ''}`} aria-label="Main">
        <button className="nav-logo" onClick={logo} aria-label="VANTA X — back to top">
          <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden><path d="M5 7l11 18L27 7" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M11 7l5 8.5L21 7" fill="none" stroke="currentColor" strokeWidth="1" opacity=".5" /></svg>
          <span>VANTA&nbsp;X</span>
        </button>
        <div className="nav-actions">
          <button className="nav-btn" onClick={() => setReducedMotion(!reducedMotion)} aria-pressed={reducedMotion} title="Reduce motion">
            {reducedMotion ? <ZapOff size={15} /> : <Zap size={15} />}
            <span className="hide-sm">Motion {reducedMotion ? 'off' : 'on'}</span>
          </button>
          <button className="nav-btn" onClick={() => setQuality(quality === 'high' ? 'low' : 'high')} aria-pressed={quality === 'low'} title="3D / animation quality">
            <Cpu size={15} />
            <span className="hide-sm">Quality {quality}</span>
          </button>
          <button className="nav-btn" onClick={enter} title="Fullscreen experience" data-cursor="enter">
            <Maximize2 size={15} />
            <span className="hide-sm">Experience</span>
          </button>
          <button className="nav-btn nav-menu" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
            <Menu size={16} />
            <span>Index</span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            className="menu"
            role="dialog"
            aria-modal="true"
            aria-label="Section index"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: reducedMotion ? 0 : 0.6, ease: [0.77, 0, 0.18, 1] }}
          >
            <button className="menu-close" onClick={() => setOpen(false)} aria-label="Close index"><X size={20} /></button>
            <ul>
              {SECTIONS.map((s, i) => (
                <motion.li
                  key={s.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: reducedMotion ? 0 : 0.25 + i * 0.03, duration: 0.5 }}
                >
                  <button
                    onClick={() => {
                      setOpen(false)
                      window.setTimeout(() => scrollToSection(s.id), 50)
                    }}
                  >
                    <span className="menu-num">{s.kicker}</span>
                    <span className="menu-name">{s.label}</span>
                  </button>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
