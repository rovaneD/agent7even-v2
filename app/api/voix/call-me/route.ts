import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { toE164 } from '@/lib/voix/appointments'
import { createCallRequest, isValidTimeZone } from '@/lib/voix/callRequests'

const clean = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

function clientIp(req: Request): string | null {
  const fwd = req.headers.get('x-forwarded-for')
  return (fwd ? fwd.split(',')[0]?.trim() : req.headers.get('x-real-ip')?.trim()) || null
}

/** Public: "Have Voix call me". Voix's sales agent calls the number the person gives. */
export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  // Honeypot filled → pretend success, call nobody.
  if (clean(body.website)) return NextResponse.json({ ok: true, status: 'calling' })

  const name = clean(body.name)
  const spa = clean(body.spa)
  const phone = toE164(clean(body.phone, 40))
  const tzIn = clean(body.timeZone, 60)
  const source = ['site', 'flyer', 'dm'].includes(clean(body.source, 10)) ? clean(body.source, 10) : 'site'

  if (body.consent !== true) return NextResponse.json({ error: 'Please tick the box so we can call you.' }, { status: 400 })
  if (!name) return NextResponse.json({ error: 'Please add your name.' }, { status: 400 })
  if (!phone || !phone.startsWith('+1') || phone.length !== 12) {
    return NextResponse.json({ error: 'Please enter a US mobile or spa number.' }, { status: 400 })
  }
  const timeZone = tzIn && isValidTimeZone(tzIn) ? tzIn : 'America/Los_Angeles'

  try {
    const result = await createCallRequest(createServiceClient(), {
      contactName: name,
      spaName: spa || null,
      phone,
      timeZone,
      source,
      ip: clientIp(req),
      userAgent: req.headers.get('user-agent')?.slice(0, 300) ?? null,
    })
    if (!result.ok) return NextResponse.json({ error: result.message, reason: result.reason }, { status: 429 })
    return NextResponse.json(result)
  } catch (err) {
    console.error('[voix/call-me] failed:', err)
    return NextResponse.json({ error: 'We couldn’t place that call just now. Please call us instead.' }, { status: 500 })
  }
}
