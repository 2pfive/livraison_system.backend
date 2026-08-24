import type { Request, Response } from 'express'
import { establishmentService } from './establishment.service'

export const establishmentController = {
  async getCurrent(req: Request, res: Response): Promise<void> {
    res.json(await establishmentService.getById(req.establishmentId))
  },
}
