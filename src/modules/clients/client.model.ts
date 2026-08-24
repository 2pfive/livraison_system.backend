import { Schema, model } from 'mongoose'

export interface ClientDoc {
  name: string
  phone?: string
}

const clientSchema = new Schema<ClientDoc>(
  {
    name: { type: String, required: true },
    phone: String,
  },
  { timestamps: true },
)

export const Client = model<ClientDoc>('Client', clientSchema)
