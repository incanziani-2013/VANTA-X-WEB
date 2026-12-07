/**
 * One shared AudioContext for the whole page (browsers limit how many can
 * exist). Every feature connects/disconnects its own nodes and cleans up.
 */
let ctx: AudioContext | null = null

type AudioCtor = typeof AudioContext
export function getAudioContext(): AudioContext {
  if (!ctx || ctx.state === 'closed') {
    const Ctor: AudioCtor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext: AudioCtor }).webkitAudioContext
    ctx = new Ctor({ latencyHint: 'interactive' })
  }
  return ctx
}

export async function resumeAudio(): Promise<AudioContext> {
  const c = getAudioContext()
  if (c.state === 'suspended') {
    try {
      await c.resume()
    } catch {
      /* needs a user gesture; caller will retry on the next click */
    }
  }
  return c
}

export function hasAudioContext() {
  return ctx !== null
}
