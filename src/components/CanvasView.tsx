import { useEffect, useRef } from 'react'
import { useSettings } from '../state/SettingsContext'

export type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void

interface Props {
  draw: DrawFn
  className?: string
  label?: string
  style?: React.CSSProperties
}

/**
 * Self-managing 2D canvas: handles DPR, resize, pauses when off-screen and
 * throttles on weak devices / reduced motion. The latest `draw` closure is used
 * every frame, so React state can be read directly inside it.
 */
export function CanvasView({ draw, className, label, style }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef(draw)
  drawRef.current = draw
  const { reducedMotion, quality } = useSettings()

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    let w = 0
    let h = 0
    let raf = 0
    let visible = false
    let last = 0
    const dpr = Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1.5 : 2)
    const interval = 1000 / (reducedMotion ? 8 : quality === 'low' ? 30 : 60)

    const resize = () => {
      const r = c.getBoundingClientRect()
      w = r.width
      h = r.height
      c.width = Math.max(1, Math.round(w * dpr))
      c.height = Math.max(1, Math.round(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const loop = (now: number) => {
      raf = 0
      if (!visible) return
      if (now - last >= interval && w > 2 && h > 2) {
        last = now
        ctx.clearRect(0, 0, w, h)
        drawRef.current(ctx, w, h, reducedMotion ? 0 : now / 1000)
      }
      raf = requestAnimationFrame(loop)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(c)
    resize()
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(loop)
    })
    io.observe(c)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [reducedMotion, quality])

  return <canvas ref={ref} className={className} style={style} role="img" aria-label={label} />
}

export const INK = {
  fg: 'rgba(242,242,243,0.95)',
  hi: 'rgba(255,255,255,0.9)',
  mid: 'rgba(190,193,200,0.7)',
  lo: 'rgba(160,163,170,0.35)',
  faint: 'rgba(255,255,255,0.08)',
  grid: 'rgba(255,255,255,0.06)',
}

export function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, cols = 8, rows = 4) {
  ctx.strokeStyle = INK.grid
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 1; i < cols; i++) {
    const x = Math.round((i / cols) * w) + 0.5
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
  }
  for (let j = 1; j < rows; j++) {
    const y = Math.round((j / rows) * h) + 0.5
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
  }
  ctx.stroke()
}
