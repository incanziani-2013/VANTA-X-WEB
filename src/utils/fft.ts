/** In-place radix-2 FFT. re/im lengths must be a power of two. */
export function fft(re: Float32Array, im: Float32Array) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr
      const ti = im[i]; im[i] = im[j]; im[j] = ti
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < len / 2; k++) {
        const a = i + k
        const b = a + len / 2
        const xr = re[b] * cr - im[b] * ci
        const xi = re[b] * ci + im[b] * cr
        re[b] = re[a] - xr
        im[b] = im[a] - xi
        re[a] += xr
        im[a] += xi
        const ncr = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = ncr
      }
    }
  }
}

/**
 * Average magnitude spectrum (linear 0..1-ish) of an AudioBuffer, mono mix,
 * Hann-windowed frames. Returns `size/2` bins.
 */
export function averageSpectrum(buffer: AudioBuffer, size = 4096, maxFrames = 48): Float32Array {
  const ch0 = buffer.getChannelData(0)
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null
  const len = buffer.length
  const bins = size / 2
  const acc = new Float32Array(bins)
  const win = new Float32Array(size)
  for (let i = 0; i < size; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1))
  const frames = Math.max(1, Math.min(maxFrames, Math.floor(len / size)))
  const hop = frames > 1 ? Math.floor((len - size) / (frames - 1)) : 0
  const re = new Float32Array(size)
  const im = new Float32Array(size)
  for (let f = 0; f < frames; f++) {
    const start = f * hop
    for (let i = 0; i < size; i++) {
      const idx = start + i
      const s = idx < len ? (ch1 ? (ch0[idx] + ch1[idx]) * 0.5 : ch0[idx]) : 0
      re[i] = s * win[i]
      im[i] = 0
    }
    fft(re, im)
    for (let k = 0; k < bins; k++) acc[k] += Math.sqrt(re[k] * re[k] + im[k] * im[k]) / (size / 4)
  }
  for (let k = 0; k < bins; k++) acc[k] /= frames
  return acc
}

/** Spectral centroid in Hz from an averaged spectrum. */
export function spectralCentroid(spec: Float32Array, sampleRate: number): number {
  let num = 0
  let den = 0
  const binHz = sampleRate / 2 / spec.length
  for (let k = 1; k < spec.length; k++) {
    num += k * binHz * spec[k]
    den += spec[k]
  }
  return den > 0 ? num / den : 0
}
