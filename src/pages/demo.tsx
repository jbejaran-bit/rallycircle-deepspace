import { useState } from 'react'
import { Seo } from '@/components/Seo'
import { seo } from '@/seo'
import {
  DEMO_SESSIONS,
  demoGoingCount,
  demoSpotsLeft,
  demoWaitlistCount,
  resolveDemoRsvp,
  type DemoRsvpStatus,
  type DemoSession,
} from '@/lib/guest-demo'
import './landing.css'

/**
 * Guest demo — a top-level page, so it mounts no DeepSpace auth/record
 * providers (see src/pages/_app.tsx): no sign-in, no network calls, no real
 * sessions. Sample data and the RSVP simulation live in src/lib/guest-demo.ts
 * and state is local to this tab; reloading resets it. This is the page a
 * future independent host (docs/HOSTING.md) can serve to guests before any
 * account exists, and it works unchanged on the current DeepSpace host.
 */

const STATUS_LABEL: Record<Exclude<DemoRsvpStatus, null>, string> = {
  going: "You're in (demo)",
  maybe: 'Marked maybe (demo)',
  waitlist: "You're on the waitlist (demo)",
}

function DemoSessionCard({ session }: { session: DemoSession }) {
  const [guest, setGuest] = useState<DemoRsvpStatus>(null)
  const spotsLeft = demoSpotsLeft(session, guest)
  const full = spotsLeft === 0 && guest !== 'going'

  const choose = (requested: Exclude<DemoRsvpStatus, null>) =>
    setGuest((current) => resolveDemoRsvp(session, current, requested))

  return (
    <article className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">{session.title}</h2>
        <span className="text-sm text-muted-foreground">
          {session.format} · {session.level}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {session.court} — {session.area}
      </p>
      <p className="text-sm text-muted-foreground">{session.whenLabel}</p>

      <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">Going</dt>
          <dd className="text-xl font-bold">
            {demoGoingCount(session, guest)}/{session.capacity}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">Spots left</dt>
          <dd className="text-xl font-bold">{spotsLeft}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">Waitlist</dt>
          <dd className="text-xl font-bold">{demoWaitlistCount(session, guest)}</dd>
        </div>
      </dl>

      <p className="mt-3 text-sm text-muted-foreground">
        Sample players: {session.going.join(', ')}
        {session.maybe.length > 0 ? ` · maybe: ${session.maybe.join(', ')}` : ''}
        {session.waitlist.length > 0 ? ` · waitlist: ${session.waitlist.join(', ')}` : ''}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="tennis-primary"
          aria-pressed={guest === 'going' || guest === 'waitlist'}
          onClick={() => choose('going')}
        >
          {full ? 'Join waitlist' : "I'm going"}
        </button>
        <button
          type="button"
          className="tennis-secondary"
          aria-pressed={guest === 'maybe'}
          onClick={() => choose('maybe')}
        >
          Maybe
        </button>
        {guest !== null && (
          <button type="button" className="tennis-secondary" onClick={() => setGuest(null)}>
            Clear my RSVP
          </button>
        )}
      </div>
      {guest !== null && (
        <p role="status" className="mt-3 text-sm font-semibold">
          {STATUS_LABEL[guest]}
          {guest === 'waitlist'
            ? ' — in the real app you would be confirmed automatically if a spot opens.'
            : ''}
        </p>
      )}
    </article>
  )
}

export default function GuestDemoPage() {
  return (
    <main className="tennis-landing" data-testid="guest-demo">
      <Seo {...seo} title="Guest demo | RallyCircle" path="/demo" />
      <header className="tennis-frame tennis-header">
        <a href="/" className="tennis-wordmark" aria-label="RallyCircle home">
          <span className="tennis-mark" aria-hidden="true" /> RallyCircle
        </a>
        <nav aria-label="Public navigation">
          <a href="/games" className="tennis-account">Find a game</a>
        </nav>
      </header>

      <section className="tennis-frame max-w-3xl space-y-6 py-12">
        <div className="space-y-3">
          <h1 className="font-serif text-4xl">Try RallyCircle as a guest</h1>
          <p role="note" className="rounded-lg border border-border bg-secondary p-4 leading-relaxed">
            <strong>Guest demo with sample data.</strong> These sessions and players are
            fictional, no account is needed, and nothing you tap here is saved or sent
            anywhere — it only simulates how RSVPs, capacity, and the waitlist behave.
            Reloading the page resets it.
          </p>
        </div>

        {DEMO_SESSIONS.map((session) => (
          <DemoSessionCard key={session.id} session={session} />
        ))}

        <p className="leading-relaxed text-muted-foreground">
          Ready for real sessions? <a className="underline" href="/games">Find a game</a> or{' '}
          <a className="underline" href="/rallies?create=1">create a rally</a> — those pages ask
          you to sign in so hosts and players can coordinate for real.
        </p>
      </section>

      <footer className="tennis-frame tennis-footer">
        <a href="/" className="tennis-wordmark">RallyCircle</a>
        <a href="/privacy">Privacy and help</a>
      </footer>
    </main>
  )
}
