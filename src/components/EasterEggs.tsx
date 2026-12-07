import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { TOTAL_EGGS, unlockEgg, type EggDetail } from '../utils/eggs'
import { storageGetJSON, storageSet } from '../utils/storage'

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

/**
 * Hidden details. Konami code (inverts the palette), 7 quick clicks on the logo,
 * typing "vanta", double-clicking the hero sculpture, maxing all four synth macros,
 * and a quiet point in the footer. A discreet counter appears after the first one.
 */
export function EasterEggs() {
  const [toast, setToast] = useState<string | null>(null)
  const [found, setFound] = useState<string[]>(() => storageGetJSON<string[]>('vx-eggs', []))
  const foundRef = useRef(found)
  foundRef.current = found
  const timer = useRef<number>()

  useEffect(() => {
    console.log(
      '%cVANTA X%c\nBEYOND THE KNOWN.\nThere are %d small secrets on this page.',
      'font:700 22px monospace;letter-spacing:6px;color:#f2f2f3;background:#050506;padding:6px 10px',
      'font:12px monospace;color:#8b8d93',
      TOTAL_EGGS,
    )
    const onEgg = (e: Event) => {
      const { id, message } = (e as CustomEvent<EggDetail>).detail
      setToast(message)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setToast(null), 4200)
      if (!foundRef.current.includes(id)) {
        const next = [...foundRef.current, id]
        setFound(next)
        storageSet('vx-eggs', JSON.stringify(next))
      }
      if (id === 'konami') document.documentElement.classList.toggle('egg-invert')
      if (id === 'vanta') {
        document.body.classList.add('egg-glitch')
        window.setTimeout(() => document.body.classList.remove('egg-glitch'), 1400)
      }
      if (id === 'logo') {
        document.body.classList.add('egg-scan')
        window.setTimeout(() => document.body.classList.remove('egg-scan'), 2400)
      }
    }
    window.addEventListener('vx:egg', onEgg)

    let seq = 0
    let typed = ''
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
      if (seq === KONAMI.length) {
        seq = 0
        unlockEgg('konami', 'Hidden channel opened. Signal inverted — enter the code again to restore.')
      }
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return
      if (e.key.length === 1) {
        typed = (typed + k).slice(-5)
        if (typed === 'vanta') unlockEgg('vanta', 'V A N T A — signal acquired.')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('vx:egg', onEgg)
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(timer.current)
    }
  }, [])

  return (
    <>
      <AnimatePresence>
        {toast && (
          <motion.div
            className="egg-toast"
            role="status"
            initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 8 }}
          >
            <span className="mono">SIGNAL {found.length}/{TOTAL_EGGS}</span>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
      {found.length > 0 && !toast && <div className="egg-counter mono" aria-hidden>{found.length}/{TOTAL_EGGS}</div>}
    </>
  )
}
