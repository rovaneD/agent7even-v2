import type { SupabaseClient } from '@supabase/supabase-js'
import { sendTransactionalEmail } from '@/lib/email/sendTransactionalEmail'
import { getNotifyEmail } from '@/lib/getNotifyEmail'
import { toE164, zonedTimeToUtc } from '@/lib/voix/appointments'
import { localHour } from '@/lib/voix/digest'
import type { RetellCall, RetellEvent } from '@/lib/voix/retell'
import { CALL_CONSENT_TEXT } from '@/lib/voix/callConsent'

/**
 * "Have Voix call me": a spa owner asks for a demo call and Voix's sales agent
 * calls them. Calls only numbers that asked, only 8am–9pm in the caller's time
 * zone, at most once a day per number, and never a number on the do-not-call list.
 */


const CALL_START_HOUR = 8
const CALL_END_HOUR = 21 // calls start before 9pm
const MORNING_HOUR = 9
const MAX_PER_IP_PER_HOUR = 3
const MAX_PER_DAY = 40 // all requests: a cost and abuse ceiling

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return /^[A-Za-z_]+\/[A-Za-z_\/-]+$/.test(tz)
  } catch {
    return false
  }
}

function localParts(tz: string, d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  )
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day), h: Number(p.hour) }
}

/** Now if it's 8am–9pm for the caller; otherwise the next 9am their time. */
export function nextCallTime(tz: string, now = new Date()): { at: Date; now: boolean } {
  const h = localHour(tz, now)
  if (h >= CALL_START_HOUR && h < CALL_END_HOUR) return { at: now, now: true }
  const p = localParts(tz, now)
  let at = zonedTimeToUtc(p.y, p.m, p.d, MORNING_HOUR, 0, tz)
  if (at.getTime() <= now.getTime()) at = new Date(at.getTime() + 24 * 3600 * 1000)
  return { at, now: false }
}

export function callTimeLabel(at: Date, tz: string): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long', hour: 'numeric', minute: '2-digit' }).format(at)
}

function salesAgentId(): string | null {
  return (process.env.VOIX_SALES_AGENT_ID ?? '').split(',').map((v) => v.trim()).filter(Boolean)[0] ?? null
}

function salesFromNumber(): string | null {
  return toE164(process.env.VOIX_SALES_FROM_NUMBER ?? process.env.NEXT_PUBLIC_VOIX_SALES_PHONE ?? '')
}

export type CallRequestInput = {
  contactName: string
  spaName: string | null
  phone: string // already E.164
  timeZone: string
  source: string
  ip: string | null
  userAgent: string | null
}

export type CallRequestResult =
  | { ok: true; status: 'calling'; }
  | { ok: true; status: 'queued'; whenLabel: string }
  | { ok: false; reason: 'already_called' | 'too_many' | 'busy' | 'blocked' | 'unavailable'; message: string }

