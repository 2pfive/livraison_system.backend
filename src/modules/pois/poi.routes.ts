import { Router } from 'express'
import { asyncHandler } from '../../middlewares/asyncHandler'
import { poiController } from './poi.controller'

export const poiRoutes: Router = Router()

poiRoutes.get('/', asyncHandler(poiController.list))
