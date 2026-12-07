export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
/** Normalised [0..1] -> value on a log scale between min and max. */
export const fromLog = (n: number, min: number, max: number) => min * Math.pow(max / min, clamp(n, 0, 1))
/** value -> normalised [0..1] on a log scale. */
export const toLog = (v: number, min: number, max: number) =>
  clamp(Math.log(clamp(v, min, max) / min) / Math.log(max / min), 0, 1)

/** Deterministic PRNG so visualisations stay stable between frames. */
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const midiToFreq = (n: number) => 440 * Math.pow(2, (n - 69) / 12)
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
export const noteName = (n: number) => `${NOTE_NAMES[((n % 12) + 12) % 12]}${Math.floor(n / 12) - 1}`