export async function createCallRequest(supabase: SupabaseClient, input: CallRequestInput): Promise<CallRequestResult> {
  if (!salesAgentId() || !salesFromNumber() || !process.env.RETELL_API_KEY) {
    return { ok: false, reason: 'unavailable', message: 'Calls aren’t available right now. Please call us instead.' }
  }

  const { data: dnc } = await supabase.from('voix_do_not_call').select('phone').eq('phone', input.phone).maybeSingle()
  if (dnc) return { ok: false, reason: 'blocked', message: 'We can’t call this number. You’re welcome to call us instead.' }

  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  const { count: samePhone } = await supabase
    .from('voix_call_requests')
    .select('id', { count: 'exact', head: true })
    .eq('phone', input.phone)
    .gte('created_at', dayAgo)
    .neq('status', 'failed')
  if ((samePhone ?? 0) > 0) {
    return { ok: false, reason: 'already_called', message: 'We’ve already called this number today. You can call us back anytime.' }
  }

  if (input.ip) {
    const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString()
    const { count: sameIp } = await supabase
      .from('voix_call_requests')
      .select('id', { count: 'exact', head: true })
      .eq('ip', input.ip)
      .gte('created_at', hourAgo)
    if ((sameIp ?? 0) >= MAX_PER_IP_PER_HOUR) {
      return { ok: false, reason: 'too_many', message: 'Too many requests from here. Please try again later or call us.' }
    }
  }

  const { count: today } = await supabase
    .from('voix_call_requests')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', dayAgo)
  if ((today ?? 0) >= MAX_PER_DAY) {
    return { ok: false, reason: 'busy', message: 'We’re at capacity for demo calls today. Please call us instead.' }
  }

  const when = nextCallTime(input.timeZone)
  const { data: row, error } = await supabase
    .from('voix_call_requests')
    .insert({
      contact_name: input.contactName,
      spa_name: input.spaName,
      phone: input.phone,
      time_zone: input.timeZone,
      consent_text: CALL_CONSENT_TEXT,
      consent_at: new Date().toISOString(),
      source: input.source,
      ip: input.ip,
      user_agent: input.userAgent,
      status: 'queued',
      scheduled_for: when.at.toISOString(),
    })
    .select('*')
    .single()
  if (error || !row) throw new Error(error?.message ?? 'Could not save the request')

  await logProspect(supabase, row as CallRequestRow).catch((err) => console.error('[voix/call-me] prospect log failed:', err))
  await notifyTeam(row as CallRequestRow, when.now ? 'calling now' : `queued for ${callTimeLabel(when.at, input.timeZone)} their time`).catch(
    (err) => console.error('[voix/call-me] team email failed:', err),
  )

  if (!when.now) return { ok: true, status: 'queued', whenLabel: callTimeLabel(when.at, input.timeZone) }
  await placeDemoCall(supabase, row as CallRequestRow)
  return { ok: true, status: 'calling' }
}

type CallRequestRow = {
  id: string
  contact_name: string
  spa_name: string | null
  phone: string
  time_zone: string
  status: string
  scheduled_for: string
}

/** Places the call and records the result on the row. Never throws. */
export async function placeDemoCall(supabase: SupabaseClient, row: CallRequestRow): Promise<void> {
  const now = new Date()
  const h = localHour(row.time_zone, now)
  if (h < CALL_START_HOUR || h >= CALL_END_HOUR) {
    await supabase.from('voix_call_requests').update({ scheduled_for: nextCallTime(row.time_zone, now).at.toISOString(), updated_at: now.toISOString() }).eq('id', row.id)
    return
  }
  const { data: dnc } = await supabase.from('voix_do_not_call').select('phone').eq('phone', row.phone).maybeSingle()
  if (dnc) {
    await supabase.from('voix_call_requests').update({ status: 'blocked', updated_at: now.toISOString() }).eq('id', row.id)
    return
  }
  // Claim the row so two runs never call twice.
  const { data: claimed } = await supabase
    .from('voix_call_requests')
    .update({ status: 'calling', updated_at: now.toISOString() })
    .eq('id', row.id)
    .eq('status', 'queued')
    .select('id')
  if (!claimed?.length) return

  try {
    const first = row.contact_name.split(/\s+/)[0]
    const begin = `Hi${first ? ` ${first}` : ''}, this is Voix, the AI front desk from Agent7even. You asked for a call on our website, so here I am. Just so you know, I'm an AI and this call is recorded. Is now still a good time?`
    const res = await fetch('https://api.retellai.com/v2/create-phone-call', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RETELL_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from_number: salesFromNumber(),
        to_number: row.phone,
        override_agent_id: salesAgentId(),
        agent_override: { retell_llm: { start_speaker: 'agent', begin_message: begin } },
        retell_llm_dynamic_variables: {
          call_purpose: 'demo_request',
          client_name: row.contact_name,
          spa_name: row.spa_name ?? '',
        },
        metadata: { kind: 'demo_request', voix_call_request_id: row.id },
      }),
    })
    const body = (await res.json().catch(() => ({}))) as { call_id?: string; message?: string; error_message?: string }
    if (!res.ok || !body.call_id) throw new Error(body.message || body.error_message || `Retell returned ${res.status}`)
    await supabase.from('voix_call_requests').update({ call_id: body.call_id, updated_at: new Date().toISOString() }).eq('id', row.id)
  } catch (err) {
    const msg = err instanceof Error ? err.message.slice(0, 300) : String(err)
    console.error('[voix/call-me] call failed:', msg)
    await supabase.from('voix_call_requests').update({ status: 'failed', error: msg, updated_at: new Date().toISOString() }).eq('id', row.id)
  }
}

