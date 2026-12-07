/**
 * Web Audio implementation of the *demo* synthesizer used by the Experience Lab,
 * Engine Explorer and Virtual Synth Interface. Independent browser simulation —
 * not the VANTA X plugin and not connected to it in any way.
 */
import { getAudioContext, resumeAudio } from './context'
import { harmonicAmps, MAX_HARMONICS, type SynthParams, DEFAULT_PARAMS, filterQ } from './synthModel'
import { midiToFreq, clamp } from '../utils/math'

interface Voice {
  note: number
  env: GainNode
  nodes: AudioNode[]
  oscs: OscillatorNode[]
  timer: number | null
  releasing: boolean
}

const MAX_VOICES = 12

function makeWave(ctx: AudioContext, amps: Float32Array): PeriodicWave {
  const real = new Float32Array(MAX_HARMONICS + 1)
  const imag = new Float32Array(MAX_HARMONICS + 1)
  for (let k = 1; k <= MAX_HARMONICS; k++) imag[k] = amps[k]
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false })
}

export class DemoSynth {
  private ctx: AudioContext
  private bus: GainNode
  private filter: BiquadFilterNode
  private drive: WaveShaperNode
  private preGain: GainNode
  private postGain: GainNode
  private tremolo: GainNode
  private master: GainNode
  private delay: DelayNode
  private delaySend: GainNode
  private delayFb: GainNode
  private reverb: ConvolverNode
  private reverbSend: GainNode
  private dry: GainNode
  private lfo: OscillatorNode
  private lfoCut: GainNode
  private lfoPitch: GainNode
  private lfoAmp: GainNode
  readonly analyser: AnalyserNode
  private voices = new Map<number, Voice>()
  private params: SynthParams = DEFAULT_PARAMS
  private arpTimer: number | null = null
  private disposed = false

  constructor() {
    const ctx = getAudioContext()
    this.ctx = ctx
    this.bus = ctx.createGain()
    this.filter = ctx.createBiquadFilter()
    this.preGain = ctx.createGain()
    this.drive = ctx.createWaveShaper()
    this.drive.curve = this.makeCurve()
    this.drive.oversample = '2x'
    this.postGain = ctx.createGain()
    this.tremolo = ctx.createGain()
    this.dry = ctx.createGain()
    this.master = ctx.createGain()
    this.delay = ctx.createDelay(1.5)
    this.delaySend = ctx.createGain()
    this.delayFb = ctx.createGain()
    this.delayFb.gain.value = 0.42
    this.reverb = ctx.createConvolver()
    this.reverb.buffer = this.makeImpulse(2.2)
    this.reverbSend = ctx.createGain()
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 2048
    this.analyser.smoothingTimeConstant = 0.78

    this.bus.connect(this.filter)
    this.filter.connect(this.preGain)
    this.preGain.connect(this.drive)
    this.drive.connect(this.postGain)
    this.postGain.connect(this.tremolo)
    this.tremolo.connect(this.dry)
    this.dry.connect(this.master)
    this.tremolo.connect(this.delaySend)
    this.delaySend.connect(this.delay)
    this.delay.connect(this.delayFb)
    this.delayFb.connect(this.delay)
    this.delay.connect(this.master)
    this.tremolo.connect(this.reverbSend)
    this.reverbSend.connect(this.reverb)
    this.reverb.connect(this.master)
    this.master.connect(this.analyser)
    this.master.connect(ctx.destination)

    this.lfo = ctx.createOscillator()
    this.lfoCut = ctx.createGain()
    this.lfoPitch = ctx.createGain()
    this.lfoAmp = ctx.createGain()
    this.lfo.connect(this.lfoCut)
    this.lfo.connect(this.lfoPitch)
    this.lfo.connect(this.lfoAmp)
    this.lfoCut.connect(this.filter.detune)
    this.lfoAmp.connect(this.tremolo.gain)
    this.lfo.start()
    this.apply(this.params)
  }

