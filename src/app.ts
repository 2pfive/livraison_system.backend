import compression from 'compression'
import cors from 'cors'
import express, { type Express } from 'express'
import { env } from './config/env'
import { errorHandler, notFoundHandler } from './middlewares/error'
import { apiRoutes } from './routes'

export function createApp(): Express {
  const app = express()

  app.use(cors({ origin: env.CORS_ORIGIN.split(',') }))
  app.use(compression())
  app.use(express.json())

  app.use('/api', apiRoutes)
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
