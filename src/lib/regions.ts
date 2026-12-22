import { formatDistanceMiles, milesToKm } from './geo'

export type Edition = 'us' | 'es'
export interface CityPreset { city: string; region: string; country: string; lat: number; lng: number }
// Approximate city centres, not court locations. Real venues come from OpenStreetMap.
export const US_CITIES: readonly CityPreset[] = [
  {
    "city": "Pittsburgh",
    "region": "PA",
    "country": "United States",
    "lat": 40.4406,
    "lng": -79.9959
  },
  {
    "city": "New York",
    "region": "NY",
    "country": "United States",
    "lat": 40.7128,
    "lng": -74.006
  },
  {
    "city": "Boston",
    "region": "MA",
    "country": "United States",
    "lat": 42.3601,
    "lng": -71.0589
  },
  {
    "city": "Philadelphia",
    "region": "PA",
    "country": "United States",
    "lat": 39.9526,
    "lng": -75.1652
  },
  {
    "city": "Washington",
    "region": "DC",
    "country": "United States",
    "lat": 38.9072,
    "lng": -77.0369
  },
  {
    "city": "Chicago",
    "region": "IL",
    "country": "United States",
    "lat": 41.8781,
    "lng": -87.6298
  },
  {
    "city": "Miami",
    "region": "FL",
    "country": "United States",
    "lat": 25.7617,
    "lng": -80.1918
  },
  {
    "city": "Atlanta",
    "region": "GA",
    "country": "United States",
    "lat": 33.749,
    "lng": -84.388
  },
  {
    "city": "Austin",
    "region": "TX",
    "country": "United States",
    "lat": 30.2672,
    "lng": -97.7431
  },
  {
    "city": "Houston",
    "region": "TX",
    "country": "United States",
    "lat": 29.7604,
    "lng": -95.3698
  },
  {
    "city": "Dallas",
    "region": "TX",
    "country": "United States",
    "lat": 32.7767,
    "lng": -96.797
  },
  {
    "city": "Denver",
    "region": "CO",
    "country": "United States",
    "lat": 39.7392,
    "lng": -104.9903
  },
  {
    "city": "Los Angeles",
    "region": "CA",
    "country": "United States",
    "lat": 34.0522,
    "lng": -118.2437
  },
  {
    "city": "San Diego",
    "region": "CA",
    "country": "United States",
    "lat": 32.7157,
    "lng": -117.1611
  },
  {
    "city": "San Francisco",
    "region": "CA",
    "country": "United States",
    "lat": 37.7749,
    "lng": -122.4194
  },
  {
    "city": "Seattle",
    "region": "WA",
    "country": "United States",
    "lat": 47.6062,
    "lng": -122.3321
  }
]
export const ES_CITIES: readonly CityPreset[] = [
  {
    "city": "Madrid",
    "region": "Madrid",
    "country": "España",
    "lat": 40.4168,
    "lng": -3.7038
  },
  {
    "city": "Barcelona",
    "region": "Cataluña",
    "country": "España",
    "lat": 41.3874,
    "lng": 2.1686
  },
  {
    "city": "Valencia",
    "region": "Comunidad Valenciana",
    "country": "España",
    "lat": 39.4699,
    "lng": -0.3763
  },
  {
    "city": "Sevilla",
    "region": "Andalucía",
    "country": "España",
    "lat": 37.3891,
    "lng": -5.9845
  },
  {
    "city": "Cádiz",
    "region": "Andalucía",
    "country": "España",
    "lat": 36.5271,
    "lng": -6.2886
  },
  {
    "city": "Jerez de la Frontera",
    "region": "Andalucía",
    "country": "España",
    "lat": 36.685,
    "lng": -6.1261
  },
  {
    "city": "Málaga",
    "region": "Andalucía",
    "country": "España",
    "lat": 36.7213,
    "lng": -4.4214
  },
  {
    "city": "Marbella",
    "region": "Andalucía",
    "country": "España",
    "lat": 36.5101,
    "lng": -4.8824
  },
  {
    "city": "Granada",
    "region": "Andalucía",
    "country": "España",
    "lat": 37.1773,
    "lng": -3.5986
  },
  {
    "city": "Córdoba",
    "region": "Andalucía",
    "country": "España",
    "lat": 37.8882,
    "lng": -4.7794
  },
  {
    "city": "Alicante",
    "region": "Comunidad Valenciana",
    "country": "España",
    "lat": 38.3452,
    "lng": -0.481
  },
  {
    "city": "Murcia",
    "region": "Región de Murcia",
    "country": "España",
    "lat": 37.9922,
    "lng": -1.1307
  },
  {
    "city": "Bilbao",
    "region": "País Vasco",
    "country": "España",
    "lat": 43.263,
    "lng": -2.935
  },
  {
    "city": "Zaragoza",
    "region": "Aragón",
    "country": "España",
    "lat": 41.6488,
    "lng": -0.8891
  },
  {
    "city": "Palma",
    "region": "Islas Baleares",
    "country": "España",
    "lat": 39.5696,
    "lng": 2.6502
  },
  {
    "city": "Valladolid",
    "region": "Castilla y León",
    "country": "España",
    "lat": 41.6523,
    "lng": -4.7245
  },
  {
    "city": "A Coruña",
    "region": "Galicia",
    "country": "España",
    "lat": 43.3623,
    "lng": -8.4115
  },
  {
    "city": "Vigo",
    "region": "Galicia",
    "country": "España",
    "lat": 42.2406,
    "lng": -8.7207
  },
  {
    "city": "Santander",
    "region": "Cantabria",
    "country": "España",
    "lat": 43.4623,
    "lng": -3.8099
  },
  {
    "city": "Oviedo",
    "region": "Asturias",
    "country": "España",
    "lat": 43.3619,
    "lng": -5.8494
  },
  {
    "city": "Las Palmas de Gran Canaria",
    "region": "Canarias",
    "country": "España",
    "lat": 28.1235,
    "lng": -15.4363
  },
  {
    "city": "Santa Cruz de Tenerife",
    "region": "Canarias",
    "country": "España",
    "lat": 28.4636,
    "lng": -16.2518
  }
]
export const EDITION: Edition = 'us'
export const isSpain = (edition: Edition = EDITION) => edition === 'es'
export function citiesFor(edition: Edition = EDITION): readonly CityPreset[] { return isSpain(edition) ? ES_CITIES : US_CITIES }
export function cityLabel(city: CityPreset): string { return city.city + ', ' + city.region + ', ' + city.country }
export function displayDistance(miles: number, edition: Edition = EDITION): string {
  if (!isSpain(edition)) return formatDistanceMiles(miles)
  if (!Number.isFinite(miles) || miles < 0) return '—'
  return new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(milesToKm(miles)) + ' km'
}
