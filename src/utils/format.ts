export const fmtTime = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}
export const fmtTimeMs = (s: number) => `${fmtTime(s)}.${Math.floor((s % 1) * 100).toString().padStart(2, '0')}`

export const fmtBytes = (b: number) => {
  if (b < 1024) return `${b} B`
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`
  return `${(b / 1024 / 1024).toFixed(2)} MB`
}

export const fmtHz = (f: number) => (f >= 1000 ? `${(f / 1000).toFixed(f >= 10000 ? 1 : 2)} kHz` : `${Math.round(f)} Hz`)
export const fmtMs = (s: number) => (s < 1 ? `${Math.round(s * 1000)} ms` : `${s.toFixed(2)} s`)
export const fmtPct = (v: number) => `${Math.round(v * 100)}%`
export const toDb = (v: number) => (v <= 1e-6 ? -120 : 20 * Math.log10(v))
export const fmtDb = (v: number) => (v <= -119 ? '-inf dB' : `${v.toFixed(1)} dB`)
