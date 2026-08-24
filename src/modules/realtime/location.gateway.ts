import type { Socket } from 'socket.io'
import { z } from 'zod'
import { AppError } from '../../utils/AppError'
import { deliveryService } from '../deliveries/delivery.service'

const locationUpdateSchema = z.object({
  deliveryId: z.string().min(1),
  driverId: z.string().min(1),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

/** Point d'entrée des positions envoyées par les livreurs. Toute entrée socket est validée. */
export function registerLocationGateway(socket: Socket): void {
  socket.on('driver:location-update', async (raw: unknown) => {
    const parsed = locationUpdateSchema.safeParse(raw)

    if (!parsed.success) {
      socket.emit('error:location', { code: 'INVALID_PAYLOAD', message: 'Position invalide.' })
      return
    }

    const { deliveryId, driverId, latitude, longitude } = parsed.data

    try {
      await deliveryService.recordDriverLocation(deliveryId, driverId, { latitude, longitude })
    } catch (err) {
      const message = err instanceof AppError ? err.message : 'Position refusée.'
      socket.emit('error:location', { code: 'REJECTED', message })
    }
  })
}
