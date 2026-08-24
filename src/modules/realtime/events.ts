import { EventEmitter } from 'node:events'
import type { DeliveryDto } from '../deliveries/delivery.repository'

export interface LocationUpdate {
  establishmentId: string
  deliveryId: string
  driverId: string
  latitude: number
  longitude: number
  timestamp: string
}

interface DomainEventMap {
  'delivery:created': DeliveryDto
  'delivery:status-updated': DeliveryDto
  'delivery:driver-assigned': DeliveryDto
  'delivery:location-updated': LocationUpdate
}

const emitter = new EventEmitter()

/**
 * Découple les services du transport : les services publient ici,
 * la gateway Socket.IO s'abonne. Aucun service n'importe `io`.
 */
export const domainEvents = {
  emit<K extends keyof DomainEventMap>(event: K, payload: DomainEventMap[K]): void {
    emitter.emit(event, payload)
  },

  on<K extends keyof DomainEventMap>(
    event: K,
    listener: (payload: DomainEventMap[K]) => void,
  ): void {
    emitter.on(event, listener as (payload: unknown) => void)
  },
}

export type DomainEventName = keyof DomainEventMap
