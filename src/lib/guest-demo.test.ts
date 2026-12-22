import { describe, expect, it } from 'vitest'
import {
  DEMO_SESSIONS,
  demoGoingCount,
  demoSpotsLeft,
  demoWaitlistCount,
  resolveDemoRsvp,
} from './guest-demo'

describe('guest demo sample data', () => {
  it('is clearly fictional: every sample player is labelled', () => {
    for (const session of DEMO_SESSIONS) {
      for (const name of [...session.going, ...session.maybe, ...session.waitlist]) {
        expect(name).toContain('(sample)')
      }
    }
  })

  it('never starts over capacity, and includes one full session with a waitlist', () => {
    for (const session of DEMO_SESSIONS) {
      expect(session.going.length).toBeLessThanOrEqual(session.capacity)
    }
    const full = DEMO_SESSIONS.filter((s) => s.going.length === s.capacity)
    expect(full.length).toBeGreaterThan(0)
    expect(full.some((s) => s.waitlist.length > 0)).toBe(true)
  })

  it('uses weekday labels, not real dates, so prerendering is deterministic', () => {
    for (const session of DEMO_SESSIONS) {
      expect(session.whenLabel).not.toMatch(/\d{4}|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/)
    }
  })
})

describe('guest demo RSVP simulation', () => {
  const open = DEMO_SESSIONS.find((s) => s.going.length < s.capacity)!
  const full = DEMO_SESSIONS.find((s) => s.going.length === s.capacity)!

  it('confirms going while spots remain and counts the guest', () => {
    expect(resolveDemoRsvp(open, null, 'going')).toBe('going')
    expect(demoGoingCount(open, 'going')).toBe(open.going.length + 1)
    expect(demoSpotsLeft(open, 'going')).toBe(open.capacity - open.going.length - 1)
  })

  it('waitlists instead of overfilling a full session', () => {
    expect(resolveDemoRsvp(full, null, 'going')).toBe('waitlist')
    expect(resolveDemoRsvp(full, 'maybe', 'going')).toBe('waitlist')
    expect(demoGoingCount(full, 'waitlist')).toBe(full.capacity)
    expect(demoWaitlistCount(full, 'waitlist')).toBe(full.waitlist.length + 1)
  })

  it('keeps maybe and waitlist requests as-is, and going is idempotent', () => {
    expect(resolveDemoRsvp(full, null, 'maybe')).toBe('maybe')
    expect(resolveDemoRsvp(open, null, 'waitlist')).toBe('waitlist')
    expect(resolveDemoRsvp(open, 'going', 'going')).toBe('going')
  })

  it('frees the guest spot when they switch away from going', () => {
    const before = demoSpotsLeft(open, 'going')
    expect(resolveDemoRsvp(open, 'going', 'maybe')).toBe('maybe')
    expect(demoSpotsLeft(open, 'maybe')).toBe(before + 1)
  })
})
