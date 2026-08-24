import type { Request, Response } from 'express'
import { z } from 'zod'
import { poiService } from './poi.service'
import { POI_CATEGORIES } from './poi.types'

const querySchema = z.object({ category: z.enum(POI_CATEGORIES) })

export const poiController = {
  async list(req: Request, res: Response): Promise<void> {
    const { category } = querySchema.parse(req.query)
    res.json(await poiService.list(category, req.establishmentId))
  },
}
