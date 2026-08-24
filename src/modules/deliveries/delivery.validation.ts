import { z } from 'zod'
import { DELIVERY_STATUSES } from './delivery.types'

export const geoPointSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().max(200).optional(),
})

export const listQuerySchema = z.object({
  status: z.enum(DELIVERY_STATUSES).optional(),
  driverId: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})

export const createBodySchema = z
  .object({
    clientId: z.string().optional(),
    client: z.object({ name: z.string().min(1).max(80), phone: z.string().max(30).optional() }).optional(),
    pickupLocation: geoPointSchema.optional(),
    deliveryLocation: geoPointSchema,
  })
  .refine((v) => Boolean(v.clientId ?? v.client), {
    message: 'clientId ou client est obligatoire.',
    path: ['clientId'],
  })

export const statusBodySchema = z.object({
  status: z.enum(DELIVERY_STATUSES),
  driverId: z.string().optional(),
})

export const assignDriverBodySchema = z.object({
  driverId: z.string().min(1),
})
