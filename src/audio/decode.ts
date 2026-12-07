import { getAudioContext } from './context'
import { parseWavHeader, type WavInfo } from '../utils/wav'
import { toDb } from '../utils/format'

export interface LoadedAudio {
  name: string
  size: number
  mime: string
  buffer: AudioBuffer
  wav: WavInfo | null
  peakDb: number
  rmsDb: number
  peaks: Float32Array
}

/** Min/max pairs per column for waveform drawing. */
export function computePeaks(buffer: AudioBuffer, columns = 1200): Float32Array {
  const out = new Float32Array(columns * 2)
  const ch = buffer.numberOfChannels
  const len = buffer.length
  const step = len / columns
  const data: Float32Array[] = []
  for (let c = 0; c < ch; c++) data.push(buffer.getChannelData(c))
  for (let i = 0; i < columns; i++) {
    const s = Math.floor(i * step)
    const e = Math.min(len, Math.max(s + 1, Math.floor((i + 1) * step)))
    let mn = 1
    let mx = -1
    const stride = Math.max(1, Math.floor((e - s) / 64))
    for (let j = s; j < e; j += stride) {
      let v = 0
      for (let c = 0; c < ch; c++) v += data[c][j]
      v /= ch
      if (v < mn) mn = v
      if (v > mx) mx = v
    }
    out[i * 2] = mn
    out[i * 2 + 1] = mx
  }
  return out
}

export function analyseBuffer(buffer: AudioBuffer) {
  let peak = 0
  let sum = 0
  let count = 0
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c)
    for (let i = 0; i < d.length; i++) {
      const a = Math.abs(d[i])
      if (a > peak) peak = a
      sum += d[i] * d[i]
    }
    count += d.length
  }
  return { peakDb: toDb(peak), rmsDb: toDb(Math.sqrt(sum / Math.max(1, count))) }
}

export async function loadAudioFile(file: File): Promise<LoadedAudio> {
  const arr = await file.arrayBuffer()
  const wav = parseWavHeader(arr)
  const ctx = getAudioContext()
  // decodeAudioData detaches the buffer in some browsers, so hand it a copy.
  const buffer = await ctx.decodeAudioData(arr.slice(0))
  const { peakDb, rmsDb } = analyseBuffer(buffer)
  return {
    name: file.name,
    size: file.size,
    mime: file.type || 'unknown',
    buffer,
    wav,
    peakDb,
    rmsDb,
    peaks: computePeaks(buffer),
  }
}

export function bufferToLoaded(name: string, buffer: AudioBuffer, mime = 'generated'): LoadedAudio {
  const { peakDb, rmsDb } = analyseBuffer(buffer)
  return {
    name,
    size: buffer.length * buffer.numberOfChannels * 4,
    mime,
    buffer,
    wav: null,
    peakDb,
    rmsDb,
    peaks: computePeaks(buffer),
  }
}
