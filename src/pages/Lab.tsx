import { Dices, Play, RotateCcw, Square, Waves } from 'lucide-react'
import { Knob } from '../components/Knob'
import { Badge, Segmented, Slider } from '../components/Controls'
import { XYPad } from '../components/XYPad'
import { Orb } from '../components/viz/Orb'
import { Oscilloscope, SpectrumAnalyzer } from '../components/viz/SynthViz'
import { Keyboard } from '../components/Keyboard'
import { useSynth } from '../state/SynthContext'
import { ENGINES } from '../data/engines'
import { fmtHz, fmtMs, fmtPct } from '../utils/format'

export default function Lab() {
  const { params, patch, setEngine, reset, randomise, noteOn, noteOff, active, arpOn, toggleArp, panic } = useSynth()
  const holding = active.has(48) && !arpOn

  return (
    <div className="lab">
      <div className="lab-visual panel">
        <div className="panel-head">
          <span className="mono">LAB / LIVE SIMULATION</span>
          <Badge>WEB DEMO — NOT THE VST</Badge>
        </div>
        <Orb className="orb-canvas" />
        <div className="lab-scopes">
          <Oscilloscope className="mini-canvas" />
          <SpectrumAnalyzer className="mini-canvas" />
        </div>
      </div>

      <div className="lab-controls panel">
        <Segmented
          label="ENGINE"
          value={params.engine}
          onChange={setEngine}
          options={ENGINES.map((e) => ({ value: e.id, label: e.name === 'VIRTUAL ANALOG' ? 'VA' : e.name }))}
        />

        <div className="lab-row">
          <XYPad cutoff={params.filter.cutoff} res={params.filter.res} onChange={(c, r) => patch('filter', { cutoff: c, res: r })} />
          <div className="knob-grid">
            <Knob label="CUTOFF" value={params.filter.cutoff} min={20} max={20000} log defaultValue={2400} format={fmtHz} onChange={(v) => patch('filter', { cutoff: v })} />
            <Knob label="RESONANCE" value={params.filter.res} min={0} max={1} defaultValue={0.25} format={fmtPct} onChange={(v) => patch('filter', { res: v })} />
            <Knob label="DRIVE" value={params.filter.drive} min={0} max={1} defaultValue={0.1} format={fmtPct} onChange={(v) => patch('filter', { drive: v })} />
            <Knob label="DETUNE" value={params.osc.detune} min={0} max={50} defaultValue={12} format={(v) => `${v.toFixed(0)} ct`} onChange={(v) => patch('osc', { detune: v })} />
          </div>
        </div>

        <div className="slider-grid">
          <Slider label="ATTACK" value={params.env.a} min={0.002} max={2} log format={fmtMs} onChange={(v) => patch('env', { a: v })} />
          <Slider label="RELEASE" value={params.env.r} min={0.02} max={4} log format={fmtMs} onChange={(v) => patch('env', { r: v })} />
          <Slider label="LFO RATE" value={params.lfo.rate} min={0.1} max={20} log format={(v) => `${v.toFixed(1)} Hz`} onChange={(v) => patch('lfo', { rate: v })} />
          <Slider label="LFO DEPTH" value={params.lfo.depth} min={0} max={1} format={fmtPct} onChange={(v) => patch('lfo', { depth: v })} />
          <Slider label="REVERB" value={params.fx.reverb} min={0} max={1} format={fmtPct} onChange={(v) => patch('fx', { reverb: v })} />
          <Slider label="DELAY" value={params.fx.delay} min={0} max={1} format={fmtPct} onChange={(v) => patch('fx', { delay: v })} />
        </div>

        <div className="select-row">
          <Segmented label="FILTER" value={params.filter.type} onChange={(v) => patch('filter', { type: v })} options={[{ value: 'lp', label: 'LP' }, { value: 'hp', label: 'HP' }, { value: 'bp', label: 'BP' }]} />
          <Segmented label="LFO SHAPE" value={params.lfo.shape} onChange={(v) => patch('lfo', { shape: v })} options={[{ value: 'sine', label: 'SIN' }, { value: 'triangle', label: 'TRI' }, { value: 'square', label: 'SQR' }, { value: 'saw', label: 'SAW' }]} />
          <Segmented label="LFO → " value={params.lfo.target} onChange={(v) => patch('lfo', { target: v })} options={[{ value: 'cutoff', label: 'CUTOFF' }, { value: 'pitch', label: 'PITCH' }, { value: 'amp', label: 'AMP' }]} />
        </div>

        <div className="btn-row">
          <button className={`btn ${holding ? 'btn-on' : ''}`} aria-pressed={holding} onClick={() => (holding ? noteOff(48) : noteOn(48))}>
            {holding ? <Square size={14} /> : <Play size={14} />} {holding ? 'Release' : 'Hold note'}
          </button>
          <button className={`btn ${arpOn ? 'btn-on' : ''}`} aria-pressed={arpOn} onClick={toggleArp}><Waves size={14} /> Arp</button>
          <button className="btn" onClick={randomise}><Dices size={14} /> Randomise</button>
          <button className="btn" onClick={() => { panic(); reset() }}><RotateCcw size={14} /> Reset</button>
        </div>
        <Keyboard startOctave={3} octaves={1} />
        <p className="note">Sound starts after your first click or key press (browser rule). Everything here runs locally in your browser as an independent simulation.</p>
      </div>
    </div>
  )
}
