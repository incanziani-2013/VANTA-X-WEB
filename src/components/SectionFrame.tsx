import { Suspense, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { SectionMeta } from '../data/sections'
import { useExperience } from '../state/ExperienceContext'
import { useSettings } from '../state/SettingsContext'

gsap.registerPlugin(ScrollTrigger)

interface Props {
  meta: SectionMeta
  Body: LazyExoticComponent<ComponentType>
}

/**
 * Section shell: the header renders immediately (cheap), the heavy body is
 * lazy-loaded when the section approaches the viewport or when navigation
 * asks for it, so nothing blocks scrolling.
 */
export function SectionFrame({ meta, Body }: Props) {
  const ref = useRef<HTMLElement>(null)
  const [mounted, setMounted] = useState(false)
  const { fsMode, current } = useExperience()
  const { reducedMotion } = useSettings()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setMounted(true)
          io.disconnect()
        }
      },
      { rootMargin: '700px 0px' },
    )
    io.observe(el)
    const onForce = (ev: Event) => {
      const ids = (ev as CustomEvent<string[]>).detail
      if (ids.includes(meta.id)) setMounted(true)
    }
    window.addEventListener('vx:mount', onForce)
    return () => {
      io.disconnect()
      window.removeEventListener('vx:mount', onForce)
    }
  }, [meta.id])

  // Cinematic scroll reveal for everything marked data-reveal inside this section.
  useEffect(() => {
    const el = ref.current
    if (!el || !mounted || reducedMotion) return
    const raf = requestAnimationFrame(() => {
      const ctx = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>('[data-reveal]', el).forEach((item) => {
          gsap.from(item, {
            y: 46,
            opacity: 0,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: { trigger: item, start: 'top 90%', once: true },
          })
        })
        ScrollTrigger.refresh()
      }, el)
      ;(el as HTMLElement & { _ctx?: gsap.Context })._ctx = ctx
    })
    return () => {
      cancelAnimationFrame(raf)
      ;(el as HTMLElement & { _ctx?: gsap.Context })._ctx?.revert()
    }
  }, [mounted, reducedMotion])

  const cls = ['section', fsMode ? (current === meta.id ? 'is-active' : 'is-hidden') : ''].join(' ')
  return (
    <section ref={ref} id={meta.id} className={cls} aria-labelledby={`${meta.id}-title`}>
      <div className="section-inner">
        <header className="section-head" data-reveal>
          <span className="kicker">{meta.kicker} / {meta.label.toUpperCase()}</span>
          <h2 id={`${meta.id}-title`}>{meta.title}</h2>
          {meta.blurb && <p className="lede">{meta.blurb}</p>}
        </header>
        {mounted ? (
          <Suspense fallback={<div className="section-loading" aria-busy="true">Loading module…</div>}>
            <Body />
          </Suspense>
        ) : (
          <div className="section-loading" aria-hidden>…</div>
        )}
      </div>
    </section>
  )
}
