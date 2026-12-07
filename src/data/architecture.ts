export type Side = 'l' | 'r' | 't' | 'b'
export type EdgeKind = 'signal' | 'control'

export interface ArchNode {
  id: string
  label: string
  x: number // centre
  y: number
  w: number
  h: number
  group: 'input' | 'source' | 'process' | 'control' | 'output'
  info: string
}

export interface ArchEdge {
  from: string
  to: string
  kind: EdgeKind
  fromSide: Side
  toSide: Side
}

/**
 * CONCEPTUAL signal-flow overview. The module list comes from the project brief;
 * the connections are a simplified, typical synthesizer topology and must be
 * confirmed/edited against the real VANTA X design.
 */
export const NODES: ArchNode[] = [
  { id: 'midi', label: 'MIDI', x: 90, y: 270, w: 130, h: 56, group: 'input', info: 'Note and controller input from the host. Triggers the sound sources and can drive modulation.' },
  { id: 'osc', label: 'Oscillators', x: 330, y: 70, w: 170, h: 52, group: 'source', info: 'Classic oscillator sources: the raw waveforms that start the signal chain.' },
  { id: 'wt', label: 'Wavetable Engine', x: 330, y: 170, w: 170, h: 52, group: 'source', info: 'Scans through single-cycle waveform tables to morph the spectrum.' },
  { id: 'fm', label: 'FM Engine', x: 330, y: 270, w: 170, h: 52, group: 'source', info: 'Frequency-modulation synthesis: carrier/modulator relationships create sidebands.' },
  { id: 'gr', label: 'Granular Engine', x: 330, y: 370, w: 170, h: 52, group: 'source', info: 'Builds sound from many short windowed grains.' },
  { id: 'add', label: 'Additive Engine', x: 330, y: 470, w: 170, h: 52, group: 'source', info: 'Sums individually controlled sine partials.' },
  { id: 'flt', label: 'Filters', x: 590, y: 270, w: 140, h: 60, group: 'process', info: 'Shapes the combined sources: cut, boost and resonate frequency regions.' },
  { id: 'fx', label: 'FX Rack', x: 790, y: 270, w: 140, h: 60, group: 'process', info: 'Chain of effects applied after the filters.' },
  { id: 'out', label: 'OUT', x: 940, y: 270, w: 80, h: 44, group: 'output', info: 'Audio output to the host.' },
  { id: 'mod', label: 'Modulation Matrix', x: 590, y: 540, w: 180, h: 52, group: 'control', info: 'Routes modulation sources (LFOs, envelopes, macros, MIDI) to parameters across the instrument.' },
  { id: 'macro', label: 'Macros', x: 830, y: 540, w: 130, h: 52, group: 'control', info: 'Performance controls that move several parameters together.' },
]

const S = ['osc', 'wt', 'fm', 'gr', 'add']

export const EDGES: ArchEdge[] = [
  ...S.map((s) => ({ from: 'midi', to: s, kind: 'signal' as const, fromSide: 'r' as const, toSide: 'l' as const })),
  ...S.map((s) => ({ from: s, to: 'flt', kind: 'signal' as const, fromSide: 'r' as const, toSide: 'l' as const })),
  { from: 'flt', to: 'fx', kind: 'signal', fromSide: 'r', toSide: 'l' },
  { from: 'fx', to: 'out', kind: 'signal', fromSide: 'r', toSide: 'l' },
  { from: 'midi', to: 'mod', kind: 'control', fromSide: 'b', toSide: 'l' },
  { from: 'macro', to: 'mod', kind: 'control', fromSide: 'l', toSide: 'r' },
  { from: 'mod', to: 'flt', kind: 'control', fromSide: 't', toSide: 'b' },
  { from: 'mod', to: 'fx', kind: 'control', fromSide: 't', toSide: 'b' },
  { from: 'macro', to: 'fx', kind: 'control', fromSide: 't', toSide: 'b' },
  ...S.map((s) => ({ from: 'mod', to: s, kind: 'control' as const, fromSide: 'l' as const, toSide: 'b' as const })),
]
