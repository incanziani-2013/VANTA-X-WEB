/**
 * Pure model of the *web demo* synthesizer: parameter types, defaults, macro
 * resolution and the maths used by every visualisation (waveform, spectrum,
 * filter curve). Nothing here touches the Web Audio API, so the same functions
 * drive both the drawings and the audio engine.
 *
 * This is an independent browser simulation. It is NOT the VANTA X VST plugin.
 */
import { clamp, lerp, mulberry32 } from '../utils/math'

export type EngineId = 'va' | 'wavetable' | 'fm' | 'granular' | 'additive'
export type FilterType = 'lp' | 'hp' | 'bp'
export type LfoShape = 'sine' | 'triangle' | 'square' | 'saw'
export type LfoTarget = 'cutoff' | 'pitch' | 'amp'

export interface SynthParams {
  engine: EngineId
  osc: { octave: number; detune: number; level: number }
  va: { shape: number; pulse: number; sub: number; unison: number }
  wavetable: { position: number; warp: number }
  fm: { ratio: number; index: number; modDetune: number }
  granular: { size: number; density: number; spread: number; jitter: number }
  additive: { harmonics: number; tilt: number; oddEven: number }
  filter: { type: FilterType; cutoff: number; res: number; drive: number }
  env: { a: number; d: number; s: number; r: number }
  lfo: { shape: LfoShape; rate: number; depth: number; target: LfoTarget }
  fx: { delay: number; delayTime: number; reverb: number; drive: number }
  macros: [number, number, number, number]
  master: number
}

export const MACRO_NAMES = ['BRIGHT', 'MORPH', 'SPACE', 'MOTION'] as const
export const MACRO_HINTS = [
  'Opens the filter cutoff (up to +3 octaves).',
  'Pushes the active engine\'s main parameter.',
  'Adds delay and reverb send.',
  'Raises LFO depth.',
] as const

export const DEFAULT_PARAMS: SynthParams = {
  engine: 'va',
  osc: { octave: 0, detune: 12, level: 0.8 },
  va: { shape: 0.66, pulse: 0.5, sub: 0.2, unison: 3 },
  wavetable: { position: 0.3, warp: 0.2 },
  fm: { ratio: 2, index: 2.5, modDetune: 0 },
  granular: { size: 80, density: 22, spread: 0.25, jitter: 0.3 },
  additive: { harmonics: 24, tilt: 1, oddEven: 0 },
  filter: { type: 'lp', cutoff: 2400, res: 0.25, drive: 0.1 },
  env: { a: 0.01, d: 0.35, s: 0.6, r: 0.6 },
  lfo: { shape: 'sine', rate: 4, depth: 0.3, target: 'cutoff' },
  fx: { delay: 0.15, delayTime: 0.32, reverb: 0.2, drive: 0 },
  macros: [0, 0, 0, 0],
  master: 0.7,
}

export function cloneParams(p: SynthParams): SynthParams {
  return JSON.parse(JSON.stringify(p)) as SynthParams
}

/** Applies the four macros to a parameter set (returns a new object). */
export function resolveParams(p: SynthParams): SynthParams {
  const r = cloneParams(p)
  const [m1, m2, m3, m4] = p.macros
  r.filter.cutoff = clamp(p.filter.cutoff * Math.pow(2, m1 * 3), 20, 20000)
  switch (p.engine) {
    case 'va': r.va.shape = p.va.shape + m2 * (1 - p.va.shape); break
    case 'wavetable': r.wavetable.position = p.wavetable.position + m2 * (1 - p.wavetable.position); break
    case 'fm': r.fm.index = p.fm.index + m2 * (10 - p.fm.index) * 0.6; break
    case 'granular': r.granular.density = p.granular.density + m2 * (60 - p.granular.density) * 0.5; break
    case 'additive': r.additive.tilt = p.additive.tilt * (1 - m2 * 0.8); break
  }
  r.fx.reverb = clamp(p.fx.reverb + m3 * 0.6, 0, 1)
  r.fx.delay = clamp(p.fx.delay + m3 * 0.4, 0, 1)
  r.lfo.depth = clamp(p.lfo.depth + m4 * (1 - p.lfo.depth), 0, 1)
  return r
}

export const MAX_HARMONICS = 64

