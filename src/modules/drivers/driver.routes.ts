import { Router } from 'express'
import { asyncHandler } from '../../middlewares/asyncHandler'
import { driverController } from './driver.controller'

export const driverRoutes: Router = Router()

driverRoutes.get('/', asyncHandler(driverController.list))
driverRoutes.get('/:id', asyncHandler(driverController.getById))
driverRoutes.patch('/:id/location', asyncHandler(driverController.updateLocation))
