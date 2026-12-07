import { lazy } from 'react'
import { SettingsProvider } from './state/SettingsContext'
import { SynthProvider } from './state/SynthContext'
import { ExperienceProvider } from './state/ExperienceContext'
import { SECTIONS } from './data/sections'
import { SectionFrame } from './components/SectionFrame'
import { Hero } from './pages/Hero'
import { Nav } from './components/Nav'
import { SectionRail } from './components/SectionRail'
import { Cursor } from './components/Cursor'
import { FullscreenUI } from './components/FullscreenUI'
import { EasterEggs } from './components/EasterEggs'
import { Footer } from './components/Footer'

const BODIES = {
  what: lazy(() => import('./pages/WhatIs')),
  lab: lazy(() => import('./pages/Lab')),
  engines: lazy(() => import('./pages/Engines')),
  synth: lazy(() => import('./pages/SynthUI')),
  visualizer: lazy(() => import('./pages/Visualizer')),
  soundlab: lazy(() => import('./pages/SoundLab')),
  ab: lazy(() => import('./pages/BeforeAfter')),
  architecture: lazy(() => import('./pages/Architecture')),
  presets: lazy(() => import('./pages/Presets')),
  timeline: lazy(() => import('./pages/Timeline')),
  features: lazy(() => import('./pages/Features')),
  gallery: lazy(() => import('./pages/Gallery')),
  platforms: lazy(() => import('./pages/Platforms')),
  soon: lazy(() => import('./pages/ComingSoon')),
} as const

export default function App() {
  return (
    <SettingsProvider>
      <SynthProvider>
        <ExperienceProvider>
          <div className="grain" aria-hidden />
          <Cursor />
          <Nav />
          <SectionRail />
          <main>
            <Hero />
            {SECTIONS.filter((s) => s.id !== 'hero').map((s) => (
              <SectionFrame key={s.id} meta={s} Body={BODIES[s.id as keyof typeof BODIES]} />
            ))}
          </main>
          <Footer />
          <FullscreenUI />
          <EasterEggs />
        </ExperienceProvider>
      </SynthProvider>
    </SettingsProvider>
  )
}
