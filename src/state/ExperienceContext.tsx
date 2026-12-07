import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import { SECTIONS } from '../data/sections'
import { useSettings } from './SettingsContext'

interface Exp {
  fsMode: boolean
  current: string
  index: number
  enter: () => void
  exit: () => void
  goTo: (index: number) => void
  next: () => void
  prev: () => void
  scrollToSection: (id: string) => void
}

const Ctx = createContext<Exp | null>(null)

export const forceMount = (ids: string[]) => window.dispatchEvent(new CustomEvent('vx:mount', { detail: ids }))

function nearestSection(): number {
  const mid = window.innerHeight * 0.4
  let best = 0
  SECTIONS.forEach((s, i) => {
    const el = document.getElementById(s.id)
    if (!el) return
    if (el.getBoundingClientRect().top <= mid) best = i
  })
  return best
}

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const { reducedMotion } = useSettings()
  const [fsMode, setFsMode] = useState(false)
  const [index, setIndex] = useState(0)
  const busy = useRef(false)
  const pending = useRef(0) // arrow presses received while a transition is running
  const fsRef = useRef(false)
  fsRef.current = fsMode
  const idxRef = useRef(0)
  idxRef.current = index

  const scrollToSection = useCallback((id: string) => {
    const i = SECTIONS.findIndex((s) => s.id === id)
    if (i < 0) return
    forceMount(SECTIONS.slice(0, i + 1).map((s) => s.id))
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' })
    go()
    // lazy bodies above the target may change layout once mounted; re-align.
    window.setTimeout(go, 500)
    window.setTimeout(go, 1400)
  }, [])

  const commit = useCallback((i: number) => {
    setIndex(i)
    forceMount([SECTIONS[i].id])
    requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      const el = document.getElementById(SECTIONS[i].id)
      el?.scrollTo({ top: 0 })
      const items = el?.querySelectorAll('[data-reveal]')
      if (items && items.length && !reducedMotion) {
        gsap.fromTo(items, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.06, ease: 'power3.out', overwrite: true })
      }
    })
  }, [reducedMotion])

  const goToRef = useRef<(i: number) => void>(() => {})
  const goTo = useCallback(
    (target: number) => {
      const i = Math.max(0, Math.min(SECTIONS.length - 1, target))
      if (i === idxRef.current) return
      if (busy.current) {
        pending.current += i > idxRef.current ? 1 : -1
        return
      }
      const curtain = document.querySelector<HTMLElement>('.fs-curtain')
      if (reducedMotion || !curtain) {
        commit(i)
        return
      }
      busy.current = true
      window.setTimeout(() => { if (busy.current) { busy.current = false; pending.current = 0 } }, 2600) // failsafe: never lock navigation
      const dir = i > idxRef.current ? 1 : -1
      const finish = () => {
        busy.current = false
        const d = pending.current
        pending.current = 0
        if (d !== 0) goToRef.current(idxRef.current + d)
      }
      const tl = gsap.timeline({ onComplete: finish })
      tl.set(curtain, { display: 'block', transformOrigin: dir > 0 ? 'bottom' : 'top', scaleY: 0 })
        .to(curtain, { scaleY: 1, duration: 0.45, ease: 'power3.inOut' })
        .add(() => commit(i))
        .set(curtain, { transformOrigin: dir > 0 ? 'top' : 'bottom' })
        .to(curtain, { scaleY: 0, duration: 0.6, ease: 'power3.inOut', delay: 0.08 })
        .set(curtain, { display: 'none' })
    },
    [commit, reducedMotion],
  )

  goToRef.current = goTo

  const enter = useCallback(() => {
    const i = nearestSection()
    setIndex(i)
    forceMount([SECTIONS[i].id])
    setFsMode(true)
    document.body.classList.add('fs-mode')
    window.scrollTo(0, 0)
    const el = document.documentElement
    if (el.requestFullscreen) el.requestFullscreen().catch(() => undefined)
  }, [])

  const exit = useCallback(() => {
    if (!fsRef.current) return
    const id = SECTIONS[idxRef.current].id
    setFsMode(false)
    document.body.classList.remove('fs-mode')
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined)
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' })
    })
  }, [])

  const next = useCallback(() => goTo(idxRef.current + 1), [goTo])
  const prev = useCallback(() => goTo(idxRef.current - 1), [goTo])

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && fsRef.current) exit()
    }
    const onKey = (e: KeyboardEvent) => {
      if (!fsRef.current) return
      if (e.key === 'Escape') {
        exit()
        return
      }
      const t = e.target as HTMLElement | null
      if (t && (t.closest('input, select, textarea, [role="slider"], [role="radio"], [role="tab"]') || t.isContentEditable)) return
      if (e.key === 'ArrowRight') { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const el = document.getElementById(SECTIONS[idxRef.current].id)
        if (el && el.scrollHeight <= el.clientHeight + 4) {
          e.preventDefault()
          e.key === 'ArrowDown' ? next() : prev()
        }
      }
    }
    document.addEventListener('fullscreenchange', onFs)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      window.removeEventListener('keydown', onKey)
    }
  }, [exit, next, prev])

  const value = useMemo<Exp>(
    () => ({ fsMode, current: SECTIONS[index].id, index, enter, exit, goTo, next, prev, scrollToSection }),
    [fsMode, index, enter, exit, goTo, next, prev, scrollToSection],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useExperience() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useExperience must be used inside ExperienceProvider')
  return c
}
