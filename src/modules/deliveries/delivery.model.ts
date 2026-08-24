import { Schema, Types, model } from 'mongoose'
import { DELIVERY_STATUSES, type DeliveryStatus, type GeoPoint } from './delivery.types'

export interface DeliveryDoc {
  reference: number
  establishmentId: Types.ObjectId
  clientId: Types.ObjectId
  driverId?: Types.ObjectId
  pickupLocation: GeoPoint
  deliveryLocation: GeoPoint
  status: DeliveryStatus
  acceptedAt?: Date
  startedAt?: Date
  deliveredAt?: Date
  cancelledAt?: Date
  createdAt: Date
  updatedAt: Date
}

const geoPointSchema = new Schema<GeoPoint>(
  {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    address: String,
  },
  { _id: false },
)

const deliverySchema = new Schema<DeliveryDoc>(
  {
    reference: { type: Number, required: true, unique: true },
    establishmentId: { type: Schema.Types.ObjectId, ref: 'Establishment', required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
    driverId: { type: Schema.Types.ObjectId, ref: 'Driver', index: true },
    pickupLocation: { type: geoPointSchema, required: true },
    deliveryLocation: { type: geoPointSchema, required: true },
    status: { type: String, enum: DELIVERY_STATUSES, default: 'PENDING', index: true },
    acceptedAt: Date,
    startedAt: Date,
    deliveredAt: Date,
    cancelledAt: Date,
  },
  { timestamps: true },
)

export const Delivery = model<DeliveryDoc>('Delivery', deliverySchema)
