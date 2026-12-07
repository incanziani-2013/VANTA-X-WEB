import { Component, lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDown, Maximize2, Minus, Plus, RotateCcw } from 'lucide-react'
import { useInView } from '../hooks/useInView'
import { useSettings } from '../state/SettingsContext'
import { useExperience } from '../state/ExperienceContext'
import { heroStore, zoomBy } from '../three/heroStore'

gsap.registerPlugin(ScrollTrigger)
const HeroScene = lazy(() => import('../three/HeroScene'))

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <div className="hero-fallback" role="img" aria-label="Static VANTA X emblem (3D scene unavailable)">
        <svg viewBox="0 0 200 200" width="260" height="260"><path d="M30 40 L100 165 L170 40" fill="none" stroke="currentColor" strokeWidth="3" /><circle cx="100" cy="100" r="86" fill="none" stroke="currentColor" strokeWidth="0.6" opacity=".5" /></svg>
        <p className="mono dim">3D scene unavailable on this device — WebGL could not start.</p>
      </div>
    ) : (
      this.props.children
    )
  }
}

/** Throws on render so SceneBoundary shows the static fallback. */
function NoWebGL(): never {
  throw new Error('WebGL unavailable')
}

function webglOk() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const visible = useInView(stage)
  const { reducedMotion } = useSettings()
  const { enter, fsMode, current } = useExperience()
  const gl = useRef(webglOk()).current

  // Cinematic intro
  useEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      if (reducedMotion) return
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } })
      tl.from('.hero-letter', { yPercent: 120, opacity: 0, filter: 'blur(14px)', duration: 1.5, stagger: 0.09, delay: 0.25 })
        .from('.hero-sub', { opacity: 0, y: 18, letterSpacing: '0.9em', duration: 1.6 }, '-=0.9')
        .from('.hero-meta > *', { opacity: 0, y: 12, stagger: 0.12, duration: 0.9 }, '-=1')
        .from('.hero-tools, .hero-scroll', { opacity: 0, duration: 1 }, '-=0.6')
    }, el)
    return () => ctx.revert()
  }, [reducedMotion])

  // Scroll-linked animation
  useEffect(() => {
    const el = root.current
    if (!el) return
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        heroStore.scroll = self.progress
        heroStore.invalidate()
      },
    })
    const ctx = gsap.context(() => {
      if (reducedMotion) return
      gsap.to('.hero-copy', {
        yPercent: -22,
        opacity: 0,
        scale: 0.94,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: '55% top', scrub: true },
      })
      gsap.to('.hero-scroll', { opacity: 0, scrollTrigger: { trigger: el, start: 'top top', end: '12% top', scrub: true } })
    }, el)
    return () => {
      st.kill()
      ctx.revert()
      heroStore.scroll = 0
    }
  }, [reducedMotion])

  const resetView = () => {
    heroStore.rotX = 0.15
    heroStore.rotY = 0
    heroStore.velX = heroStore.velY = 0
    heroStore.zoom = 1
    heroStore.invalidate()
  }

  return (
    <section ref={root} id="hero" className={`hero ${fsMode ? (current === 'hero' ? 'is-active' : 'is-hidden') : ''}`} aria-label="VANTA X">
      <div ref={stage} className="hero-stage">
        {gl ? (
          <SceneBoundary>
            <Suspense fallback={<div className="hero-loading mono dim">Initialising scene…</div>}>
              <HeroScene visible={visible} />
            </Suspense>
          </SceneBoundary>
        ) : (
          <SceneBoundary><NoWebGL /></SceneBoundary>
        )}
        <div className="hero-vignette" aria-hidden />
        <div className="hero-copy">
          <p className="hero-kicker mono">VIRTUAL SYNTHESIZER · BY VANTA</p>
          <h1 ref={title} className="hero-title" aria-label="VANTA X">
            {'VANTA X'.split('').map((c, i) => (
              <span key={i} className="hero-letter-mask" aria-hidden>
                <span className="hero-letter">{c === ' ' ? ' ' : c}</span>
              </span>
            ))}
          </h1>
          <p className="hero-sub">BEYOND THE KNOWN.</p>
          <div className="hero-meta mono">
            <span>1.0.0 PRO</span>
            <span className="sep" />
            <span>COMING SOON</span>
          </div>
        </div>
        <div className="hero-tools" role="group" aria-label="3D view controls">
          <button onClick={() => zoomBy(0.25)} aria-label="Zoom in"><Plus size={15} /></button>
          <button onClick={() => zoomBy(-0.25)} aria-label="Zoom out"><Minus size={15} /></button>
          <button onClick={resetView} aria-label="Reset view"><RotateCcw size={14} /></button>
          <button onClick={enter} aria-label="Enter fullscreen experience" data-cursor="enter"><Maximize2 size={14} /></button>
          <span className="hero-tip mono">DRAG TO ROTATE · CTRL + SCROLL / PINCH TO ZOOM</span>
        </div>
        <div className="hero-scroll mono"><ArrowDown size={14} /> SCROLL</div>
      </div>
    </section>
  )
}
