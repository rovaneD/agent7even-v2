import type { Metadata } from 'next'
import { Instrument_Serif, Inter } from 'next/font/google'
import Link from 'next/link'
import CallMeForm from '../CallMeForm'
import { body, ink, muted, sans, serif } from '../voixStyles'

const serifFont = Instrument_Serif({ subsets: ['latin'], weight: '400', display: 'swap', variable: '--voix-serif' })
const sansFont = Inter({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--voix-sans' })

export const metadata: Metadata = {
  title: 'Have Voix call you — the AI front desk for med spas',
  description: 'Leave your number and Voix, the AI receptionist for med spas, calls you in about a minute.',
}

/** Short page for the flyer QR code and DMs: just the call-me form. ?s=flyer|dm tags the source. */
export default async function CallPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams
  const source = s === 'flyer' || s === 'dm' ? s : 'site'
  return (
    <main className={`${serifFont.variable} ${sansFont.variable}`} style={{ minHeight: '100vh', background: '#F3F4F6', fontFamily: sans, color: ink, display: 'flex', justifyContent: 'center', padding: '40px 18px' }}>
      <div style={{ width: '100%', maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <Link href="/voix" style={{ fontFamily: serif, fontSize: 30, color: ink, textDecoration: 'none' }}>Voix</Link>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h1 style={{ margin: 0, fontFamily: serif, fontWeight: 400, fontSize: 'clamp(38px, 9vw, 52px)', lineHeight: 1, letterSpacing: '-0.02em' }}>Hear Voix on your own phone.</h1>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.6, color: body }}>
            Voix is the AI front desk for med spas. Leave your number and it calls you in about a minute. Ask it anything.
          </p>
        </div>
        <CallMeForm source={source} />
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: muted }}>
          Want to see more first? <Link href="/voix" style={{ color: ink }}>See how Voix works</Link>, then try it free for 14 days.
        </p>
      </div>
    </main>
  )
}
