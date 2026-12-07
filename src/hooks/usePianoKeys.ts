import { useEffect, useRef } from 'react'
import { useSynth } from '../state/SynthContext'

const KEYMAP: Record<string, number> = {
  a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16,
}

/**
 * Computer-keyboard piano. Only active while `enabled` is true (pointer over or
 * focus inside the owning panel) so it never steals keys from the rest of the page.
 * Z / X shift the octave.
 */
export function usePianoKeys(enabled: boolean, baseOctave = 4) {
  const { noteOn, noteOff } = useSynth()
  const oct = useRef(baseOctave)
  const down = useRef(new Map<string, number>())

  useEffect(() => {
    if (!enabled) return
    const isTyping = (t: EventTarget | null) => {
      const el = t as HTMLElement | null
      return !!el && (el.tagName === 'TEXTAREA' || el.isContentEditable || (el.tagName === 'INPUT' && (el as HTMLInputElement).type !== 'range'))
    }
    const onDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return
      const k = e.key.toLowerCase()
      if (k === 'z') { oct.current = Math.max(1, oct.current - 1); return }
      if (k === 'x') { oct.current = Math.min(7, oct.current + 1); return }
      const semi = KEYMAP[k]
      if (semi === undefined || down.current.has(k)) return
      const note = (oct.current + 1) * 12 + semi
      down.current.set(k, note)
      noteOn(note)
    }
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      const note = down.current.get(k)
      if (note === undefined) return
      down.current.delete(k)
      noteOff(note)
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      down.current.forEach((n) => noteOff(n))
      down.current.clear()
    }
  }, [enabled, noteOn, noteOff])
}