/** Hourly: calls queued for the morning. */
export async function placeDueCallRequests(supabase: SupabaseClient): Promise<number> {
  const { data } = await supabase
    .from('voix_call_requests')
    .select('id, contact_name, spa_name, phone, time_zone, status, scheduled_for')
    .eq('status', 'queued')
    .lte('scheduled_for', new Date().toISOString())
    .order('scheduled_for')
    .limit(10)
  for (const row of (data ?? []) as CallRequestRow[]) await placeDemoCall(supabase, row)
  return data?.length ?? 0
}

const NOT_REACHED = new Set(['dial_no_answer', 'dial_busy', 'dial_failed'])

/** Webhook: the demo call's result. Returns true when the event belonged to a call-me request. */
export async function recordCallRequestResult(supabase: SupabaseClient, event: RetellEvent, call: RetellCall): Promise<boolean> {
  if (call.metadata?.kind !== 'demo_request') return false
  const id = typeof call.metadata?.voix_call_request_id === 'string' ? call.metadata.voix_call_request_id : null
  if (!id) return true
  const now = new Date().toISOString()
  if (event === 'call_ended') {
    const reason = call.disconnection_reason ?? ''
    const voicemail = reason === 'voicemail_reached' || reason === 'machine_detected' || call.call_analysis?.in_voicemail === true
    const status = voicemail ? 'voicemail' : NOT_REACHED.has(reason) ? 'no_answer' : 'completed'
    await supabase.from('voix_call_requests').update({ status, call_id: call.call_id ?? null, updated_at: now }).eq('id', id).in('status', ['calling', 'queued'])
  }
  if (event === 'call_analyzed') {
    const c = (call.call_analysis?.custom_analysis_data ?? {}) as Record<string, unknown>
    const optedOut = c.do_not_call === true || String(c.do_not_call).toLowerCase() === 'true'
    const patch: Record<string, unknown> = { summary: call.call_analysis?.call_summary?.slice(0, 2000) ?? null, updated_at: now }
    if (optedOut) {
      patch.status = 'opted_out'
      const { data: row } = await supabase.from('voix_call_requests').select('phone').eq('id', id).maybeSingle()
      if (row?.phone) await supabase.from('voix_do_not_call').upsert({ phone: row.phone, reason: 'Said they did not ask for the call' })
    }
    await supabase.from('voix_call_requests').update(patch).eq('id', id)
  }
  return true
}

/** The spa lands in the Outreach tab (or its existing row is updated). */
async function logProspect(supabase: SupabaseClient, row: CallRequestRow) {
  const note = `Asked for a Voix demo call on the site, ${new Date().toISOString().slice(0, 10)}.`
  const { data: existing } = await supabase.from('voix_prospects').select('id, notes').eq('phone', row.phone).maybeSingle()
  if (existing) {
    await supabase
      .from('voix_prospects')
      .update({ status: 'demo', notes: `${existing.notes ?? ''}\n\n${note}`.trim(), updated_at: new Date().toISOString() })
      .eq('id', existing.id)
    return
  }
  await supabase.from('voix_prospects').insert({
    spa_name: row.spa_name || `${row.contact_name} (spa not given)`,
    contact_name: row.contact_name,
    phone: row.phone,
    channel: 'phone',
    status: 'demo',
    notes: note,
  })
}

async function notifyTeam(row: CallRequestRow, when: string) {
  await sendTransactionalEmail({
    to: await getNotifyEmail(),
    subject: `Voix demo call — ${row.spa_name || row.contact_name} (${when})`,
    title: 'Someone asked Voix to call them',
    body: [`Name: ${row.contact_name}`, `Spa: ${row.spa_name || 'not given'}`, `Phone: ${row.phone}`, `Time zone: ${row.time_zone}`, `Call: ${when}`].join('\n'),
    link: '/voix/app/admin?view=outreach',
    ctaLabel: 'Open Outreach →',
  })
}
