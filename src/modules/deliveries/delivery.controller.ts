import type { Request, Response } from 'express'
import { deliveryService } from './delivery.service'
import {
  assignDriverBodySchema,
  createBodySchema,
  listQuerySchema,
  statusBodySchema,
} from './delivery.validation'

export const deliveryController = {
  async list(req: Request, res: Response): Promise<void> {
    const filters = listQuerySchema.parse(req.query)
    res.json(await deliveryService.list(req.establishmentId, filters))
  },

  async getById(req: Request, res: Response): Promise<void> {
    res.json(await deliveryService.getById(String(req.params.id)))
  },

  async create(req: Request, res: Response): Promise<void> {
    const body = createBodySchema.parse(req.body)
    res.status(201).json(await deliveryService.create(req.establishmentId, body))
  },

  async changeStatus(req: Request, res: Response): Promise<void> {
    const { status, driverId } = statusBodySchema.parse(req.body)
    res.json(await deliveryService.changeStatus(String(req.params.id), status, driverId))
  },

  async assignDriver(req: Request, res: Response): Promise<void> {
    const { driverId } = assignDriverBodySchema.parse(req.body)
    res.json(await deliveryService.assignDriver(String(req.params.id), driverId))
  },
}
