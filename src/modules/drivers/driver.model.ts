import { Schema, model } from 'mongoose'

export const DRIVER_STATUSES = ['AVAILABLE', 'BUSY', 'OFFLINE'] as const
export type DriverStatus = (typeof DRIVER_STATUSES)[number]

export interface DriverDoc {
  name: string
  phone?: string
  vehicle: string
  status: DriverStatus
  currentLocation?: { latitude: number; longitude: number }
  lastLocationAt?: Date
}

const driverSchema = new Schema<DriverDoc>(
  {
    name: { type: String, required: true },
    phone: String,
    vehicle: { type: String, default: 'Moto' },
    status: { type: String, enum: DRIVER_STATUSES, default: 'OFFLINE', index: true },
    currentLocation: {
      _id: false,
      latitude: Number,
      longitude: Number,
    },
    lastLocationAt: Date,
  },
  { timestamps: true },
)

export const Driver = model<DriverDoc>('Driver', driverSchema)
