import { DEFAULT_PARAMS, cloneParams, type EngineId, type SynthParams } from '../audio/synthModel'

export type Category = 'Bass' | 'Lead' | 'Pad' | 'Pluck' | 'Texture' | 'Keys'
export const CATEGORIES: Category[] = ['Bass', 'Lead', 'Pad', 'Pluck', 'Texture', 'Keys']

export interface DemoPreset {
  id: string
  name: string
  category: Category
  engine: EngineId
  tags: string[]
  blurb: string
  patch: (p: SynthParams) => void
}

/**
 * SAMPLE CONTENT ONLY. These are placeholder demo presets that configure the web
 * simulation. They are not official VANTA X presets. To show real preview audio,
 * add files in public/audio/presets/ and list them in manifest.json
 * (see README): { "sample-01": "file.mp3" }
 */
export const PRESETS: DemoPreset[] = [
  { id: 'sample-01', name: 'Sample Low Saw', category: 'Bass', engine: 'va', tags: ['sub', 'tight'], blurb: 'Saw + sub through a low-pass.', patch: (p) => { p.va.shape = 0.66; p.va.sub = 0.7; p.va.unison = 1; p.filter.cutoff = 420; p.filter.res = 0.3; p.env.r = 0.15; p.fx.reverb = 0 } },
  { id: 'sample-02', name: 'Sample FM Growl', category: 'Bass', engine: 'fm', tags: ['growl', 'fm'], blurb: 'Low FM with an LFO on cutoff.', patch: (p) => { p.fm.ratio = 1; p.fm.index = 6; p.filter.cutoff = 900; p.lfo.rate = 3; p.lfo.depth = 0.6; p.env.r = 0.2 } },
  { id: 'sample-03', name: 'Sample Pulse Bass', category: 'Bass', engine: 'va', tags: ['pulse'], blurb: 'Narrow pulse bass.', patch: (p) => { p.va.shape = 1; p.va.pulse = 0.2; p.va.unison = 2; p.filter.cutoff = 700; p.env.d = 0.2; p.env.s = 0.4 } },
  { id: 'sample-04', name: 'Sample Bright Lead', category: 'Lead', engine: 'va', tags: ['unison', 'bright'], blurb: 'Wide unison saw.', patch: (p) => { p.va.shape = 0.66; p.va.unison = 7; p.osc.detune = 22; p.filter.cutoff = 6000; p.fx.delay = 0.3 } },
  { id: 'sample-05', name: 'Sample Glass Lead', category: 'Lead', engine: 'fm', tags: ['fm', 'glassy'], blurb: 'Inharmonic FM shimmer.', patch: (p) => { p.fm.ratio = 3.5; p.fm.index = 2; p.filter.cutoff = 9000; p.fx.reverb = 0.35 } },
  { id: 'sample-06', name: 'Sample Morph Lead', category: 'Lead', engine: 'wavetable', tags: ['wavetable', 'morph'], blurb: 'Wavetable with LFO motion.', patch: (p) => { p.wavetable.position = 0.6; p.wavetable.warp = 0.5; p.filter.cutoff = 7000; p.lfo.rate = 0.8; p.lfo.depth = 0.4 } },
  { id: 'sample-07', name: 'Sample Slow Pad', category: 'Pad', engine: 'va', tags: ['slow', 'warm'], blurb: 'Long attack, long release.', patch: (p) => { p.va.shape = 0.5; p.va.unison = 5; p.env.a = 0.9; p.env.r = 2.5; p.filter.cutoff = 1800; p.fx.reverb = 0.6 } },
  { id: 'sample-08', name: 'Sample Cloud Pad', category: 'Pad', engine: 'granular', tags: ['granular', 'airy'], blurb: 'Dense grain cloud.', patch: (p) => { p.granular.size = 160; p.granular.density = 40; p.granular.spread = 0.4; p.env.a = 0.6; p.env.r = 2; p.fx.reverb = 0.6 } },
  { id: 'sample-09', name: 'Sample Additive Pad', category: 'Pad', engine: 'additive', tags: ['additive', 'hollow'], blurb: 'Odd-harmonic additive.', patch: (p) => { p.additive.harmonics = 30; p.additive.oddEven = 0.9; p.env.a = 0.5; p.env.r = 1.8; p.fx.reverb = 0.5 } },
  { id: 'sample-10', name: 'Sample Short Pluck', category: 'Pluck', engine: 'va', tags: ['short'], blurb: 'Fast decay, no sustain.', patch: (p) => { p.va.shape = 0.66; p.env.a = 0.003; p.env.d = 0.18; p.env.s = 0; p.env.r = 0.2; p.filter.cutoff = 3500 } },
  { id: 'sample-11', name: 'Sample Bell Pluck', category: 'Pluck', engine: 'fm', tags: ['bell', 'fm'], blurb: 'FM bell.', patch: (p) => { p.fm.ratio = 3.5; p.fm.index = 3; p.env.a = 0.002; p.env.d = 0.9; p.env.s = 0; p.env.r = 1; p.fx.reverb = 0.4 } },
  { id: 'sample-12', name: 'Sample Wave Pluck', category: 'Pluck', engine: 'wavetable', tags: ['wavetable'], blurb: 'Formant-ish pluck.', patch: (p) => { p.wavetable.position = 0.75; p.env.a = 0.004; p.env.d = 0.3; p.env.s = 0.05; p.filter.cutoff = 5000 } },
  { id: 'sample-13', name: 'Sample Grain Dust', category: 'Texture', engine: 'granular', tags: ['granular', 'noisy'], blurb: 'Sparse, jittery grains.', patch: (p) => { p.granular.size = 30; p.granular.density = 14; p.granular.jitter = 0.9; p.granular.spread = 0.7; p.fx.delay = 0.4 } },
  { id: 'sample-14', name: 'Sample Drift', category: 'Texture', engine: 'wavetable', tags: ['evolving'], blurb: 'Slow LFO sweep.', patch: (p) => { p.wavetable.position = 0.5; p.wavetable.warp = 0.8; p.lfo.rate = 0.3; p.lfo.depth = 0.8; p.env.a = 0.7; p.fx.reverb = 0.5 } },
  { id: 'sample-15', name: 'Sample Soft Keys', category: 'Keys', engine: 'additive', tags: ['mellow'], blurb: 'Soft additive tone.', patch: (p) => { p.additive.harmonics = 12; p.additive.tilt = 1.7; p.env.a = 0.008; p.env.d = 0.8; p.env.s = 0.25; p.fx.reverb = 0.3 } },
  { id: 'sample-16', name: 'Sample FM Keys', category: 'Keys', engine: 'fm', tags: ['fm', 'electric'], blurb: 'Classic 2:1 FM keys tone.', patch: (p) => { p.fm.ratio = 2; p.fm.index = 1.6; p.env.a = 0.004; p.env.d = 0.6; p.env.s = 0.3; p.filter.cutoff = 8000 } },
]

export function presetParams(pr: DemoPreset): SynthParams {
  const p = cloneParams(DEFAULT_PARAMS)
  p.engine = pr.engine
  p.fx.reverb = 0.1
  p.fx.delay = 0.1
  p.lfo.depth = 0
  pr.patch(p)
  return p
}
