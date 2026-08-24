export const DELIVERY_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'IN_PROGRESS',
  'DELIVERED',
  'CANCELLED',
] as const

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number]

/**
 * Seule source de vérité du workflow. Toute transition absente d'ici est refusée.
 * Voir delivery.service.test.ts.
 */
export const ALLOWED_TRANSITIONS: Record<DeliveryStatus, readonly DeliveryStatus[]> = {
  PENDING: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
}

export function canTransition(from: DeliveryStatus, to: DeliveryStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to)
}

export interface GeoPoint {
  latitude: number
  longitude: number
  address?: string
}
