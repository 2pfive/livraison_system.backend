import { Router } from 'express'
import { establishmentContext } from '../middlewares/context'
import { dashboardRoutes } from '../modules/dashboard/dashboard.routes'
import { deliveryRoutes } from '../modules/deliveries/delivery.routes'
import { driverRoutes } from '../modules/drivers/driver.routes'
import { establishmentRoutes } from '../modules/establishments/establishment.routes'
import { poiRoutes } from '../modules/pois/poi.routes'

export const apiRoutes: Router = Router()

apiRoutes.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

apiRoutes.use(establishmentContext)
apiRoutes.use('/establishment', establishmentRoutes)
apiRoutes.use('/deliveries', deliveryRoutes)
apiRoutes.use('/drivers', driverRoutes)
apiRoutes.use('/dashboard', dashboardRoutes)
apiRoutes.use('/pois', poiRoutes)
