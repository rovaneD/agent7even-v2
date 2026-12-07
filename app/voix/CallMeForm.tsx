'use client'

import { useState, type CSSProperties, type FormEvent } from 'react'
import { trackEvent } from '@/lib/gtag'
import { CALL_CONSENT_TEXT } from '@/lib/voix/callConsent'
import { blue, body, ink, muted } from './voixStyles'

const field: CSSProperties = { font: 'inherit', fontSize: 15, padding: '13px 14px', border: '1px solid #E1E4EA', borderRadius: 10, background: '#F7F8FA', color: ink, width: '100%', boxSizing: 'border-box' }
const label: CSSProperties = { fontSize: 13, fontWeight: 500 }
const group: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6 }

type Done = { status: 'calling' } | { status: 'queued'; whenLabel: string }

/** "Have Voix call me": name, spa, number and a consent box. Voix's sales agent calls them. */
export default function CallMeForm({ source = 'site', style }: { source?: 'site' | 'flyer' | 'dm'; style?: CSSProperties }) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<Done | null>(null)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSending(true)
    setError('')
    const form = new FormData(e.currentTarget)
    const payload = {
      name: String(form.get('name') ?? ''),
      spa: String(form.get('spa') ?? ''),
      phone: String(form.get('phone') ?? ''),
      website: String(form.get('website') ?? ''),
      consent: form.get('consent') === 'on',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      source,
    }
    try {
      const res = await fetch('/api/voix/call-me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Something went wrong. Please try again.')
      trackEvent('voix_call_me', { source, status: json.status ?? '' })
      setDone(json.status === 'queued' ? { status: 'queued', whenLabel: json.whenLabel } : { status: 'calling' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const box: CSSProperties = { background: '#FFFFFF', borderRadius: 24, padding: 'clamp(22px, 4vw, 32px)', display: 'flex', flexDirection: 'column', gap: 16, ...style }

  if (done) {
    return (
      <div role="status" style={box}>
        <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 999, background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #C9D4FF 35%, #3355D6 100%)' }} />
        <h3 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>
          {done.status === 'calling' ? 'Voix is calling you now.' : `Voix will call you ${done.whenLabel}.`}
        </h3>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: body }}>
          {done.status === 'calling'
            ? 'Pick up in the next minute. Ask it anything: what it says to your callers, how booking works, or what it costs.'
            : 'It’s late where you are, so we’ll call in the morning, your time. Ask it anything: what it says to your callers, how booking works, or what it costs.'}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} aria-label="Have Voix call me" style={box}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h3 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Have Voix call you</h3>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: muted }}>Hear it on your own phone in about a minute. Ask it anything.</p>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ ...group, flex: '1 1 180px' }}>
          <label htmlFor={`cm-name-${source}`} style={label}>Your name</label>
          <input id={`cm-name-${source}`} name="name" type="text" autoComplete="name" required style={field} />
        </div>
        <div style={{ ...group, flex: '1 1 180px' }}>
          <label htmlFor={`cm-spa-${source}`} style={label}>Spa name</label>
          <input id={`cm-spa-${source}`} name="spa" type="text" autoComplete="organization" style={field} />
        </div>
      </div>
      <div style={group}>
        <label htmlFor={`cm-phone-${source}`} style={label}>Your phone number</label>
        <input id={`cm-phone-${source}`} name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="(555) 555-0123" required style={field} />
      </div>
      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 12, lineHeight: 1.5, color: muted, cursor: 'pointer' }}>
        <input type="checkbox" name="consent" required style={{ marginTop: 2, accentColor: blue, flex: '0 0 auto' }} />
        <span>{CALL_CONSENT_TEXT}</span>
      </label>
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor={`cm-website-${source}`}>Website</label>
        <input id={`cm-website-${source}`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit" disabled={sending} style={{ font: 'inherit', fontSize: 15, fontWeight: 500, background: ink, color: '#FFFFFF', border: 0, borderRadius: 999, padding: '15px 24px', minHeight: 50, cursor: sending ? 'wait' : 'pointer', opacity: sending ? 0.7 : 1 }}>
        {sending ? 'Calling…' : 'Call me now'}
      </button>
      {error && <p role="alert" style={{ margin: 0, fontSize: 13, color: '#B4232A' }}>{error}</p>}
      <p style={{ margin: 0, fontSize: 12, color: muted }}>US numbers only. One call, and we never add you to a call list.</p>
    </form>
  )
}
