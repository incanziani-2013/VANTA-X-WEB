export interface TimelineStage {
  id: string
  label: string
  title: string
  description: string
  /** free-form facts: replace with real data */
  info: { k: string; v: string }[]
  /** images placed in public/images/timeline/ (file names only) */
  images: string[]
}

/**
 * EDITABLE DATA. No real dates or milestones have been provided yet, so every
 * stage is a clearly marked placeholder. Replace the text, add info rows, and drop
 * images into public/images/timeline/ then list their file names in `images`.
 */
export const TIMELINE: TimelineStage[] = Array.from({ length: 7 }, (_, i) => {
  const n = String(i + 1).padStart(2, '0')
  return {
    id: `stage-${n}`,
    label: `STAGE ${n}`,
    title: `Stage ${n} — placeholder title`,
    description: 'Placeholder description. Edit src/data/timeline.ts to describe this stage of VANTA X development.',
    info: [
      { k: 'Date', v: 'To be provided' },
      { k: 'Status', v: 'To be provided' },
      { k: 'Notes', v: 'To be provided' },
    ],
    images: [],
  }
})
