import type { Types } from 'mongoose'
import type { DriverDoc, DriverStatus } from './driver.model'

export interface DriverDto {
  id: string
  name: string
  phone?: string
  vehicle: string
  status: DriverStatus
  currentLocation?: { latitude: number; longitude: number }
  lastLocationAt?: string
}

export function toDriverDto(doc: DriverDoc & { _id: Types.ObjectId }): DriverDto {
  return {
    id: doc._id.toString(),
    name: doc.name,
    phone: doc.phone,
    vehicle: doc.vehicle,
    status: doc.status,
    currentLocation: doc.currentLocation?.latitude != null ? doc.currentLocation : undefined,
    lastLocationAt: doc.lastLocationAt?.toISOString(),
  }
}