// ---------------------------------------------------------------------------
// Harmonic content
// ---------------------------------------------------------------------------
const sineAmps = (): Float32Array => {
  const a = new Float32Array(MAX_HARMONICS + 1)
  a[1] = 1
  return a
}
const triAmps = (): Float32Array => {
  const a = new Float32Array(MAX_HARMONICS + 1)
  for (let k = 1; k <= MAX_HARMONICS; k += 2) a[k] = 1 / (k * k) * (((k - 1) / 2) % 2 === 0 ? 1 : 1)
  return a
}
const sawAmps = (): Float32Array => {
  const a = new Float32Array(MAX_HARMONICS + 1)
  for (let k = 1; k <= MAX_HARMONICS; k++) a[k] = 1 / k
  return a
}
const pulseAmps = (pw: number): Float32Array => {
  const a = new Float32Array(MAX_HARMONICS + 1)
  for (let k = 1; k <= MAX_HARMONICS; k++) a[k] = Math.abs(Math.sin(k * Math.PI * pw)) / k * 1.1
  return a
}
const formantAmps = (): Float32Array => {
  const a = new Float32Array(MAX_HARMONICS + 1)
  for (let k = 1; k <= MAX_HARMONICS; k++) {
    a[k] = 0.6 / k + 0.9 * Math.exp(-Math.pow((k - 5) / 1.6, 2)) + 0.6 * Math.exp(-Math.pow((k - 11) / 2, 2))
  }
  return a
}
const mixAmps = (x: Float32Array, y: Float32Array, t: number) => {
  const o = new Float32Array(MAX_HARMONICS + 1)
  for (let k = 0; k <= MAX_HARMONICS; k++) o[k] = lerp(x[k], y[k], t)
  return o
}
const normalise = (a: Float32Array) => {
  let sum = 0
  for (let k = 1; k <= MAX_HARMONICS; k++) sum += Math.abs(a[k])
  const g = sum > 0 ? 1 / Math.max(1, sum * 0.55) : 1
  for (let k = 1; k <= MAX_HARMONICS; k++) a[k] *= g
  return a
}

export const WAVETABLE_NAMES = ['SINE', 'SAW', 'FORMANT', 'THIN PULSE'] as const
export function wavetableFrame(position: number, warp: number): Float32Array {
  const tables = [sineAmps(), sawAmps(), formantAmps(), pulseAmps(0.15)]
  const s = clamp(position, 0, 1) * (tables.length - 1)
  const i = Math.min(tables.length - 2, Math.floor(s))
  const a = mixAmps(tables[i], tables[i + 1], s - i)
  for (let k = 1; k <= MAX_HARMONICS; k++) a[k] = Math.max(0, a[k] * (1 + warp * 0.8 * Math.sin(k * 0.7)))
  return normalise(a)
}

/** Harmonic amplitudes (index = harmonic number) for harmonic-series engines. */
export function harmonicAmps(p: SynthParams): Float32Array {
  switch (p.engine) {
    case 'va': {
      const tables = [sineAmps(), triAmps(), sawAmps(), pulseAmps(p.va.pulse)]
      const s = clamp(p.va.shape, 0, 1) * 3
      const i = Math.min(2, Math.floor(s))
      return normalise(mixAmps(tables[i], tables[i + 1], s - i))
    }
    case 'wavetable':
      return wavetableFrame(p.wavetable.position, p.wavetable.warp)
    case 'additive': {
      const a = new Float32Array(MAX_HARMONICS + 1)
      const n = Math.round(p.additive.harmonics)
      for (let k = 1; k <= n; k++) {
        const even = k % 2 === 0
        a[k] = Math.pow(k, -p.additive.tilt) * (even ? 1 - p.additive.oddEven : 1)
      }
      return normalise(a)
    }
    default:
      return sawAmps()
  }
}

// ---------------------------------------------------------------------------
// FM spectrum (Bessel sidebands)
// ---------------------------------------------------------------------------
function besselJ(n: number, x: number): number {
  const an = Math.abs(n)
  let term = Math.pow(x / 2, an)
  for (let i = 2; i <= an; i++) term /= i
  let sum = term
  for (let m = 1; m < 40; m++) {
    term *= -((x / 2) * (x / 2)) / (m * (m + an))
    sum += term
    if (Math.abs(term) < 1e-9) break
  }
  return n < 0 && an % 2 === 1 ? -sum : sum
}

export interface Partial { ratio: number; amp: number }

interface Grain { centre: number; width: number; mult: number; amp: number }
export function grainCloud(p: SynthParams, seed = 7): Grain[] {
  const rnd = mulberry32(seed)
  const g = p.granular
  const n = Math.round(clamp(g.density * 0.45, 3, 28))
  const out: Grain[] = []
  for (let i = 0; i < n; i++) {
    const widthBase = clamp(g.size / 300, 0.03, 1) * 0.35
    out.push({
      centre: (i + 0.5 + (rnd() - 0.5) * g.jitter * 1.6) / n,
      width: widthBase * (0.6 + rnd() * 0.8),
      mult: Math.pow(2, (rnd() * 2 - 1) * g.spread * 1.5),
      amp: 0.5 + rnd() * 0.5,
    })
  }
  return out
}

