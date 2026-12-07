/**
 * Original demo material rendered locally in the browser with an
 * OfflineAudioContext. These are simple generated test signals — they are NOT
 * recordings of VANTA X.
 */
export type DemoKind = 'dry' | 'processed'

const SEQ = [45, 52, 57, 60, 64, 60, 57, 52, 43, 50, 55, 59, 62, 59, 55, 50] // A minor / G arpeggio (MIDI)
const mtof = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

export async function renderDemoBuffer(kind: DemoKind, seconds = 8): Promise<AudioBuffer> {
  const rate = 44100
  const ctx = new OfflineAudioContext(2, Math.floor(rate * seconds), rate)
  const out = ctx.createGain()
  out.gain.value = 0.6

  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = kind === 'dry' ? 2600 : 900
  filter.Q.value = kind === 'dry' ? 0.7 : 12
  filter.connect(out)

  if (kind === 'processed') {
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.5
    const lg = ctx.createGain()
    lg.gain.value = 2400
    lfo.connect(lg)
    lg.connect(filter.frequency)
    lfo.start()

    const shaper = ctx.createWaveShaper()
    const c = new Float32Array(512)
    for (let i = 0; i < 512; i++) c[i] = Math.tanh(((i / 511) * 2 - 1) * 2.4)
    shaper.curve = c
    out.disconnect()
    out.connect(shaper)
    const dly = ctx.createDelay(1)
    dly.delayTime.value = 0.1875
    const fb = ctx.createGain()
    fb.gain.value = 0.45
    dly.connect(fb)
    fb.connect(dly)
    const wet = ctx.createGain()
    wet.gain.value = 0.5
    shaper.connect(ctx.destination)
    shaper.connect(dly)
    dly.connect(wet)
    wet.connect(ctx.destination)
  } else {
    out.connect(ctx.destination)
  }

  const step = 0.25
  const total = Math.floor(seconds / step)
  for (let i = 0; i < total; i++) {
    const t = i * step
    const f = mtof(SEQ[i % SEQ.length])
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = f
    const o2 = ctx.createOscillator()
    o2.type = 'sawtooth'
    o2.frequency.value = f
    o2.detune.value = kind === 'processed' ? 9 : 0
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.35, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0008, t + step * 0.95)
    o.connect(g)
    o2.connect(g)
    g.connect(filter)
    o.start(t)
    o2.start(t)
    o.stop(t + step)
    o2.stop(t + step)
  }
  return ctx.startRendering()
}
