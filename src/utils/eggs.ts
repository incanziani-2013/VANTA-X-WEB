/** Tiny event bus so any component can unlock an easter egg without prop drilling. */
export interface EggDetail {
  id: string
  message: string
}
export function unlockEgg(id: string, message: string) {
  window.dispatchEvent(new CustomEvent<EggDetail>('vx:egg', { detail: { id, message } }))
}
export const TOTAL_EGGS = 6
