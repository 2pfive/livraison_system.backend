import type { Server as HttpServer } from 'node:http'
import { Server, type Socket } from 'socket.io'
import { z } from 'zod'
import { env } from '../../config/env'
import { domainEvents } from './events'
import { registerLocationGateway } from './location.gateway'

const joinSchema = z.object({ establishmentId: z.string().min(1) })

const room = (establishmentId: string): string => `establishment:${establishmentId}`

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
      const parsed = joinSchema.safeParse(raw)
      if (!parsed.success) return

      socket.rooms.forEach((r) => r.startsWith('establishment:') && socket.leave(r))
      void socket.join(room(parsed.data.establishmentId))
    })

    registerLocationGateway(socket)
  })

  domainEvents.on('delivery:created', (delivery) => {
    io.to(room(delivery.establishmentId)).emit('delivery:created', delivery)
  })

  domainEvents.on('delivery:status-updated', (delivery) => {
    io.to(room(delivery.establishmentId)).emit('delivery:status-updated', delivery)
  })

  domainEvents.on('delivery:driver-assigned', (delivery) => {
    io.to(room(delivery.establishmentId)).emit('delivery:driver-assigned', delivery)
  })

  domainEvents.on('delivery:location-updated', (update) => {
    io.to(room(update.establishmentId)).emit('delivery:location-updated', update)
  })

  return io
}
