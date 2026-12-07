import { Apple, Monitor } from 'lucide-react'

const PLATFORMS = [
  { os: 'WINDOWS', formats: 'VST3', Icon: Monitor },
  { os: 'macOS', formats: 'VST3 / AU', Icon: Apple },
]

export default function Platforms() {
  return (
    <div className="platforms">
      {PLATFORMS.map(({ os, formats, Icon }) => (
        <div key={os} className="platform panel" data-reveal data-cursor="info">
          <Icon size={38} strokeWidth={1.2} aria-hidden />
          <h3>{os}</h3>
          <p className="mono">{formats}</p>
          <span className="mono dim small">ANNOUNCED</span>
        </div>
      ))}
      <p className="note wide">
        Announced plugin formats only. Supported operating-system versions, host applications and hardware requirements will be published once confirmed.
      </p>
    </div>
  )
}
