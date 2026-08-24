import { Types, type QueryFilter } from 'mongoose'
import type { ClientDoc } from '../clients/client.model'
import type { DriverDoc } from '../drivers/driver.model'
import { toDriverDto, type DriverDto } from '../drivers/driver.mapper'
import { Delivery, type DeliveryDoc } from './delivery.model'
import type { DeliveryStatus, GeoPoint } from './delivery.types'

export interface DeliveryDto {
  id: string
  reference: number
  establishmentId: string
  client: { id: string; name: string; phone?: string }
  driver: DriverDto | null
  pickupLocation: GeoPoint
  deliveryLocation: GeoPoint
  status: DeliveryStatus
  createdAt: string
  acceptedAt?: string
  startedAt?: string
  deliveredAt?: string
  cancelledAt?: string
}

export interface DeliveryFilters {
  status?: DeliveryStatus
  driverId?: string
  from?: Date
  to?: Date
}

type Populated = Omit<DeliveryDoc, 'clientId' | 'driverId'> & {
  _id: Types.ObjectId
  clientId: (ClientDoc & { _id: Types.ObjectId }) | null
  driverId: (DriverDoc & { _id: Types.ObjectId }) | null
}

const iso = (d?: Date | null): string | undefined => (d ? d.toISOString() : undefined)

function toDto(doc: Populated): DeliveryDto {
  return {
    id: doc._id.toString(),
    reference: doc.reference,
    establishmentId: doc.establishmentId.toString(),
    client: doc.clientId
      ? { id: doc.clientId._id.toString(), name: doc.clientId.name, phone: doc.clientId.phone }
      : { id: '', name: 'Client supprimé' },
    driver: doc.driverId ? toDriverDto(doc.driverId) : null,
    pickupLocation: doc.pickupLocation,
    deliveryLocation: doc.deliveryLocation,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    acceptedAt: iso(doc.acceptedAt),
    startedAt: iso(doc.startedAt),
    deliveredAt: iso(doc.deliveredAt),
    cancelledAt: iso(doc.cancelledAt),
  }
}

async function query(filter: QueryFilter<DeliveryDoc>): Promise<DeliveryDto[]> {
  const docs = await Delivery.find(filter)
    .sort({ createdAt: -1 })
    .populate('clientId')
    .populate('driverId')
    .lean()

  return (docs as unknown as Populated[]).map(toDto)
}

async function queryOne(filter: QueryFilter<DeliveryDoc>): Promise<DeliveryDto | null> {
  const doc = await Delivery.findOne(filter).populate('clientId').populate('driverId').lean()
  return doc ? toDto(doc as unknown as Populated) : null
}

export const deliveryRepository = {
  async findMany(establishmentId: string, filters: DeliveryFilters): Promise<DeliveryDto[]> {
    const createdAt = {
      ...(filters.from ? { $gte: filters.from } : {}),
      ...(filters.to ? { $lte: filters.to } : {}),
    }

    return query({
      establishmentId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.driverId ? { driverId: filters.driverId } : {}),
      ...(filters.from || filters.to ? { createdAt } : {}),
    })
  },

  findById(id: string): Promise<DeliveryDto | null> {
    if (!Types.ObjectId.isValid(id)) return Promise.resolve(null)
    return queryOne({ _id: id })
  },

  async create(data: Omit<DeliveryDoc, 'createdAt' | 'updatedAt'>): Promise<DeliveryDto> {
    const created = await Delivery.create(data)
    const dto = await queryOne({ _id: created._id })
    if (!dto) throw new Error('Livraison créée mais introuvable.')
    return dto
  },

  async update(id: string, patch: Partial<DeliveryDoc>): Promise<DeliveryDto | null> {
    if (!Types.ObjectId.isValid(id)) return null
    await Delivery.updateOne({ _id: id }, { $set: patch })
    return queryOne({ _id: id })
  },
}
