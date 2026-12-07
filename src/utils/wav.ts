export interface WavInfo {
  container: string
  encoding: string
  channels: number
  sampleRate: number
  bitDepth: number
  durationSec: number
}

/** Parses a RIFF/WAVE header. Returns null when the data is not a WAV file. */
export function parseWavHeader(buf: ArrayBuffer): WavInfo | null {
  if (buf.byteLength < 44) return null
  const dv = new DataView(buf)
  const tag = (o: number) => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3))
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return null
  let offset = 12
  let fmt: { code: number; ch: number; sr: number; bits: number; byteRate: number } | null = null
  let dataSize = 0
  while (offset + 8 <= buf.byteLength) {
    const id = tag(offset)
    const size = dv.getUint32(offset + 4, true)
    if (id === 'fmt ') {
      fmt = {
        code: dv.getUint16(offset + 8, true),
        ch: dv.getUint16(offset + 10, true),
        sr: dv.getUint32(offset + 12, true),
        byteRate: dv.getUint32(offset + 16, true),
        bits: dv.getUint16(offset + 22, true),
      }
    } else if (id === 'data') {
      dataSize = Math.min(size, buf.byteLength - offset - 8)
      break
    }
    offset += 8 + size + (size % 2)
  }
  if (!fmt) return null
  const enc = fmt.code === 1 ? 'PCM' : fmt.code === 3 ? 'IEEE float' : fmt.code === 0xfffe ? 'Extensible' : `Code ${fmt.code}`
  return {
    container: 'WAV',
    encoding: enc,
    channels: fmt.ch,
    sampleRate: fmt.sr,
    bitDepth: fmt.bits,
    durationSec: fmt.byteRate > 0 ? dataSize / fmt.byteRate : 0,
  }
}
