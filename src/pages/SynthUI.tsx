import { useState } from 'react'
import { Cable, Dices, RotateCcw, Waves } from 'lucide-react'
import { Knob } from '../components/Knob'
import { Badge, Segmented, Slider } from '../components/Controls'
import { Keyboard } from '../components/Keyboard'
import { EnvelopeGraph, FilterCurve, LfoGraph, Oscilloscope, SpectrumAnalyzer } from '../components/viz/SynthViz'
import { useSynth } from '../state/SynthContext'
import { usePianoKeys } from '../hooks/usePianoKeys'
import { useMidi } from '../hooks/useMidi'
import { ENGINES, engineById, getParam } from '../data/engines'
import { MACRO_HINTS, MACRO_NAMES } from '../audio/synthModel'
import { fmtHz, fmtMs, fmtPct } from '../utils/format'

export default function SynthUI() {
  const { params, patch, setEngine, setMacro, setMaster, reset, randomise, arpOn, toggleArp, panic, resolved } = useSynth()
  const [focus, setFocus] = useState(false)
  usePianoKeys(focus)
  const midi = useMidi()
  const eng = engineById(params.engine)
  const target = params.lfo.target

  return (
    <div
      className="synth-ui"
      onPointerEnter={() => setFocus(true)}
      onPointerLeave={() => setFocus(false)}
      onFocusCapture={() => setFocus(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(false)
      }}
    >
      <div className="synth-top">
        <div className="synth-title">
          <span className="logo-mark mono">VANTA X</span>
          <span className="mono dim">WEB DEMO</span>
        </div>
        <Segmented value={params.engine} onChange={setEngine} options={ENGINES.map((e) => ({ value: e.id, label: e.name === 'VIRTUAL ANALOG' ? 'VA' : e.name }))} label="ENGINE" />
        <div className="synth-top-btns">
          <button className={`btn btn-sm ${arpOn ? 'btn-on' : ''}`} onClick={toggleArp} aria-pressed={arpOn}><Waves size={13} /> Arp</button>
          <button className="btn btn-sm" onClick={randomise}><Dices size={13} /> Random</button>
          <button className="btn btn-sm" onClick={() => { panic(); reset() }}><RotateCcw size={13} /> Init</button>
        </div>
      </div>
      <p className="disclaimer mono">
        <Badge tone="solid">DEMO</Badge> Independent browser simulation inspired by VANTA X. It does not control, load or represent the VST plugin.
      </p>

      <div className="synth-grid">
        {/* OSCILLATORS */}
        <section className="module">
          <h4>OSCILLATORS <span className="dim">· {eng.name}</span></h4>
          <div className="knob-grid">
            {eng.params.map((s) => (
              <Knob
                key={s.label}
                label={s.label}
                size={56}
                value={getParam(params, s)}
                min={s.min}
                max={s.max}
                step={s.step}
                defaultValue={s.def}
                format={s.fmt}
                onChange={(v) => patch(s.section, { [s.key]: v } as never)}
              />
            ))}
            <Knob label="OCTAVE" size={56} value={params.osc.octave} min={-2} max={2} step={1} defaultValue={0} format={(v) => (v > 0 ? `+${v}` : `${v}`)} onChange={(v) => patch('osc', { octave: v })} />
            <Knob label="DETUNE" size={56} value={params.osc.detune} min={0} max={50} defaultValue={12} format={(v) => `${v.toFixed(0)} ct`} onChange={(v) => patch('osc', { detune: v })} />
            <Knob label="LEVEL" size={56} value={params.osc.level} min={0} max={1} defaultValue={0.8} format={fmtPct} onChange={(v) => patch('osc', { level: v })} />
          </div>
          <Oscilloscope className="module-canvas" />
        </section>

        {/* FILTER */}
        <section className="module">
          <h4>FILTER</h4>
          <Segmented value={params.filter.type} onChange={(v) => patch('filter', { type: v })} options={[{ value: 'lp', label: 'LOW-PASS' }, { value: 'hp', label: 'HIGH-PASS' }, { value: 'bp', label: 'BAND-PASS' }]} />
          <div className="knob-grid">
            <Knob label="CUTOFF" size={56} log value={params.filter.cutoff} min={20} max={20000} defaultValue={2400} format={fmtHz} onChange={(v) => patch('filter', { cutoff: v })} />
            <Knob label="RES" size={56} value={params.filter.res} min={0} max={1} defaultValue={0.25} format={fmtPct} onChange={(v) => patch('filter', { res: v })} />
            <Knob label="DRIVE" size={56} value={params.filter.drive} min={0} max={1} defaultValue={0.1} format={fmtPct} onChange={(v) => patch('filter', { drive: v })} />
          </div>
          <FilterCurve className="module-canvas" />
          <p className="mono dim small">Effective cutoff (with macros): {fmtHz(resolved.filter.cutoff)}</p>
        </section>

        {/* ENVELOPE */}
        <section className="module">
          <h4>ENVELOPE <span className="dim">· AMP</span></h4>
          <div className="knob-grid">
            <Knob label="ATTACK" size={52} log value={params.env.a} min={0.002} max={2} defaultValue={0.01} format={fmtMs} onChange={(v) => patch('env', { a: v })} />
            <Knob label="DECAY" size={52} log value={params.env.d} min={0.01} max={2} defaultValue={0.35} format={fmtMs} onChange={(v) => patch('env', { d: v })} />
            <Knob label="SUSTAIN" size={52} value={params.env.s} min={0} max={1} defaultValue={0.6} format={fmtPct} onChange={(v) => patch('env', { s: v })} />
            <Knob label="RELEASE" size={52} log value={params.env.r} min={0.02} max={4} defaultValue={0.6} format={fmtMs} onChange={(v) => patch('env', { r: v })} />
          </div>
          <EnvelopeGraph className="module-canvas" />
        </section>

        {/* LFO + MODULATION */}
        <section className="module">
          <h4>LFO · MODULATION</h4>
          <Segmented value={params.lfo.shape} onChange={(v) => patch('lfo', { shape: v })} options={[{ value: 'sine', label: 'SIN' }, { value: 'triangle', label: 'TRI' }, { value: 'square', label: 'SQR' }, { value: 'saw', label: 'SAW' }]} />
          <div className="knob-grid">
            <Knob label="RATE" size={52} log value={params.lfo.rate} min={0.1} max={20} defaultValue={4} format={(v) => `${v.toFixed(1)} Hz`} onChange={(v) => patch('lfo', { rate: v })} />
            <Knob label="DEPTH" size={52} value={params.lfo.depth} min={0} max={1} defaultValue={0.3} format={fmtPct} onChange={(v) => patch('lfo', { depth: v })} />
          </div>
          <LfoGraph className="module-canvas short" />
          <table className="matrix" aria-label="Modulation routing (demo)">
            <thead><tr><th>SOURCE</th><th>CUTOFF</th><th>PITCH</th><th>AMP</th></tr></thead>
            <tbody>
              <tr>
                <td>LFO 1</td>
                {(['cutoff', 'pitch', 'amp'] as const).map((t) => (
                  <td key={t}>
                    <button className={`matrix-cell ${target === t ? 'on' : ''}`} onClick={() => patch('lfo', { target: t })} aria-pressed={target === t} aria-label={`Route LFO to ${t}`}>
                      {target === t ? fmtPct(resolved.lfo.depth) : '—'}
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </section>

        {/* EFFECTS */}
        <section className="module">
          <h4>EFFECTS</h4>
          <div className="knob-grid">
            <Knob label="DRIVE" size={52} value={params.fx.drive} min={0} max={1} defaultValue={0} format={fmtPct} onChange={(v) => patch('fx', { drive: v })} />
            <Knob label="DELAY" size={52} value={params.fx.delay} min={0} max={1} defaultValue={0.15} format={fmtPct} onChange={(v) => patch('fx', { delay: v })} />
            <Knob label="TIME" size={52} value={params.fx.delayTime} min={0.05} max={0.8} defaultValue={0.32} format={fmtMs} onChange={(v) => patch('fx', { delayTime: v })} />
            <Knob label="REVERB" size={52} value={params.fx.reverb} min={0} max={1} defaultValue={0.2} format={fmtPct} onChange={(v) => patch('fx', { reverb: v })} />
          </div>
          <Slider label="MASTER" value={params.master} min={0} max={1} format={fmtPct} onChange={setMaster} />
          <SpectrumAnalyzer className="module-canvas" />
        </section>

        {/* MACROS */}
        <section className="module">
          <h4>MACROS</h4>
          <div className="knob-grid">
            {MACRO_NAMES.map((n, i) => (
              <Knob key={n} label={n} size={52} value={params.macros[i]} min={0} max={1} defaultValue={0} format={fmtPct} onChange={(v) => setMacro(i, v)} />
            ))}
          </div>
          <ul className="macro-hints">
            {MACRO_NAMES.map((n, i) => (
              <li key={n}><span className="mono">{n}</span> {MACRO_HINTS[i]}</li>
            ))}
          </ul>
        </section>
      </div>

      <div className="synth-bottom">
        <Keyboard startOctave={3} octaves={2} />
        <div className="synth-help mono dim">
          <span>KEYS: A W S E D F T G Y H U J K O L P ; · Z / X = octave</span>
          <span>KNOBS: drag · Shift = fine · arrows / PgUp / PgDn · double-click = reset</span>
          <span className="midi">
            <button className="btn btn-sm" onClick={midi.connect}><Cable size={13} /> Connect MIDI</button>
            {midi.status === 'unsupported' && ' Web MIDI is not supported in this browser.'}
            {midi.status === 'denied' && ' MIDI access was denied.'}
            {midi.status === 'ready' && (midi.devices.length ? ` Listening: ${midi.devices.join(', ')}` : ' No MIDI inputs found.')}
          </span>
        </div>
      </div>
    </div>
  )
}
