import { useEffect, useState } from 'react'
import { SECTIONS } from '../data/sections'
import { useExperience } from '../state/ExperienceContext'

/** Right-hand dot rail with scroll-spy. */
export function SectionRail() {
  const { scrollToSection, fsMode } = useExperience()
  const [active, setActive] = useState('hero')

  useEffect(() => {
    const on = () => {
      const mid = window.innerHeight * 0.45
      let cur = SECTIONS[0].id
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= mid) cur = s.id
      }
      setActive(cur)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [])

  if (fsMode) return null
  return (
    <aside className="rail" aria-label="Section progress">
      {SECTIONS.map((s) => (
        <button
          key={s.id}
          className={active === s.id ? 'on' : ''}
          onClick={() => scrollToSection(s.id)}
          aria-label={s.label}
          aria-current={active === s.id}
        >
          <span className="rail-tip">{s.kicker} {s.label}</span>
        </button>
      ))}
    </aside>
  )
}
