import { Router } from 'express'
import { asyncHandler } from '../../middlewares/asyncHandler'
import { deliveryController } from './delivery.controller'

export const deliveryRoutes: Router = Router()

deliveryRoutes.get('/', asyncHandler(deliveryController.list))
deliveryRoutes.get('/:id', asyncHandler(deliveryController.getById))
deliveryRoutes.post('/', asyncHandler(deliveryController.create))
deliveryRoutes.patch('/:id/status', asyncHandler(deliveryController.changeStatus))
deliveryRoutes.patch('/:id/driver', asyncHandler(deliveryController.assignDriver))
