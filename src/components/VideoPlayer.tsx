import { useCallback, useEffect, useRef, useState } from 'react'
import { Maximize, Minimize, Pause, Play, Volume1, Volume2, VolumeX } from 'lucide-react'
import { fmtTime } from '../utils/format'
import { useAssetExists } from '../hooks/useAssetExists'
import { asset } from '../utils/probe'

const SRC = asset('videos/vanta-x-presentation.mp4')
const POSTER = asset('images/video-poster.jpg')

interface ShadowFS extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void
}

/**
 * Custom video player for the presentation video. Never autoplays, never leaves
 * the page. If the file does not exist a clearly-labelled placeholder is shown instead.
 */
export function VideoPlayer() {
  const exists = useAssetExists(SRC, 'video')
  const wrap = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [dur, setDur] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [vol, setVol] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const [full, setFull] = useState(false)
  const [ui, setUi] = useState(true)
  const [error, setError] = useState(false)
  const hideTimer = useRef<number>()

  const wake = useCallback(() => {
    setUi(true)
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => setUi(false), 2600)
  }, [])

  useEffect(() => () => window.clearTimeout(hideTimer.current), [])

  useEffect(() => {
    const v = video.current
    if (!v) return
    v.volume = vol
    v.muted = muted
  }, [vol, muted, exists])

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === wrap.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  // release the media resource when leaving the page
  useEffect(() => {
    const v = video.current
    return () => {
      // unmount only (empty deps) — never strip src while the player is alive
      if (v) v.pause()
    }
  }, [])

  const toggle = useCallback(() => {
    const v = video.current
    if (!v) return
    if (v.paused) void v.play().catch(() => undefined)
    else v.pause()
  }, [])

  const seekFromEvent = (clientX: number) => {
    const v = video.current
    const b = bar.current
    if (!v || !b || !dur) return
    const r = b.getBoundingClientRect()
    v.currentTime = Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * dur
  }

  const toggleFull = () => {
    const w = wrap.current
    const v = video.current as ShadowFS | null
    if (!w || !v) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else if (w.requestFullscreen) void w.requestFullscreen().catch(() => v.webkitEnterFullscreen?.())
    else v.webkitEnterFullscreen?.()
  }

  const onKey = (e: React.KeyboardEvent) => {
    const v = video.current
    if (!v) return
    switch (e.key) {
      case ' ': case 'k': e.preventDefault(); toggle(); break
      case 'ArrowRight': e.preventDefault(); v.currentTime = Math.min(dur, v.currentTime + 5); break
      case 'ArrowLeft': e.preventDefault(); v.currentTime = Math.max(0, v.currentTime - 5); break
      case 'ArrowUp': e.preventDefault(); setVol((x) => Math.min(1, x + 0.05)); setMuted(false); break
      case 'ArrowDown': e.preventDefault(); setVol((x) => Math.max(0, x - 0.05)); break
      case 'm': setMuted((m) => !m); break
      case 'f': toggleFull(); break
    }
    wake()
  }

  if (exists === false || error) {
    return (
      <div className="video-placeholder" role="img" aria-label="Video placeholder">
        <div className="vp-play"><Play size={28} /></div>
        <p className="mono">PRESENTATION VIDEO — NOT FOUND</p>
        <p className="dim">Place your file at <code>public/videos/vanta-x-presentation.mp4</code> and reload.</p>
      </div>
    )
  }

  const pct = dur ? (time / dur) * 100 : 0
  const VolIcon = muted || vol === 0 ? VolumeX : vol < 0.5 ? Volume1 : Volume2

  return (
    <div
      ref={wrap}
      className={`player ${ui || !playing ? 'ui' : ''} ${full ? 'is-full' : ''}`}
      onMouseMove={wake}
      onTouchStart={wake}
      onKeyDown={onKey}
      tabIndex={0}
      aria-label="VANTA X presentation video player"
    >
      {exists === null && <div className="player-loading mono dim">Checking video…</div>}
      <video
        ref={video}
        src={exists ? SRC : undefined}
        poster={POSTER}
        preload="metadata"
        playsInline
        onClick={toggle}
        onPlay={() => { setPlaying(true); wake() }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onProgress={(e) => {
          const v = e.currentTarget
          if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1))
        }}
        onError={() => setError(true)}
        data-cursor={playing ? 'pause' : 'play'}
      />
      {!playing && (
        <button className="player-big" onClick={toggle} aria-label="Play video" data-cursor="play">
          <Play size={30} />
        </button>
      )}
      <div className="player-controls">
        <div
          ref={bar}
          className="player-bar"
          role="slider"
          tabIndex={-1}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(dur)}
          aria-valuenow={Math.round(time)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            seekFromEvent(e.clientX)
          }}
          onPointerMove={(e) => e.buttons === 1 && seekFromEvent(e.clientX)}
          data-cursor="seek"
        >
          <div className="player-buf" style={{ width: `${dur ? (buffered / dur) * 100 : 0}%` }} />
          <div className="player-fill" style={{ width: `${pct}%` }} />
          <div className="player-thumb" style={{ left: `${pct}%` }} />
        </div>
        <div className="player-row">
          <button onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
          <span className="mono player-time">{fmtTime(time)} / {fmtTime(dur)}</span>
          <div className="player-vol">
            <button onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute' : 'Mute'}><VolIcon size={18} /></button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : vol}
              onChange={(e) => { setVol(Number(e.target.value)); setMuted(false) }}
              aria-label="Volume"
              style={{ ['--p' as string]: `${(muted ? 0 : vol) * 100}%` }}
            />
          </div>
          <span className="spacer" />
          <button onClick={toggleFull} aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}>{full ? <Minimize size={18} /> : <Maximize size={18} />}</button>
        </div>
      </div>
    </div>
  )
}
