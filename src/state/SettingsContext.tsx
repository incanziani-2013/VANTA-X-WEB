import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { storageGet, storageSet } from '../utils/storage'

export type Quality = 'high' | 'low'

interface Settings {
  reducedMotion: boolean
  setReducedMotion: (v: boolean) => void
  quality: Quality
  setQuality: (q: Quality) => void
  isTouch: boolean
}

const Ctx = createContext<Settings | null>(null)

function detectQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const small = window.innerWidth < 760
  const weak = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4
  return coarse || small || weak ? 'low' : 'high'
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [reducedMotion, setRM] = useState<boolean>(() => {
    const stored = storageGet('vx-rm')
    if (stored === '1') return true
    if (stored === '0') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const [quality, setQ] = useState<Quality>(() => {
    const stored = storageGet('vx-quality')
    return stored === 'low' || stored === 'high' ? stored : detectQuality()
  })
  const [isTouch, setTouch] = useState(() => window.matchMedia('(hover: none), (pointer: coarse)').matches)

  useEffect(() => {
    const mq = window.matchMedia('(hover: none), (pointer: coarse)')
    const on = () => setTouch(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('rm', reducedMotion)
  }, [reducedMotion])

  const setReducedMotion = useCallback((v: boolean) => {
    setRM(v)
    storageSet('vx-rm', v ? '1' : '0')
  }, [])
  const setQuality = useCallback((q: Quality) => {
    setQ(q)
    storageSet('vx-quality', q)
  }, [])

  const value = useMemo(
    () => ({ reducedMotion, setReducedMotion, quality, setQuality, isTouch }),
    [reducedMotion, setReducedMotion, quality, setQuality, isTouch],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSettings() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useSettings must be used inside SettingsProvider')
  return c
}
