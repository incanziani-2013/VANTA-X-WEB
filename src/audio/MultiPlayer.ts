import { getAudioContext, resumeAudio } from './context'

/**
 * Plays one or two AudioBuffers in lock-step through individual gains,
 * an output volume and an AnalyserNode. Used by Sound Lab (1 buffer per
 * player) and Before/After (2 buffers cross-faded).
 */
export class MultiPlayer {
  private ctx: AudioContext
  private buffers: (AudioBuffer | null)[] = []
  private gains: GainNode[] = []
  private sources: (AudioBufferSourceNode | null)[] = []
  readonly out: GainNode
  readonly analyser: AnalyserNode
  private startedAt = 0
  private offset = 0
  private playing = false
  private onEnded?: () => void
  private disposed = false

  constructor(slots = 1) {
    this.ctx = getAudioContext()
    this.out = this.ctx.createGain()
    this.analyser = this.ctx.createAnalyser()
    this.analyser.fftSize = 4096
    this.analyser.smoothingTimeConstant = 0.8
    this.out.connect(this.analyser)
    this.out.connect(this.ctx.destination)
    for (let i = 0; i < slots; i++) {
      const g = this.ctx.createGain()
      g.connect(this.out)
      this.gains.push(g)
      this.buffers.push(null)
      this.sources.push(null)
    }
  }

  setOnEnded(cb: () => void) {
    this.onEnded = cb
  }

  setBuffer(slot: number, buf: AudioBuffer | null) {
    const was = this.playing
    const pos = this.position
    if (was) this.stopSources()
    this.buffers[slot] = buf
    if (was) this.startSources(Math.min(pos, this.duration))
  }

  setGain(slot: number, v: number) {
    this.gains[slot].gain.setTargetAtTime(v, this.ctx.currentTime, 0.015)
  }

  setVolume(v: number) {
    this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.015)
  }

  get duration() {
    return Math.max(0, ...this.buffers.map((b) => b?.duration ?? 0))
  }

  get isPlaying() {
    return this.playing
  }

  get position() {
    if (!this.playing) return this.offset
    return Math.min(this.duration, this.offset + (this.ctx.currentTime - this.startedAt))
  }

  private stopSources() {
    this.sources.forEach((s, i) => {
      if (!s) return
      s.onended = null
      try {
        s.stop()
      } catch {
        /* ignore */
      }
      s.disconnect()
      this.sources[i] = null
    })
  }

  private startSources(at: number) {
    this.buffers.forEach((b, i) => {
      if (!b) return
      const s = this.ctx.createBufferSource()
      s.buffer = b
      s.connect(this.gains[i])
      s.start(0, at)
      this.sources[i] = s
    })
    const longest = this.sources.findIndex((s, i) => s && this.buffers[i]?.duration === this.duration)
    const s = this.sources[longest]
    if (s) {
      s.onended = () => {
        if (!this.playing) return
        this.playing = false
        this.offset = 0
        this.stopSources()
        this.onEnded?.()
      }
    }
    this.startedAt = this.ctx.currentTime
    this.offset = at
    this.playing = true
  }

  async play() {
    if (this.disposed || this.duration === 0) return
    await resumeAudio()
    if (this.playing) return
    this.startSources(this.offset >= this.duration ? 0 : this.offset)
  }

  pause() {
    if (!this.playing) return
    const pos = this.position
    this.stopSources()
    this.playing = false
    this.offset = pos
  }

  stop() {
    this.stopSources()
    this.playing = false
    this.offset = 0
  }

  seek(sec: number) {
    const t = Math.max(0, Math.min(this.duration, sec))
    if (this.playing) {
      this.stopSources()
      this.startSources(t)
    } else this.offset = t
  }

  dispose() {
    this.disposed = true
    this.stopSources()
    this.playing = false
    for (const n of [...this.gains, this.out, this.analyser]) {
      try {
        n.disconnect()
      } catch {
        /* ignore */
      }
    }
  }
}
