/**
 * Guest demo sample data + local-only RSVP simulation.
 *
 * Everything here is fictional and static: the /demo page renders at the top
 * level of src/pages/, outside the DeepSpace auth/record providers, so it
 * makes no network calls, reads no real sessions, and saves nothing. Player
 * names are labelled "(sample)" and court names reuse the public featured
 * venues from src/lib/courts.ts. Times are weekday labels, not real dates,
 * so the page prerenders deterministically.
 *
 * The capacity/waitlist rules mirror the real command room's contract
 * (src/server/rally-command-room.ts): a "going" RSVP on a full session joins
 * the waitlist instead of overfilling it. This module is a demonstration of
 * that behaviour, not a second implementation of record — the server stays
 * the authority for real sessions.
 */

export type DemoRsvpStatus = 'going' | 'maybe' | 'waitlist' | null

export interface DemoSession {
  id: string
  title: string
  court: string
  area: string
  whenLabel: string
  format: 'Singles' | 'Doubles'
  level: string
  capacity: number
  /** Fictional sample players, already confirmed. Length never exceeds capacity. */
  going: string[]
  maybe: string[]
  waitlist: string[]
}

export const DEMO_SESSIONS: DemoSession[] = [
  {
    id: 'demo-schenley-doubles',
    title: 'Saturday morning doubles',
    court: 'Schenley Oval Tennis Courts',
    area: 'Schenley Park, Pittsburgh',
    whenLabel: 'Saturday · 10:00 AM · 90 minutes',
    format: 'Doubles',
    level: 'Intermediate',
    capacity: 4,
    going: ['Alex (sample)', 'Priya (sample)', 'Sam (sample)'],
    maybe: ['Jordan (sample)'],
    waitlist: [],
  },
  {
    id: 'demo-highland-singles',
    title: 'After-work singles ladder hit',
    court: 'Highland Park Tennis Courts',
    area: 'Stanton Avenue, Pittsburgh',
    whenLabel: 'Wednesday · 6:30 PM · 60 minutes',
    format: 'Singles',
    level: 'All levels',
    capacity: 2,
    going: ['Maya (sample)', 'Leo (sample)'],
    maybe: [],
    waitlist: ['Nina (sample)'],
  },
  {
    id: 'demo-frick-beginners',
    title: 'Beginner-friendly rally practice',
    court: 'Frick Park Clay Courts',
    area: 'Regent Square, Pittsburgh',
    whenLabel: 'Sunday · 9:00 AM · 2 hours',
    format: 'Doubles',
    level: 'Beginner',
    capacity: 8,
    going: ['Chris (sample)', 'Taylor (sample)'],
    maybe: ['Robin (sample)', 'Jamie (sample)'],
    waitlist: [],
  },
]

/** Confirmed count including the guest's own local RSVP, if any. */
export function demoGoingCount(session: DemoSession, guest: DemoRsvpStatus): number {
  return session.going.length + (guest === 'going' ? 1 : 0)
}

export function demoSpotsLeft(session: DemoSession, guest: DemoRsvpStatus): number {
  return Math.max(0, session.capacity - demoGoingCount(session, guest))
}

export function demoWaitlistCount(session: DemoSession, guest: DemoRsvpStatus): number {
  return session.waitlist.length + (guest === 'waitlist' ? 1 : 0)
}

/**
 * Resolve a guest RSVP tap to the status the real app would record.
 * Asking for "going" on a full session waitlists instead of overfilling;
 * asking again for the current status is a no-op. Pure and local: nothing
 * is persisted or sent anywhere.
 */
export function resolveDemoRsvp(
  session: DemoSession,
  current: DemoRsvpStatus,
  requested: Exclude<DemoRsvpStatus, null>,
): DemoRsvpStatus {
  if (requested === 'going' && current !== 'going' && demoSpotsLeft(session, current) === 0) {
    return 'waitlist'
  }
  return requested
}
