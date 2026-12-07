import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Info, Play, Search, Square, Star, X } from 'lucide-react'
import { CATEGORIES, PRESETS, presetParams, type Category, type DemoPreset } from '../data/presets'
import { Badge } from '../components/Controls'
import { useSynth } from '../state/SynthContext'
import { fetchJsonIfExists, asset } from '../utils/probe'
import { storageGetJSON, storageSet } from '../utils/storage'

type Sort = 'name' | 'category' | 'engine' | 'fav'

export default function Presets() {
  const { load, noteOn, noteOff } = useSynth()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<Category | 'All' | 'Favourites'>('All')
  const [sort, setSort] = useState<Sort>('name')
  const [favs, setFavs] = useState<string[]>(() => storageGetJSON<string[]>('vx-fav-presets', []))
  const [open, setOpen] = useState<DemoPreset | null>(null)
  const [manifest, setManifest] = useState<Record<string, string>>({})
  const [playing, setPlaying] = useState<string | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const [loaded, setLoaded] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    fetchJsonIfExists<Record<string, string>>(asset('audio/presets/manifest.json')).then((m) => {
      if (alive && m && typeof m === 'object' && !Array.isArray(m)) setManifest(m)
    })
    return () => {
      alive = false
      audio.current?.pause()
      audio.current = null
    }
  }, [])

  const toggleFav = (id: string) =>
    setFavs((f) => {
      const n = f.includes(id) ? f.filter((x) => x !== id) : [...f, id]
      storageSet('vx-fav-presets', JSON.stringify(n))
      return n
    })

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    let l = PRESETS.filter((p) => {
      if (cat === 'Favourites' ? !favs.includes(p.id) : cat !== 'All' && p.category !== cat) return false
      return !s || [p.name, p.category, p.engine, ...p.tags].join(' ').toLowerCase().includes(s)
    })
    l = [...l].sort((a, b) => {
      if (sort === 'fav') return Number(favs.includes(b.id)) - Number(favs.includes(a.id)) || a.name.localeCompare(b.name)
      if (sort === 'category') return a.category.localeCompare(b.category) || a.name.localeCompare(b.name)
      if (sort === 'engine') return a.engine.localeCompare(b.engine) || a.name.localeCompare(b.name)
      return a.name.localeCompare(b.name)
    })
    return l
  }, [q, cat, sort, favs])

  const preview = (p: DemoPreset) => {
    const file = manifest[p.id]
    if (!file) return
    if (playing === p.id) {
      audio.current?.pause()
      setPlaying(null)
      return
    }
    audio.current?.pause()
    const a = new Audio(asset(`audio/presets/${file}`))
    a.onended = () => setPlaying(null)
    audio.current = a
    void a.play().then(() => setPlaying(p.id)).catch(() => setPlaying(null))
  }

  const apply = (p: DemoPreset) => {
    load(presetParams(p))
    setLoaded(p.id)
    noteOn(57)
    window.setTimeout(() => noteOff(57), 700)
  }

  return (
    <div className="presets">
      <p className="sample-banner mono"><Badge tone="solid">SAMPLE CONTENT</Badge> These are placeholder demo presets for this web simulation — not official VANTA X presets.</p>
      <div className="preset-tools">
        <label className="search">
          <Search size={15} />
          <input type="search" placeholder="Search name, tag, engine…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search presets" />
        </label>
        <div className="chips" role="group" aria-label="Category filter">
          {(['All', ...CATEGORIES, 'Favourites'] as const).map((c) => (
            <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)} aria-pressed={cat === c}>{c}</button>
          ))}
        </div>
        <label className="sort mono">
          SORT
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="name">Name</option>
            <option value="category">Category</option>
            <option value="engine">Engine</option>
            <option value="fav">Favourites first</option>
          </select>
        </label>
      </div>

      <ul className="preset-list">
        <AnimatePresence initial={false}>
          {list.map((p) => (
            <motion.li key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={loaded === p.id ? 'loaded' : ''}>
              <button className={`fav ${favs.includes(p.id) ? 'on' : ''}`} onClick={() => toggleFav(p.id)} aria-pressed={favs.includes(p.id)} aria-label={`Favourite ${p.name}`}><Star size={16} /></button>
              <button className="preset-main" onClick={() => apply(p)} data-cursor="load">
                <strong>{p.name}</strong>
                <span className="mono dim">{p.category} · {p.engine.toUpperCase()}</span>
              </button>
              <button
                className="icon-btn"
                onClick={() => preview(p)}
                disabled={!manifest[p.id]}
                title={manifest[p.id] ? 'Play preview' : 'No preview audio provided'}
                aria-label={manifest[p.id] ? `Play preview of ${p.name}` : 'No preview audio provided'}
              >
                {playing === p.id ? <Square size={14} /> : <Play size={14} />}
              </button>
              <button className="icon-btn" onClick={() => setOpen(p)} aria-label={`Info about ${p.name}`}><Info size={15} /></button>
            </motion.li>
          ))}
        </AnimatePresence>
        {list.length === 0 && <li className="empty mono dim">No presets match.</li>}
      </ul>
      <p className="note">Click a preset to load it into the demo synth (it plays a short test note). Favourites are stored only in this browser.</p>

      <AnimatePresence>
        {open && (
          <motion.aside className="drawer" role="dialog" aria-label={`Preset info: ${open.name}`} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'tween', duration: 0.35 }}>
            <button className="drawer-close" onClick={() => setOpen(null)} aria-label="Close"><X size={18} /></button>
            <Badge tone="solid">SAMPLE</Badge>
            <h3>{open.name}</h3>
            <p>{open.blurb}</p>
            <dl className="info">
              <div><dt>Category</dt><dd>{open.category}</dd></div>
              <div><dt>Engine</dt><dd>{open.engine.toUpperCase()}</dd></div>
              <div><dt>Tags</dt><dd>{open.tags.join(', ')}</dd></div>
              <div><dt>Preview audio</dt><dd>{manifest[open.id] ? manifest[open.id] : 'none provided'}</dd></div>
            </dl>
            <button className="btn" onClick={() => apply(open)}>Load into demo synth</button>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  )
}
