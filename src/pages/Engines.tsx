import { AnimatePresence, motion } from 'framer-motion'
import { Play, Square } from 'lucide-react'
import { ENGINES, engineById, getParam } from '../data/engines'
import { EngineViz } from '../components/viz/EngineViz'
import { Oscilloscope, SpectrumAnalyzer } from '../components/viz/SynthViz'
import { Knob } from '../components/Knob'
import { Badge } from '../components/Controls'
import { useSynth } from '../state/SynthContext'
import { useSettings } from '../state/SettingsContext'

export default function Engines() {
  const { params, setEngine, patch, noteOn, noteOff, active } = useSynth()
  const { reducedMotion } = useSettings()
  const eng = engineById(params.engine)
  const holding = active.has(48)

  return (
    <div className="engines">
      <div className="engine-tabs" role="tablist" aria-label="Synthesis engines">
        {ENGINES.map((e) => (
          <button
            key={e.id}
            role="tab"
            aria-selected={e.id === params.engine}
            className={e.id === params.engine ? 'on' : ''}
            onClick={() => setEngine(e.id)}
            data-cursor="select"
          >
            <span className="mono">{e.index}</span>
            {e.name}
            {e.id === params.engine && <motion.i layoutId="engine-underline" className="tab-line" />}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={eng.id}
          className="engine-body"
          initial={reducedMotion ? false : { opacity: 0, y: 24, filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={reducedMotion ? undefined : { opacity: 0, y: -16, filter: 'blur(8px)' }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="engine-visual panel">
            <div className="panel-head">
              <span className="mono">ENGINE {eng.index} / 05</span>
              <Badge>WEB DEMO</Badge>
            </div>
            <EngineViz className="engine-canvas" />
            <div className="engine-scopes">
              <Oscilloscope className="mini-canvas" />
              <SpectrumAnalyzer className="mini-canvas" />
            </div>
          </div>

          <div className="engine-info">
            <h3>{eng.name}</h3>
            <p className="tagline">{eng.tagline}</p>
            <p>{eng.description}</p>
            <ul className="bullets">
              {eng.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
            <div className="knob-row">
              {eng.params.map((s) => (
                <Knob
                  key={s.label}
                  label={s.label}
                  value={getParam(params, s)}
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  defaultValue={s.def}
                  format={s.fmt}
                  onChange={(v) => patch(s.section, { [s.key]: v } as never)}
                />
              ))}
            </div>
            <button
              className={`btn ${holding ? 'btn-on' : ''}`}
              onClick={() => (holding ? noteOff(48) : noteOn(48))}
              aria-pressed={holding}
            >
              {holding ? <Square size={14} /> : <Play size={14} />}
              {holding ? 'Release note' : 'Hold a note (C3)'}
            </button>
            <p className="note">
              Descriptions explain the synthesis technique in general. Parameter ranges and sound in this demo are illustrative
              and run in your browser — they are not the VANTA X plugin.
            </p>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