/** Partials (frequency ratio vs. the played pitch, linear amplitude). */
export function getSpectrum(p: SynthParams): Partial[] {
  const out: Partial[] = []
  if (p.engine === 'fm') {
    const I = p.fm.index
    const r = p.fm.ratio
    for (let n = -12; n <= 12; n++) {
      const f = Math.abs(1 + n * r)
      const a = Math.abs(besselJ(n, I))
      if (a > 0.015 && f > 0.01) out.push({ ratio: f, amp: a })
    }
    return out
  }
  if (p.engine === 'granular') {
    for (const g of grainCloud(p)) {
      for (let h = 1; h <= 5; h++) out.push({ ratio: h * g.mult, amp: (g.amp / h) * clamp(g.width * 3, 0.15, 1) })
    }
    return out
  }
  const amps = harmonicAmps(p)
  for (let k = 1; k <= MAX_HARMONICS; k++) if (amps[k] > 0.002) out.push({ ratio: k, amp: amps[k] })
  return out
}

/** One normalised cycle (-1..1) of the current engine. */
export function renderCycle(p: SynthParams, n = 256, phaseShift = 0): Float32Array {
  const out = new Float32Array(n)
  if (p.engine === 'fm') {
    for (let i = 0; i < n; i++) {
      const t = i / n + phaseShift
      out[i] = Math.sin(2 * Math.PI * t + p.fm.index * Math.sin(2 * Math.PI * p.fm.ratio * t))
    }
  } else if (p.engine === 'granular') {
    const grains = grainCloud(p)
    for (const g of grains) {
      for (let i = 0; i < n; i++) {
        const t = ((i / n + phaseShift) % 1 + 1) % 1
        let d = Math.abs(t - g.centre)
        d = Math.min(d, 1 - d)
        const env = Math.exp(-Math.pow(d / Math.max(0.01, g.width * 0.5), 2))
        if (env < 0.001) continue
        out[i] += env * g.amp * Math.sin(2 * Math.PI * (t * 6 * g.mult))
      }
    }
  } else {
    const a = harmonicAmps(p)
    for (let k = 1; k <= MAX_HARMONICS; k++) {
      if (a[k] === 0) continue
      for (let i = 0; i < n; i++) out[i] += a[k] * Math.sin(2 * Math.PI * k * (i / n + phaseShift))
    }
  }
  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]))
  if (peak > 0) for (let i = 0; i < n; i++) out[i] /= peak
  return out
}

// ---------------------------------------------------------------------------
// Filter
// ---------------------------------------------------------------------------
export function filterQ(f: SynthParams['filter']) {
  if (f.type === 'bp') {
    const lin = 0.6 + f.res * f.res * 14
    return { db: 0, lin }
  }
  const db = f.res * 22
  return { db, lin: Math.pow(10, db / 20) }
}

/** Magnitude (linear) of the 2-pole filter at `hz`. */
export function filterMagnitude(f: SynthParams['filter'], hz: number): number {
  const x = hz / f.cutoff
  const q = filterQ(f).lin
  const den = Math.sqrt(Math.pow(1 - x * x, 2) + Math.pow(x / q, 2))
  if (den === 0) return 1
  switch (f.type) {
    case 'lp': return 1 / den
    case 'hp': return (x * x) / den
    case 'bp': return x / q / den
  }
}

export function lfoValue(shape: LfoShape, phase: number): number {
  const t = ((phase % 1) + 1) % 1
  switch (shape) {
    case 'sine': return Math.sin(2 * Math.PI * t)
    case 'triangle': return 1 - 4 * Math.abs(t - 0.5)
    case 'square': return t < 0.5 ? 1 : -1
    case 'saw': return 2 * t - 1
  }
}

export function randomiseParams(base: SynthParams): SynthParams {
  const r = cloneParams(base)
  const rnd = Math.random
  const engines: EngineId[] = ['va', 'wavetable', 'fm', 'granular', 'additive']
  r.engine = engines[Math.floor(rnd() * engines.length)]
  r.va = { shape: rnd(), pulse: 0.1 + rnd() * 0.4, sub: rnd() * 0.6, unison: 1 + Math.floor(rnd() * 6) }
  r.wavetable = { position: rnd(), warp: rnd() }
  r.fm = { ratio: Math.round((0.5 + rnd() * 7) * 2) / 2, index: rnd() * 7, modDetune: rnd() * 15 }
  r.granular = { size: 20 + rnd() * 200, density: 6 + rnd() * 40, spread: rnd() * 0.7, jitter: rnd() }
  r.additive = { harmonics: 4 + Math.floor(rnd() * 40), tilt: 0.3 + rnd() * 1.8, oddEven: rnd() < 0.3 ? rnd() : 0 }
  r.filter.cutoff = Math.round(300 * Math.pow(40, rnd()))
  r.filter.res = rnd() * 0.7
  r.lfo.rate = 0.3 + rnd() * 9
  r.lfo.depth = rnd() * 0.7
  r.env = { a: 0.005 + rnd() * 0.5, d: 0.1 + rnd(), s: rnd(), r: 0.2 + rnd() * 1.5 }
  return r
}
