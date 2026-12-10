import type { Role } from './constants'

export interface NavItem {
  path: string
  label: string
  roles?: Role[]
  devOnly?: boolean
}

export const nav: NavItem[] = [
  { path: '/dashboard', label: 'Mi panel' },
  { path: '/courts', label: 'Pistas' },
  { path: '/games', label: 'Buscar partidos' },
  { path: '/rallies', label: 'Mis partidos' },
  { path: '/settings', label: 'Cuenta' },
]
