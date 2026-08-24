import { Schema, model } from 'mongoose'

export interface EstablishmentDoc {
  name: string
  address?: string
  city: string
  country: string
  location: { latitude: number; longitude: number }
}

const establishmentSchema = new Schema<EstablishmentDoc>(
  {
    name: { type: String, required: true },
    address: String,
    city: { type: String, required: true },
    country: { type: String, required: true },
    location: {
      _id: false,
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
    },
  },
  { timestamps: true },
)

export const Establishment = model<EstablishmentDoc>('Establishment', establishmentSchema)
