import { unlockEgg } from '../utils/eggs'
import { useExperience } from '../state/ExperienceContext'

export function Footer() {
  const { fsMode } = useExperience()
  if (fsMode) return null
  return (
    <footer className="footer">
      <div className="footer-row">
        <span className="mono">VANTA X · 1.0.0 PRO</span>
        <span className="mono dim">Announced product. Interactive demos on this page are independent web simulations and do not control or represent the VST plugin.</span>
        <button
          className="egg-dot"
          aria-label="Hidden coordinates"
          onClick={() => unlockEgg('footer', 'x:0 · y:0 · z:∞ — you looked closely.')}
        >
          ·
        </button>
      </div>
    </footer>
  )
}
