import { useEffect, useRef } from 'react'
import { useSettings } from '../state/SettingsContext'

const INTERACTIVE = 'a, button, input, select, textarea, label, summary, [role="button"], [role="slider"], [role="radio"], [role="switch"], [data-cursor]'

/**
 * Minimal custom cursor: a dot plus a softly-following ring. The ring grows
 * over interactive elements and shows a short label (data-cursor="drag" etc).
 * Disabled on touch devices. All updates go straight to the DOM (no re-renders).
 */
export function Cursor() {
  const { isTouch, reducedMotion } = useSettings()
  const ring = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (isTouch) return
    document.body.classList.add('has-cursor')
    const r = ring.current!
    const d = dot.current!
    const l = label.current!
    let tx = -100, ty = -100, rx = -100, ry = -100, raf = 0
    let shown = false

    const loop = () => {
      const k = reducedMotion ? 1 : 0.18
      rx += (tx - rx) * k
      ry += (ty - ry) * k
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0)`
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      tx = e.clientX
      ty = e.clientY
      d.style.transform = `translate3d(${tx}px, ${ty}px, 0)`
      if (!shown) {
        shown = true
        rx = tx
        ry = ty
        document.body.classList.add('cursor-on')
      }
    }
    const over = (e: PointerEvent) => {
      const t = (e.target as Element | null)?.closest?.(INTERACTIVE) as HTMLElement | null
      if (t) {
        r.classList.add('is-hover')
        const txt = t.getAttribute('data-cursor')
        l.textContent = txt && txt !== 'true' ? txt : ''
        r.classList.toggle('has-label', !!l.textContent)
      } else {
        r.classList.remove('is-hover', 'has-label')
        l.textContent = ''
      }
    }
    const down = (e: PointerEvent) => {
      r.classList.add('is-down')
      if (e.pointerType === 'touch') return
      const p = document.createElement('div')
      p.className = 'cursor-pulse'
      p.style.left = `${e.clientX}px`
      p.style.top = `${e.clientY}px`
      document.body.appendChild(p)
      window.setTimeout(() => p.remove(), 700)
    }
    const up = () => r.classList.remove('is-down')
    const leave = () => document.body.classList.remove('cursor-on')
    const enter = () => shown && document.body.classList.add('cursor-on')

    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerover', over, { passive: true })
    window.addEventListener('pointerdown', down, { passive: true })
    window.addEventListener('pointerup', up, { passive: true })
    document.documentElement.addEventListener('mouseleave', leave)
    document.documentElement.addEventListener('mouseenter', enter)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.documentElement.removeEventListener('mouseleave', leave)
      document.documentElement.removeEventListener('mouseenter', enter)
      document.body.classList.remove('has-cursor', 'cursor-on')
    }
  }, [isTouch, reducedMotion])

  if (isTouch) return null
  return (
    <div className="cursor" aria-hidden>
      <div ref={ring} className="cursor-ring">
        <span ref={label} className="cursor-label" />
      </div>
      <div ref={dot} className="cursor-dot" />
    </div>
  )
}
