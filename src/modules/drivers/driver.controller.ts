import type { Request, Response } from 'express'
import { z } from 'zod'
import { DRIVER_STATUSES } from './driver.model'
import { driverService } from './driver.service'

const listQuerySchema = z.object({ status: z.enum(DRIVER_STATUSES).optional() })

const locationBodySchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

export const driverController = {
  async list(req: Request, res: Response): Promise<void> {
    const { status } = listQuerySchema.parse(req.query)
    res.json(await driverService.list(status))
  },

  async getById(req: Request, res: Response): Promise<void> {
    res.json(await driverService.getById(String(req.params.id)))
  },

  async updateLocation(req: Request, res: Response): Promise<void> {
    const location = locationBodySchema.parse(req.body)
    res.json(await driverService.updateLocation(String(req.params.id), location))
  },
}
