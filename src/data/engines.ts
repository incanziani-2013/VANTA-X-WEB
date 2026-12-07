import type { EngineId, SynthParams } from '../audio/synthModel'
import { fmtHz, fmtMs, fmtPct } from '../utils/format'

export interface ParamSpec {
  label: string
  section: 'va' | 'wavetable' | 'fm' | 'granular' | 'additive'
  key: string
  min: number
  max: number
  step?: number
  fmt: (v: number) => string
  def: number
}

export interface EngineInfo {
  id: EngineId
  index: string
  name: string
  tagline: string
  description: string
  details: string[]
  params: ParamSpec[]
}

const wavePos = (v: number) => ['SINE', 'TRI', 'SAW', 'SQR'][Math.min(3, Math.round(v * 3))]

export const ENGINES: EngineInfo[] = [
  {
    id: 'va',
    index: '01',
    name: 'VIRTUAL ANALOG',
    tagline: 'Subtractive oscillators, modelled.',
    description:
      'Analog-style oscillators generate harmonically rich waveforms — sine, triangle, sawtooth and pulse — that a filter then sculpts. Detuned unison voices and a sub oscillator thicken the result.',
    details: [
      'Waveform morph: sine → triangle → saw → square/pulse.',
      'Saw partials fall off as 1/n; a square keeps only odd harmonics.',
      'Unison stacks detuned copies to create chorus-like width.',
    ],
    params: [
      { label: 'SHAPE', section: 'va', key: 'shape', min: 0, max: 1, fmt: wavePos, def: 0.66 },
      { label: 'PULSE', section: 'va', key: 'pulse', min: 0.05, max: 0.5, fmt: (v) => `${Math.round(v * 100)}%`, def: 0.5 },
      { label: 'SUB', section: 'va', key: 'sub', min: 0, max: 1, fmt: fmtPct, def: 0.2 },
      { label: 'UNISON', section: 'va', key: 'unison', min: 1, max: 7, step: 1, fmt: (v) => `${Math.round(v)}x`, def: 3 },
    ],
  },
  {
    id: 'wavetable',
    index: '02',
    name: 'WAVETABLE',
    tagline: 'Morph through single-cycle waveforms.',
    description:
      'A wavetable engine stores many single-cycle waveforms and scans between them. Sweeping the position morphs the spectrum smoothly; warping bends the harmonic balance for animated, evolving timbres.',
    details: [
      'Position interpolates between neighbouring frames of the table.',
      'Warp reshapes harmonic amplitudes for comb-like colouring.',
      'Modulating position with an LFO or envelope creates movement.',
    ],
    params: [
      { label: 'POSITION', section: 'wavetable', key: 'position', min: 0, max: 1, fmt: fmtPct, def: 0.3 },
      { label: 'WARP', section: 'wavetable', key: 'warp', min: 0, max: 1, fmt: fmtPct, def: 0.2 },
    ],
  },
  {
    id: 'fm',
    index: '03',
    name: 'FM',
    tagline: 'Frequency modulation sidebands.',
    description:
      'In FM synthesis a modulator oscillator varies the frequency of a carrier. The frequency ratio decides which sidebands appear and where; the modulation index decides how strong they are (Bessel functions of the first kind).',
    details: [
      'Integer ratios give harmonic spectra; fractional ratios give bell-like inharmonic tones.',
      'Higher index → more and louder sidebands → brighter timbre.',
      'Detuning the modulator adds slow beating and movement.',
    ],
    params: [
      { label: 'RATIO', section: 'fm', key: 'ratio', min: 0.5, max: 8, step: 0.5, fmt: (v) => `${v.toFixed(1)}:1`, def: 2 },
      { label: 'INDEX', section: 'fm', key: 'index', min: 0, max: 10, fmt: (v) => v.toFixed(1), def: 2.5 },
      { label: 'MOD DETUNE', section: 'fm', key: 'modDetune', min: 0, max: 30, fmt: (v) => `${v.toFixed(0)} ct`, def: 0 },
    ],
  },
  {
    id: 'granular',
    index: '04',
    name: 'GRANULAR',
    tagline: 'Sound as a cloud of grains.',
    description:
      'Granular synthesis builds sound from many very short, windowed fragments called grains. Density, grain size, pitch spread and timing jitter shape the texture — from smooth clouds to rhythmic, stuttering particles.',
    details: [
      'Typical grain lengths are tens of milliseconds.',
      'High density blends grains into a continuous tone.',
      'Pitch spread and jitter scatter grains for shimmering clouds.',
    ],
    params: [
      { label: 'SIZE', section: 'granular', key: 'size', min: 10, max: 300, fmt: (v) => fmtMs(v / 1000), def: 80 },
      { label: 'DENSITY', section: 'granular', key: 'density', min: 2, max: 60, fmt: (v) => `${v.toFixed(0)}/s`, def: 22 },
      { label: 'SPREAD', section: 'granular', key: 'spread', min: 0, max: 1, fmt: fmtPct, def: 0.25 },
      { label: 'JITTER', section: 'granular', key: 'jitter', min: 0, max: 1, fmt: fmtPct, def: 0.3 },
    ],
  },
  {
    id: 'additive',
    index: '05',
    name: 'ADDITIVE',
    tagline: 'Build timbre one partial at a time.',
    description:
      'Additive synthesis constructs a sound by summing sine-wave partials. Controlling the number of harmonics, the spectral tilt and the odd/even balance gives precise control over the timbre.',
    details: [
      'Tilt sets how quickly higher partials fall away.',
      'Removing even partials produces hollow, clarinet-like tones.',
      'Every harmonic is individually shaped, so spectra are exact.',
    ],
    params: [
      { label: 'HARMONICS', section: 'additive', key: 'harmonics', min: 1, max: 64, step: 1, fmt: (v) => `${Math.round(v)}`, def: 24 },
      { label: 'TILT', section: 'additive', key: 'tilt', min: 0, max: 2.5, fmt: (v) => v.toFixed(2), def: 1 },
      { label: 'ODD/EVEN', section: 'additive', key: 'oddEven', min: 0, max: 1, fmt: fmtPct, def: 0 },
    ],
  },
]

export const engineById = (id: EngineId) => ENGINES.find((e) => e.id === id)!

export const getParam = (p: SynthParams, spec: ParamSpec) => (p[spec.section] as unknown as Record<string, number>)[spec.key]

export const CUTOFF_FMT = fmtHz
