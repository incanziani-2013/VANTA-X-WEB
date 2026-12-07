import { VideoPlayer } from '../components/VideoPlayer'

const POINTS = [
  ['5', 'Synthesis engines'],
  ['01', 'Modulation Matrix'],
  ['02', 'Advanced Filters'],
  ['03', 'FX Rack'],
  ['04', 'Macro Controls'],
  ['05', 'MIDI Support'],
]

export default function WhatIs() {
  return (
    <div className="what">
      <div className="what-video" data-reveal>
        <VideoPlayer />
      </div>
      <div className="what-copy" data-reveal>
        <p className="big">
          VANTA X is a professional virtual synthesizer developed by VANTA — built around five synthesis engines,
          with a modulation matrix, advanced filters, an FX rack and macro controls.
        </p>
        <ul className="stat-list">
          {POINTS.map(([n, l]) => (
            <li key={l}>
              <span className="mono">{n}</span>
              {l}
            </li>
          ))}
        </ul>
        <p className="note">
          Product details are being finalised. Formats and system support are announced on the Platforms section;
          nothing on this page implies a verified release configuration.
        </p>
      </div>
    </div>
  )
}
