import { useCallback, useEffect, useRef, useState } from 'react'
import { useSynth } from '../state/SynthContext'

type MidiAccessLike = {
  inputs: Map<string, { name?: string; onmidimessage: ((e: { data: Uint8Array }) => void) | null }>
}

/** Optional Web MIDI input for the demo synth (needs a browser with Web MIDI and the user's permission). */
export function useMidi() {
  const { noteOn, noteOff, setMacro } = useSynth()
  const [status, setStatus] = useState<'idle' | 'unsupported' | 'denied' | 'ready'>('idle')
  const [devices, setDevices] = useState<string[]>([])
  const access = useRef<MidiAccessLike | null>(null)

  const attach = useCallback(() => {
    const a = access.current
    if (!a) return
    const names: string[] = []
    a.inputs.forEach((input) => {
      names.push(input.name ?? 'MIDI input')
      input.onmidimessage = (e) => {
        const [st, d1, d2] = e.data
        const cmd = st & 0xf0
        if (cmd === 0x90 && d2 > 0) noteOn(d1, d2 / 127)
        else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) noteOff(d1)
        else if (cmd === 0xb0) {
          if (d1 === 74) setMacro(0, d2 / 127)
          if (d1 === 71) setMacro(1, d2 / 127)
          if (d1 === 91) setMacro(2, d2 / 127)
          if (d1 === 1) setMacro(3, d2 / 127)
        }
      }
    })
    setDevices(names)
  }, [noteOn, noteOff, setMacro])

  const connect = useCallback(async () => {
    const nav = navigator as Navigator & { requestMIDIAccess?: () => Promise<unknown> }
    if (!nav.requestMIDIAccess) {
      setStatus('unsupported')
      return
    }
    try {
      const a = (await nav.requestMIDIAccess()) as unknown as MidiAccessLike & { onstatechange: (() => void) | null }
      access.current = a
      a.onstatechange = () => attach()
      attach()
      setStatus('ready')
    } catch {
      setStatus('denied')
    }
  }, [attach])

  useEffect(
    () => () => {
      const a = access.current as (MidiAccessLike & { onstatechange: (() => void) | null }) | null
      if (a) {
        a.onstatechange = null
        a.inputs.forEach((i) => {
          i.onmidimessage = null
        })
      }
    },
    [],
  )

  return { status, devices, connect }
}
