/** Mutable, non-reactive state shared between DOM (GSAP/scroll/pointer) and the R3F render loop. */
export const heroStore = {
  scroll: 0, // 0..1 progress through the hero
  zoom: 1, // target zoom (0.55..2.2)
  rotX: 0.15,
  rotY: 0,
  velX: 0,
  velY: 0,
  dragging: false,
  burst: 0, // shockwave energy (decays)
  invalidate: () => {},
}

export const ZOOM_MIN = 0.55
export const ZOOM_MAX = 2.2
export function zoomBy(d: number) {
  heroStore.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, heroStore.zoom + d))
  heroStore.invalidate()
}
