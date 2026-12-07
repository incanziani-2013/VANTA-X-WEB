import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { EDGES, NODES, type ArchEdge, type ArchNode, type Side } from '../data/architecture'
import { useSettings } from '../state/SettingsContext'
import { Badge } from '../components/Controls'

const byId = (id: string) => NODES.find((n) => n.id === id)!

function anchor(n: ArchNode, side: Side): [number, number] {
  switch (side) {
    case 'l': return [n.x - n.w / 2, n.y]
    case 'r': return [n.x + n.w / 2, n.y]
    case 't': return [n.x, n.y - n.h / 2]
    case 'b': return [n.x, n.y + n.h / 2]
  }
}
const ctrl = (side: Side, d: number): [number, number] => (side === 'l' ? [-d, 0] : side === 'r' ? [d, 0] : side === 't' ? [0, -d] : [0, d])

function edgePath(e: ArchEdge) {
  const a = byId(e.from)
  const b = byId(e.to)
  const [x0, y0] = anchor(a, e.fromSide)
  const [x1, y1] = anchor(b, e.toSide)
  const d = Math.max(40, Math.hypot(x1 - x0, y1 - y0) * 0.35)
  const [c0x, c0y] = ctrl(e.fromSide, d)
  const [c1x, c1y] = ctrl(e.toSide, d)
  return `M ${x0} ${y0} C ${x0 + c0x} ${y0 + c0y}, ${x1 + c1x} ${y1 + c1y}, ${x1} ${y1}`
}

/** Signal edges reachable upstream/downstream of a node: the whole path that signal takes through it. */
function signalChain(id: string) {
  const set = new Set<number>()
  const walk = (cur: string, dir: 'up' | 'down') => {
    EDGES.forEach((e, i) => {
      if (e.kind !== 'signal') return
      if (dir === 'down' && e.from === cur && !set.has(i)) { set.add(i); walk(e.to, 'down') }
      if (dir === 'up' && e.to === cur && !set.has(i)) { set.add(i); walk(e.from, 'up') }
    })
  }
  walk(id, 'up')
  walk(id, 'down')
  return set
}

export default function Architecture() {
  const { reducedMotion } = useSettings()
  const [sel, setSel] = useState<string>('flt')
  const node = byId(sel)

  const { hot, direct } = useMemo(() => {
    const hot = signalChain(sel)
    const direct = new Set<number>()
    EDGES.forEach((e, i) => {
      if (e.from === sel || e.to === sel) { direct.add(i); hot.add(i) }
    })
    return { hot, direct }
  }, [sel])

  const inputs = EDGES.filter((e) => e.to === sel).map((e) => byId(e.from).label)
  const outputs = EDGES.filter((e) => e.from === sel).map((e) => byId(e.to).label)
  const connected = new Set<string>([sel])
  hot.forEach((i) => { connected.add(EDGES[i].from); connected.add(EDGES[i].to) })

  return (
    <div className="arch">
      <div className="arch-diagram panel">
        <div className="panel-head"><span className="mono">SIGNAL FLOW</span><Badge>CONCEPTUAL</Badge></div>
        <svg viewBox="0 0 1000 600" role="group" aria-label="Interactive architecture diagram">
          <defs>
            <marker id="arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="currentColor" /></marker>
          </defs>
          {EDGES.map((e, i) => {
            const on = hot.has(i)
            return (
              <g key={i} className={`edge ${e.kind} ${on ? 'on' : ''} ${direct.has(i) ? 'direct' : ''}`}>
                <path id={`edge-${i}`} d={edgePath(e)} markerEnd="url(#arr)" />
                {on && !reducedMotion && (
                  <>
                    <circle r="3.4" className="pulse">
                      <animateMotion dur={`${1.6 + (i % 4) * 0.25}s`} repeatCount="indefinite" begin={`${(i % 5) * 0.15}s`}>
                        <mpath href={`#edge-${i}`} />
                      </animateMotion>
                    </circle>
                  </>
                )}
              </g>
            )
          })}
          {NODES.map((n) => (
            <g
              key={n.id}
              className={`node ${n.group} ${sel === n.id ? 'sel' : ''} ${connected.has(n.id) ? 'lit' : ''}`}
              transform={`translate(${n.x - n.w / 2}, ${n.y - n.h / 2})`}
              role="button"
              tabIndex={0}
              aria-pressed={sel === n.id}
              aria-label={n.label}
              data-cursor="select"
              onClick={() => setSel(n.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSel(n.id))}
            >
              <rect width={n.w} height={n.h} rx="4" />
              <text x={n.w / 2} y={n.h / 2 + 4} textAnchor="middle">{n.label.toUpperCase()}</text>
            </g>
          ))}
          <text x="14" y="590" className="legend">SOLID = AUDIO / NOTE PATH · DASHED = MODULATION / CONTROL</text>
        </svg>
      </div>

      <motion.div key={sel} className="arch-info panel" initial={reducedMotion ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }}>
        <span className="mono dim">{node.group.toUpperCase()}</span>
        <h3>{node.label}</h3>
        <p>{node.info}</p>
        <dl className="info">
          <div><dt>Receives from</dt><dd>{inputs.length ? inputs.join(', ') : '—'}</dd></div>
          <div><dt>Sends to</dt><dd>{outputs.length ? outputs.join(', ') : '—'}</dd></div>
        </dl>
        <div className="chips">
          {NODES.map((n) => (
            <button key={n.id} className={sel === n.id ? 'on' : ''} onClick={() => setSel(n.id)}>{n.label}</button>
          ))}
        </div>
        <p className="note">Connections shown are a simplified conceptual topology for illustration. They are not a verified description of the internal VANTA X routing.</p>
      </motion.div>
    </div>
  )
}
