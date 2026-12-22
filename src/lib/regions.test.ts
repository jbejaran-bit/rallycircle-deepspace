import { describe, expect, it } from 'vitest'
import { citiesFor, cityLabel, displayDistance } from './regions'
import { isValidLatLng } from './geo'

describe('regional city presets', () => {
  it('has unique valid city centres for both editions', () => {
    for (const edition of ['us', 'es'] as const) {
      const cities = citiesFor(edition)
      expect(cities.length).toBeGreaterThan(10)
      expect(new Set(cities.map(cityLabel)).size).toBe(cities.length)
      expect(cities.every(isValidLatLng)).toBe(true)
    }
  })
  it('includes Pittsburgh and Cádiz without confusing countries', () => {
    expect(citiesFor('us').some(c => c.city === 'Pittsburgh')).toBe(true)
    expect(citiesFor('es').some(c => c.city === 'Cádiz')).toBe(true)
    expect(citiesFor('es').every(c => c.country === 'España')).toBe(true)
    expect(citiesFor('us').every(c => c.country === 'United States')).toBe(true)
  })
  it('uses miles in the US and kilometres in Spain', () => {
    expect(displayDistance(10, 'us')).toBe('10.0 mi')
    expect(displayDistance(10, 'es')).toBe('16,1 km')
    expect(displayDistance(-1, 'es')).toBe('—')
  })
})
