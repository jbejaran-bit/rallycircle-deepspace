import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import CourtsPage from '../pages/(app)/(protected)/courts'
import { courts, distanceMiles, findCourt, matchesCourt, rankCourts } from './courts'

describe('court discovery', () => {
  it('starts with the general court finder and keeps featured booking links available without map tiles', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <main><CourtsPage /></main>
      </MemoryRouter>,
    )

    expect(html.match(/<main\b/g)).toHaveLength(1)
    expect(html).toContain('<h1')
    expect(html).toContain('id="court-tab-nearby" aria-controls="court-source-nearby" tabindex="0" aria-selected="true"')
    expect(html).toContain('Search any city or neighbourhood')
    expect(html).toContain('City or neighbourhood')
    expect(html).toContain('Explore by city')
    expect(html).toContain('New York')
    expect(html).toContain('San Diego')
    expect(html).toContain('Featured Pittsburgh courts')
    expect(html).toContain('aria-label="Pittsburgh courts"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('Schenley Oval Tennis Courts')
    expect(html).toContain('Use a different court or address')
    const rallyLink = [...html.matchAll(/href="([^"]+)"/g)].map(match => match[1].replaceAll('&amp;', '&')).find(href => href.startsWith('/rallies?') && new URL(href, 'https://rally.example').searchParams.get('court') === 'schenley')!
    const rally = new URL(rallyLink, 'https://rally.example')
    expect(rally.searchParams.get('court')).toBe('schenley')
    expect(rally.searchParams.get('lat')).toBe(String(courts[0].lat))
    expect(rally.searchParams.get('lng')).toBe(String(courts[0].lng))
    expect(rally.searchParams.get('placeSource')).toBe('featured')
    expect(rally.searchParams.get('address')).toBe(courts[0].area)
    expect(html).toContain('https://pittsburgh.recdesk.com/Community/Facility')
    expect(html).toContain('rel="noopener noreferrer"')
  })

  it('returns no court prefill for missing and unknown court IDs', () => {
    expect(findCourt(null)).toBeUndefined()
    expect(findCourt('not-in-the-dataset')).toBeUndefined()
  })

  it('returns zero at the venue and a positive distance for another court', () => {
    const origin = findCourt('schenley')!
    const other = findCourt('frick')!
    expect(distanceMiles(origin, origin)).toBe(0)
    expect(distanceMiles(origin, other)).toBeGreaterThan(0)
    expect(distanceMiles(origin, other)).toBeCloseTo(distanceMiles(other, origin))
  })
})

it('finds courts by case-insensitive name and area terms', () => {
  const venue = findCourt('frick')!
  expect(matchesCourt(venue, '  CLAY   Regent ')).toBe(true)
  expect(matchesCourt(venue, 'Downtown')).toBe(false)
  expect(matchesCourt(venue, '')).toBe(true)
})

it('keeps court map pin numbering in the same nearest-first list order', () => {
  const nearestHighland = findCourt('highland')!
  const ranked = rankCourts(courts, nearestHighland)
  expect(ranked[0].court.id).toBe('highland')
  expect(ranked[0].distance).toBe(0)
  expect(ranked.map(item => item.distance)).toEqual(
    [...ranked.map(item => item.distance)].sort((a, b) => (a ?? 0) - (b ?? 0)),
  )
  expect(rankCourts(courts).map(item => item.court.id)).toEqual(courts.map(court => court.id))
})
