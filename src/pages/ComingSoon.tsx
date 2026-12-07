import { useState } from 'react'
import { ArrowRight } from 'lucide-react'

const ENDPOINT = import.meta.env.VITE_NEWSLETTER_ENDPOINT as string | undefined
type State = { kind: 'idle' } | { kind: 'error'; msg: string } | { kind: 'sent' } | { kind: 'nobackend' }

export default function ComingSoon() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<State>({ kind: 'idle' })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setState({ kind: 'error', msg: 'Please enter a valid email address.' })
      return
    }
    if (!ENDPOINT) {
      setState({ kind: 'nobackend' })
      return
    }
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }) })
      if (!r.ok) throw new Error()
      setState({ kind: 'sent' })
      setEmail('')
    } catch {
      setState({ kind: 'error', msg: 'Could not reach the signup service. Please try again later.' })
    }
  }

  return (
    <div className="soon">
      <h3 className="soon-title" data-reveal>VANTA X</h3>
      <p className="soon-sub" data-reveal>COMING SOON.</p>
      <p className="soon-tag mono" data-reveal>BEYOND THE KNOWN.</p>
      <form className="soon-form" onSubmit={submit} noValidate data-reveal>
        <label htmlFor="email" className="mono dim">GET LAUNCH NEWS</label>
        <div className="soon-field">
          <input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setState({ kind: 'idle' }) }} autoComplete="email" />
          <button className="btn" type="submit">Notify me <ArrowRight size={14} /></button>
        </div>
        <p className="soon-msg mono" role="status" aria-live="polite">
          {state.kind === 'error' && state.msg}
          {state.kind === 'sent' && 'Thanks — you are on the list.'}
          {state.kind === 'nobackend' && 'Signup is not connected to a backend yet. Your email was NOT saved or sent.'}
        </p>
      </form>
    </div>
  )
}
