import { Types } from 'mongoose'
import { AppError } from '../../utils/AppError'
import { nextSequence } from '../../utils/counter'
import { Client } from '../clients/client.model'
import { driverService } from '../drivers/driver.service'
import { Establishment } from '../establishments/establishment.model'
import { domainEvents } from '../realtime/events'
import type { DeliveryDoc } from './delivery.model'
import { deliveryRepository, type DeliveryDto, type DeliveryFilters } from './delivery.repository'
import { canTransition, type DeliveryStatus, type GeoPoint } from './delivery.types'

export const DELIVERY_REFERENCE_SEQUENCE = 'delivery.reference'
export const REFERENCE_START = 1023

export interface CreateDeliveryInput {
  clientId?: string
  client?: { name: string; phone?: string }
  pickupLocation?: GeoPoint
  deliveryLocation: GeoPoint
}

/** Effets de bord datés, un seul endroit. */
const TIMESTAMP_FIELD: Record<DeliveryStatus, keyof DeliveryDoc | null> = {
  PENDING: null,
  ACCEPTED: 'acceptedAt',
  IN_PROGRESS: 'startedAt',
  DELIVERED: 'deliveredAt',
  CANCELLED: 'cancelledAt',
}

async function resolveClientId(input: CreateDeliveryInput): Promise<Types.ObjectId> {
  if (input.clientId) {
    if (!Types.ObjectId.isValid(input.clientId)) throw AppError.notFound('Client')
    const exists = await Client.exists({ _id: input.clientId })
    if (!exists) throw AppError.notFound('Client')
    return new Types.ObjectId(input.clientId)
  }

  if (!input.client) {
    throw AppError.badRequest('CLIENT_REQUIRED', 'clientId ou client est obligatoire.')
  }

  const created = await Client.create(input.client)
  return created._id
}

export const deliveryService = {
  list(establishmentId: string, filters: DeliveryFilters): Promise<DeliveryDto[]> {
    return deliveryRepository.findMany(establishmentId, filters)
  },

  async getById(id: string): Promise<DeliveryDto> {
    const delivery = await deliveryRepository.findById(id)
    if (!delivery) throw AppError.notFound('Livraison')
    return delivery
  },

  async create(establishmentId: string, input: CreateDeliveryInput): Promise<DeliveryDto> {
    const establishment = await Establishment.findById(establishmentId).lean()
    if (!establishment) throw AppError.notFound('Établissement')

    const clientId = await resolveClientId(input)

    const delivery = await deliveryRepository.create({
      reference: await nextSequence(DELIVERY_REFERENCE_SEQUENCE, REFERENCE_START),
      establishmentId: new Types.ObjectId(establishmentId),
      clientId,
      pickupLocation: input.pickupLocation ?? {
        ...establishment.location,
        address: establishment.address,
      },
      deliveryLocation: input.deliveryLocation,
      status: 'PENDING',
    })

    domainEvents.emit('delivery:created', delivery)
    return delivery
  },

  async assignDriver(id: string, driverId: string): Promise<DeliveryDto> {
    const delivery = await deliveryService.getById(id)

    if (delivery.status === 'DELIVERED' || delivery.status === 'CANCELLED') {
      throw AppError.conflict(
        'DELIVERY_CLOSED',
        'Impossible d\'affecter un livreur à une livraison terminée ou annulée.',
      )
    }

    await driverService.getById(driverId)

    const updated = await deliveryRepository.update(id, {
      driverId: new Types.ObjectId(driverId),
    })
    if (!updated) throw AppError.notFound('Livraison')

    domainEvents.emit('delivery:driver-assigned', updated)
    return updated
  },

  /**
   * Unique porte d'entrée des changements de statut.
   * `driverId` permet d'affecter et d'accepter en une seule requête.
   */
  async changeStatus(id: string, next: DeliveryStatus, driverId?: string): Promise<DeliveryDto> {
    const delivery = await deliveryService.getById(id)

    if (!canTransition(delivery.status, next)) {
      throw AppError.conflict(
        'INVALID_TRANSITION',
        `Transition ${delivery.status} → ${next} interdite.`,
      )
    }

    if (driverId) await deliveryService.assignDriver(id, driverId)

    const assignedDriverId = driverId ?? delivery.driver?.id
    if (next === 'ACCEPTED' && !assignedDriverId) {
      throw AppError.badRequest('DRIVER_REQUIRED', 'Un livreur doit être affecté avant acceptation.')
    }

    const field = TIMESTAMP_FIELD[next]
    const patch: Partial<DeliveryDoc> = { status: next }
    if (field) Object.assign(patch, { [field]: new Date() })

    const updated = await deliveryRepository.update(id, patch)
    if (!updated) throw AppError.notFound('Livraison')

    if (assignedDriverId) {
      if (next === 'ACCEPTED') await driverService.setStatus(assignedDriverId, 'BUSY')
      if (next === 'DELIVERED' || next === 'CANCELLED') {
        await driverService.setStatus(assignedDriverId, 'AVAILABLE')
      }
    }

    domainEvents.emit('delivery:status-updated', updated)
    return updated
  },

  /**
   * Appelé par la gateway temps réel à chaque position reçue.
   * L'entrée vient d'un socket : on vérifie que le livreur est bien affecté à cette livraison.
   */
  async recordDriverLocation(
    deliveryId: string,
    driverId: string,
    location: { latitude: number; longitude: number },
  ): Promise<void> {
    const delivery = await deliveryService.getById(deliveryId)

    if (delivery.driver?.id !== driverId) {
      throw AppError.badRequest(
        'DRIVER_NOT_ASSIGNED',
        "Ce livreur n'est pas affecté à cette livraison.",
      )
    }

    await driverService.updateLocation(driverId, location)

    domainEvents.emit('delivery:location-updated', {
      establishmentId: delivery.establishmentId,
      deliveryId,
      driverId,
      latitude: location.latitude,
      longitude: location.longitude,
      timestamp: new Date().toISOString(),
    })
  },
}
