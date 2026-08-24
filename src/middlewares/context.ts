import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../utils/AppError'
import { Establishment } from '../modules/establishments/establishment.model'

declare module 'express-serve-static-core' {
  interface Request {
    establishmentId: string
  }
}

/**
 * Tient lieu de contexte d'authentification. Le jour où un vrai auth arrive,
 * seule la source de `establishmentId` change — aucun service n'est touché.
 *
 * Volontairement sans cache : un `npm run seed` recrée l'établissement avec un
 * nouvel identifiant, et un cache rendrait l'API muette jusqu'au redémarrage.
 */
export async function establishmentContext(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.header('x-establishment-id')

    if (header) {
      req.establishmentId = header
      next()
      return
    }

    const first = await Establishment.findOne().select('_id').lean()
    if (!first) {
      throw AppError.badRequest(
        'NO_ESTABLISHMENT',
        'Aucun établissement en base. Lance `npm run seed`.',
      )
    }

    req.establishmentId = first._id.toString()
    next()
  } catch (err) {
    next(err)
  }
}
