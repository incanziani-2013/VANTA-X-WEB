export interface SectionMeta {
  id: string
  label: string
  kicker: string
  title: string
  blurb?: string
}

/** Order here = order on the page and in the Fullscreen Experience. */
export const SECTIONS: SectionMeta[] = [
  { id: 'hero', label: 'VANTA X', kicker: '00', title: 'VANTA X' },
  { id: 'what', label: 'What is VANTA X?', kicker: '01', title: 'What is VANTA X?', blurb: 'A professional virtual synthesizer developed by VANTA.' },
  { id: 'lab', label: 'Experience Lab', kicker: '02', title: 'Interactive Experience Lab', blurb: 'Touch the parameters. Watch the sound shape change. A standalone web simulation.' },
  { id: 'engines', label: 'Engine Explorer', kicker: '03', title: 'Engine Explorer', blurb: 'Five synthesis engines. Select one and the whole interface follows.' },
  { id: 'synth', label: 'Virtual Synth', kicker: '04', title: 'Virtual Synth Interface', blurb: 'A web demo inspired by VANTA X — not the plugin itself.' },
  { id: 'visualizer', label: 'Audio Visualizer', kicker: '05', title: 'Audio Reactive Visualizer', blurb: 'Load your own WAV or MP3. Everything is analysed live, locally.' },
  { id: 'soundlab', label: 'Sound Lab', kicker: '06', title: 'Sound Lab', blurb: 'Import WAV files, inspect and compare them. Nothing is uploaded.' },
  { id: 'ab', label: 'Before / After', kicker: '07', title: 'Before / After', blurb: 'Switch, blend and compare two audio sources.' },
  { id: 'architecture', label: 'Architecture', kicker: '08', title: 'Interactive Architecture', blurb: 'A conceptual signal-flow map. Select a module to trace its connections.' },
  { id: 'presets', label: 'Preset Browser', kicker: '09', title: 'Preset Browser Demo', blurb: 'Search, filter, sort and favourite. Sample content only.' },
  { id: 'timeline', label: 'Timeline', kicker: '10', title: 'Development Timeline', blurb: 'Stages of development. Placeholder content until real data is provided.' },
  { id: 'features', label: 'Features', kicker: '11', title: 'Product Features', blurb: 'The technical building blocks of VANTA X.' },
  { id: 'gallery', label: 'Gallery', kicker: '12', title: 'Screenshot Gallery', blurb: 'Captures of VANTA X.' },
  { id: 'platforms', label: 'Platforms', kicker: '13', title: 'Platforms', blurb: 'Announced compatibility.' },
  { id: 'soon', label: 'Coming Soon', kicker: '14', title: 'Coming Soon', blurb: 'Beyond the known.' },
]

export const sectionIndex = (id: string) => SECTIONS.findIndex((s) => s.id === id)
