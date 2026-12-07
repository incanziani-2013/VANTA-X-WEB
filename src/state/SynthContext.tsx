import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DemoSynth } from '../audio/DemoSynth'
import {
  DEFAULT_PARAMS, cloneParams, randomiseParams, resolveParams, type EngineId, type SynthParams,
} from '../audio/synthModel'
import { unlockEgg } from '../utils/eggs'

type Section = Exclude<keyof SynthParams, 'engine' | 'macros' | 'master'>

interface SynthCtx {
  params: SynthParams
  resolved: SynthParams
  setParams: (fn: (p: SynthParams) => SynthParams) => void
  patch: <K extends Section>(section: K, partial: Partial<SynthParams[K]>) => void
  setEngine: (e: EngineId) => void
  setMacro: (i: number, v: number) => void
  setMaster: (v: number) => void
  load: (p: SynthParams) => void
  reset: () => void
  randomise: () => void
  noteOn: (n: number, vel?: number) => void
  noteOff: (n: number) => void
  panic: () => void
  active: ReadonlySet<number>
  arpOn: boolean
  toggleArp: () => void
  getAnalyser: () => AnalyserNode | null
}

const Ctx = createContext<SynthCtx | null>(null)
const ARP_NOTES = [57, 60, 64, 67, 64, 60, 59, 62, 65, 69, 65, 62]

/** Owns the shared demo-synth state: every section reads and writes the same parameters. */
export function SynthProvider({ children }: { children: ReactNode }) {
  const [params, setParamsState] = useState<SynthParams>(() => cloneParams(DEFAULT_PARAMS))
  const [active, setActive] = useState<ReadonlySet<number>>(new Set())
  const [arpOn, setArpOn] = useState(false)
  const synthRef = useRef<DemoSynth | null>(null)
  const resolved = useMemo(() => resolveParams(params), [params])
  const resolvedRef = useRef(resolved)
  resolvedRef.current = resolved

  const ensure = useCallback(() => {
    if (!synthRef.current) {
      synthRef.current = new DemoSynth()
      synthRef.current.apply(resolvedRef.current)
    }
    return synthRef.current
  }, [])

  useEffect(() => {
    synthRef.current?.apply(resolved)
  }, [resolved])

  useEffect(
    () => () => {
      synthRef.current?.dispose()
      synthRef.current = null
    },
    [],
  )

  useEffect(() => {
    if (params.macros.every((m) => m > 0.98)) unlockEgg('macros', 'All four macros at maximum. Nothing breaks — it just gets brighter.')
  }, [params.macros])

  const setParams = useCallback((fn: (p: SynthParams) => SynthParams) => setParamsState((p) => fn(p)), [])
  const patch = useCallback(
    <K extends Section>(section: K, partial: Partial<SynthParams[K]>) =>
      setParamsState((p) => ({ ...p, [section]: { ...(p[section] as object), ...(partial as object) } })),
    [],
  )
  const setEngine = useCallback((engine: EngineId) => setParamsState((p) => ({ ...p, engine })), [])
  const setMacro = useCallback(
    (i: number, v: number) =>
      setParamsState((p) => {
        const m = [...p.macros] as SynthParams['macros']
        m[i] = v
        return { ...p, macros: m }
      }),
    [],
  )
  const setMaster = useCallback((v: number) => setParamsState((p) => ({ ...p, master: v })), [])
  const load = useCallback((p: SynthParams) => setParamsState(cloneParams(p)), [])
  const reset = useCallback(() => setParamsState(cloneParams(DEFAULT_PARAMS)), [])
  const randomise = useCallback(() => setParamsState((p) => ({ ...randomiseParams(p), macros: p.macros, master: p.master })), [])

  const noteOn = useCallback(
    (n: number, vel = 0.85) => {
      void ensure().noteOn(n, vel)
      setActive((s) => new Set(s).add(n))
    },
    [ensure],
  )
  const noteOff = useCallback((n: number) => {
    synthRef.current?.noteOff(n)
    setActive((s) => {
      const c = new Set(s)
      c.delete(n)
      return c
    })
  }, [])
  const panic = useCallback(() => {
    synthRef.current?.stopArp()
    synthRef.current?.allOff()
    setArpOn(false)
    setActive(new Set())
  }, [])

  const toggleArp = useCallback(() => {
    const s = ensure()
    if (s.arping) {
      s.stopArp()
      setArpOn(false)
      setActive(new Set())
    } else {
      setArpOn(true)
      s.startArp(ARP_NOTES, 112, (n) => setActive(n === null ? new Set() : new Set([n])))
    }
  }, [ensure])

  const getAnalyser = useCallback(() => synthRef.current?.analyser ?? null, [])

  const value = useMemo<SynthCtx>(
    () => ({
      params, resolved, setParams, patch, setEngine, setMacro, setMaster, load, reset, randomise,
      noteOn, noteOff, panic, active, arpOn, toggleArp, getAnalyser,
    }),
    [params, resolved, setParams, patch, setEngine, setMacro, setMaster, load, reset, randomise, noteOn, noteOff, panic, active, arpOn, toggleArp, getAnalyser],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSynth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useSynth must be used inside SynthProvider')
  return c
}
