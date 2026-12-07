export interface Shot {
  file: string
  caption: string
}

/**
 * Gallery slots (files live in public/images/screenshots/).
 * To change them, edit this list or create public/images/screenshots/manifest.json:
 *   [ { "file": "main.png", "caption": "Main interface" }, ... ]
 * which overrides this list. Missing images show a clearly-labelled placeholder.
 */
export const DEFAULT_SHOTS: Shot[] = [
  { file: 'virtual-analog.png', caption: 'OSC — Virtual Analog engine' },
  { file: 'wavetable.png', caption: 'OSC — Wavetable engine' },
  { file: 'fm.png', caption: 'OSC — FM engine' },
  { file: 'granular.png', caption: 'OSC — Granular engine' },
  { file: 'additive.png', caption: 'OSC — Additive engine' },
]
