import type { Server as HttpServer } from 'node:http'
import { Server, type Socket } from 'socket.io'
import { z } from 'zod'
import { env } from '../../config/env'
import { domainEvents } from './events'
import { registerLocationGateway } from './location.gateway'

const joinEstablishmentSchema = z.object({ establishmentId: z.string().min(1) })
const joinDeliverySchema = z.object({ deliveryId: z.string().min(1) })

const room = (establishmentId: string): string => `establishment:${establishmentId}`
/** Room dédiée au suivi client : il ne reçoit que les événements de SA livraison. */
const deliveryRoom = (deliveryId: string): string => `delivery:${deliveryId}`

const leaveRooms = (socket: Socket, prefix: string): void => {
  socket.rooms.forEach((r) => r.startsWith(prefix) && socket.leave(r))
}

/**
 * Tout Socket.IO vit ici : `server.ts` se contente d'appeler `initSocket`.
 * Les services publient sur `domainEvents`, ce module fait la diffusion.
 */
export function initSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: env.CORS_ORIGIN.split(','), methods: ['GET', 'POST'] },
  })

  io.on('connection', (socket: Socket) => {
    socket.on('join:establishment', (raw: unknown) => {
      const parsed = joinEstablishmentSchema.safeParse(raw)
      if (!parsed.success) return

      leaveRooms(socket, 'establishment:')
      void socket.join(room(parsed.data.establishmentId))
    })

    socket.on('join:delivery', (raw: unknown) => {
      const parsed = joinDeliverySchema.safeParse(raw)
      if (!parsed.success) return

      leaveRooms(socket, 'delivery:')
      void socket.join(deliveryRoom(parsed.data.deliveryId))
    })

    registerLocationGateway(socket)
  })

  domainEvents.on('delivery:created', (delivery) => {
    io.to(room(delivery.establishmentId)).emit('delivery:created', delivery)
  })

  domainEvents.on('delivery:status-updated', (delivery) => {
    io.to([room(delivery.establishmentId), deliveryRoom(delivery.id)]).emit(
      'delivery:status-updated',
      delivery,
    )
  })

  domainEvents.on('delivery:driver-assigned', (delivery) => {
    io.to([room(delivery.establishmentId), deliveryRoom(delivery.id)]).emit(
      'delivery:driver-assigned',
      delivery,
    )
  })

  domainEvents.on('delivery:location-updated', (update) => {
    io.to([room(update.establishmentId), deliveryRoom(update.deliveryId)]).emit(
      'delivery:location-updated',
      update,
    )
  })

  return io
}
