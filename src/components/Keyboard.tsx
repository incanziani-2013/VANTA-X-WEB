import { useState } from 'react'
import { useSynth } from '../state/SynthContext'
import { noteName } from '../utils/math'

const BLACK = new Set([1, 3, 6, 8, 10])

/** Two-octave on-screen keyboard (pointer + touch). */
export function Keyboard({ startOctave = 4, octaves = 2 }: { startOctave?: number; octaves?: number }) {
  const { noteOn, noteOff, active } = useSynth()
  const [held, setHeld] = useState<number | null>(null)
  const start = (startOctave + 1) * 12
  const total = octaves * 12 + 1
  const keys = Array.from({ length: total }, (_, i) => start + i)

  const down = (n: number) => (e: React.PointerEvent) => {
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setHeld(n)
    noteOn(n)
  }
  const up = (n: number) => () => {
    setHeld(null)
    noteOff(n)
  }
  const enter = (n: number) => (e: React.PointerEvent) => {
    if (e.buttons === 1 && held !== null && held !== n) {
      noteOff(held)
      setHeld(n)
      noteOn(n)
    }
  }

  const whites = keys.filter((n) => !BLACK.has(n % 12))
  return (
    <div className="kbd" role="group" aria-label="On-screen keyboard" data-cursor="play">
      <div className="kbd-whites" style={{ ['--n' as string]: whites.length }}>
        {whites.map((n) => (
          <button
            key={n}
            type="button"
            tabIndex={-1}
            aria-label={noteName(n)}
            className={`kbd-white ${active.has(n) ? 'on' : ''}`}
            onPointerDown={down(n)}
            onPointerUp={up(n)}
            onPointerCancel={up(n)}
            onPointerEnter={enter(n)}
          >
            {n % 12 === 0 && <span>{noteName(n)}</span>}
          </button>
        ))}
      </div>
      <div className="kbd-blacks" style={{ ['--n' as string]: whites.length }}>
        {keys
          .filter((n) => BLACK.has(n % 12))
          .map((n) => {
            const whiteIdx = whites.filter((w) => w < n).length
            return (
              <button
                key={n}
                type="button"
                tabIndex={-1}
                aria-label={noteName(n)}
                className={`kbd-black ${active.has(n) ? 'on' : ''}`}
                style={{ left: `calc(${whiteIdx} * (100% / var(--n)) - 1.6%)` }}
                onPointerDown={down(n)}
                onPointerUp={up(n)}
                onPointerCancel={up(n)}
                onPointerEnter={enter(n)}
              />
            )
          })}
      </div>
    </div>
  )
}
