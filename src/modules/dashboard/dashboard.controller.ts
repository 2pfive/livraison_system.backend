import type { Request, Response } from 'express'
import { dashboardService } from './dashboard.service'

export const dashboardController = {
  async getStats(req: Request, res: Response): Promise<void> {
    res.json(await dashboardService.getStats(req.establishmentId))
  },
}
