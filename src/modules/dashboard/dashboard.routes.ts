import { Router } from 'express'
import { asyncHandler } from '../../middlewares/asyncHandler'
import { dashboardController } from './dashboard.controller'

export const dashboardRoutes: Router = Router()

dashboardRoutes.get('/stats', asyncHandler(dashboardController.getStats))