  private makeCurve() {
    const n = 1024
    const c = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1
      c[i] = Math.tanh(x * 1.2)
    }
    return c
  }

  private makeImpulse(seconds: number) {
    const rate = this.ctx.sampleRate
    const len = Math.floor(rate * seconds)
    const buf = this.ctx.createBuffer(2, len, rate)
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6)
    }
    return buf
  }

  apply(p: SynthParams) {
    if (this.disposed) return
    this.params = p
    const t = this.ctx.currentTime
    const f = p.filter
    this.filter.type = f.type === 'lp' ? 'lowpass' : f.type === 'hp' ? 'highpass' : 'bandpass'
    this.filter.frequency.setTargetAtTime(clamp(f.cutoff, 20, 20000), t, 0.02)
    this.filter.Q.setTargetAtTime(f.type === 'bp' ? filterQ(f).lin : filterQ(f).db, t, 0.02)
    const drv = 1 + f.drive * 4 + p.fx.drive * 6
    this.preGain.gain.setTargetAtTime(drv, t, 0.03)
    this.postGain.gain.setTargetAtTime(1 / Math.sqrt(drv), t, 0.03)

    this.lfo.type = p.lfo.shape === 'saw' ? 'sawtooth' : p.lfo.shape
    this.lfo.frequency.setTargetAtTime(p.lfo.rate, t, 0.02)
    const d = p.lfo.depth
    this.lfoCut.gain.setTargetAtTime(p.lfo.target === 'cutoff' ? d * 3600 : 0, t, 0.02)
    this.lfoPitch.gain.setTargetAtTime(p.lfo.target === 'pitch' ? d * 100 : 0, t, 0.02)
    const ampD = p.lfo.target === 'amp' ? d : 0
    this.lfoAmp.gain.setTargetAtTime(ampD * 0.5, t, 0.02)
    this.tremolo.gain.setTargetAtTime(1 - ampD * 0.5, t, 0.02)

    this.delay.delayTime.setTargetAtTime(clamp(p.fx.delayTime, 0.02, 1.4), t, 0.05)
    this.delaySend.gain.setTargetAtTime(p.fx.delay * 0.7, t, 0.03)
    this.reverbSend.gain.setTargetAtTime(p.fx.reverb * 0.9, t, 0.03)
    this.master.gain.setTargetAtTime(p.master * 0.5, t, 0.02)
  }

  async noteOn(note: number, velocity = 0.85) {
    if (this.disposed) return
    await resumeAudio()
    this.noteOff(note, true)
    if (this.voices.size >= MAX_VOICES) {
      const oldest = this.voices.keys().next().value as number | undefined
      if (oldest !== undefined) this.noteOff(oldest, true)
    }
    const p = this.params
    const ctx = this.ctx
    const t = ctx.currentTime
    const freq = midiToFreq(note) * Math.pow(2, p.osc.octave)
    const env = ctx.createGain()
    env.gain.value = 0
    env.connect(this.bus)
    const voice: Voice = { note, env, nodes: [env], oscs: [], timer: null, releasing: false }

    const level = velocity * (0.15 + p.osc.level * 0.6)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(level, t + Math.max(0.003, p.env.a))
    env.gain.setTargetAtTime(level * p.env.s, t + p.env.a, Math.max(0.01, p.env.d / 3))

    const addOsc = (wave: PeriodicWave | OscillatorType, f: number, detune: number, gain: number, lfoPitch = true) => {
      const o = ctx.createOscillator()
      if (typeof wave === 'string') o.type = wave as Exclude<OscillatorType, 'custom'>
      else o.setPeriodicWave(wave)
      o.frequency.value = f
      o.detune.value = detune
      const g = ctx.createGain()
      g.gain.value = gain
      o.connect(g)
      g.connect(env)
      if (lfoPitch) this.lfoPitch.connect(o.detune)
      o.start(t)
      voice.oscs.push(o)
      voice.nodes.push(o, g)
      return o
    }

    switch (p.engine) {
      case 'va': {
        const wave = makeWave(ctx, harmonicAmps(p))
        const n = Math.round(p.va.unison)
        for (let i = 0; i < n; i++) {
          const spread = n === 1 ? 0 : (i / (n - 1)) * 2 - 1
          addOsc(wave, freq, spread * p.osc.detune, 1 / Math.pow(n, 0.6))
        }
        if (p.va.sub > 0.01) addOsc('sine', freq / 2, 0, p.va.sub * 0.8)
        break
      }
      case 'wavetable':
      case 'additive': {
        const wave = makeWave(ctx, harmonicAmps(p))
        addOsc(wave, freq, -p.osc.detune * 0.4, 0.55)
        addOsc(wave, freq, p.osc.detune * 0.4, 0.55)
        break
      }
      case 'fm': {
        const carrier = ctx.createOscillator()
        carrier.type = 'sine'
        carrier.frequency.value = freq
        const mod = ctx.createOscillator()
        mod.type = 'sine'
        mod.frequency.value = freq * p.fm.ratio
        mod.detune.value = p.fm.modDetune
        const modGain = ctx.createGain()
        modGain.gain.value = p.fm.index * freq * p.fm.ratio
        mod.connect(modGain)
        modGain.connect(carrier.frequency)
        const out = ctx.createGain()
        out.gain.value = 0.8
        carrier.connect(out)
        out.connect(env)
        this.lfoPitch.connect(carrier.detune)
        carrier.start(t)
        mod.start(t)
        voice.oscs.push(carrier, mod)
        voice.nodes.push(carrier, mod, modGain, out)
        break
      }
      case 'granular': {
        const wave = makeWave(ctx, harmonicAmps({ ...p, engine: 'additive', additive: { harmonics: 6, tilt: 1.6, oddEven: 0 } }))
        const schedule = () => {
          if (this.disposed || voice.releasing) return
          const g = this.params.granular
          const now = ctx.currentTime
          const period = 1 / Math.max(1, g.density)
          const grainLen = clamp(g.size / 1000, 0.01, 0.4)
          // schedule grains for the next ~60ms
          let next = voice.timer === null ? now : (voice as Voice & { nextT?: number }).nextT ?? now
          while (next < now + 0.08) {
            const jitterT = (Math.random() - 0.5) * g.jitter * period
            const st = Math.max(now, next + jitterT)
            const o = ctx.createOscillator()
            o.setPeriodicWave(wave)
            o.frequency.value = freq * Math.pow(2, (Math.random() * 2 - 1) * g.spread)
            const ge = ctx.createGain()
            ge.gain.setValueAtTime(0, st)
            ge.gain.linearRampToValueAtTime(0.9, st + grainLen * 0.5)
            ge.gain.linearRampToValueAtTime(0, st + grainLen)
            o.connect(ge)
            ge.connect(env)
            o.start(st)
            o.stop(st + grainLen + 0.02)
            o.onended = () => {
              o.disconnect()
              ge.disconnect()
            }
            next += period
          }
          ;(voice as Voice & { nextT?: number }).nextT = next
        }
        voice.timer = window.setInterval(schedule, 25)
        schedule()
        break
      }
    }

    this.voices.set(note, voice)
  }

  noteOff(note: number, immediate = false) {
    const v = this.voices.get(note)
    if (!v || v.releasing) return
    v.releasing = true
    this.voices.delete(note)
    const t = this.ctx.currentTime
    const r = immediate ? 0.03 : Math.max(0.02, this.params.env.r)
    const g = v.env.gain
    const anyG = g as AudioParam & { cancelAndHoldAtTime?: (t: number) => void }
    if (anyG.cancelAndHoldAtTime) anyG.cancelAndHoldAtTime(t)
    else {
      g.cancelScheduledValues(t)
      g.setValueAtTime(g.value, t)
    }
    g.setTargetAtTime(0, t, r / 4)
    const stopAt = t + r * 1.8 + 0.05
    if (v.timer !== null) window.clearInterval(v.timer)
    v.timer = null
    for (const o of v.oscs) {
      try {
        o.stop(stopAt)
      } catch {
        /* already stopped */
      }
    }
    window.setTimeout(() => {
      for (const n of v.nodes) {
        try {
          n.disconnect()
        } catch {
          /* ignore */
        }
      }
      for (const o of v.oscs) {
        try {
          this.lfoPitch.disconnect(o.detune)
        } catch {
          /* ignore */
        }
      }
    }, (stopAt - t) * 1000 + 100)
  }

  allOff() {
    for (const n of [...this.voices.keys()]) this.noteOff(n)
  }

  heldNotes() {
    return [...this.voices.keys()]
  }

  // ---- Arpeggiator -------------------------------------------------------
  startArp(notes: number[], bpm = 112, onStep?: (note: number | null) => void) {
    this.stopArp()
    let i = 0
    let prev: number | null = null
    const stepMs = (60 / bpm / 2) * 1000
    const tick = () => {
      if (prev !== null) this.noteOff(prev)
      const n = notes[i % notes.length]
      i++
      prev = n
      void this.noteOn(n, 0.8)
      onStep?.(n)
    }
    tick()
    this.arpTimer = window.setInterval(tick, stepMs)
  }
  stopArp(onStep?: (note: number | null) => void) {
    if (this.arpTimer !== null) window.clearInterval(this.arpTimer)
    this.arpTimer = null
    this.allOff()
    onStep?.(null)
  }
  get arping() {
    return this.arpTimer !== null
  }

  dispose() {
    if (this.disposed) return
    this.stopArp()
    this.allOff()
    this.disposed = true
    window.setTimeout(() => {
      try {
        this.lfo.stop()
      } catch {
        /* ignore */
      }
      for (const n of [
        this.lfo, this.lfoCut, this.lfoPitch, this.lfoAmp, this.bus, this.filter, this.preGain, this.drive,
        this.postGain, this.tremolo, this.dry, this.master, this.delay, this.delaySend, this.delayFb,
        this.reverb, this.reverbSend, this.analyser,
      ]) {
        try {
          n.disconnect()
        } catch {
          /* ignore */
        }
      }
    }, 800)
  }
}
