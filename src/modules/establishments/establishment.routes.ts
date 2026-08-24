import { Router } from 'express'
import { asyncHandler } from '../../middlewares/asyncHandler'
import { establishmentController } from './establishment.controller'

export const establishmentRoutes: Router = Router()

establishmentRoutes.get('/', asyncHandler(establishmentController.getCurrent))
