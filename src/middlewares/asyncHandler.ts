import type { NextFunction, Request, RequestHandler, Response } from 'express'

/** Évite un try/catch dans chaque controller : les rejets partent vers errorHandler. */
export function asyncHandler(
  fn: (req: Request, res: Response) => Promise<void>,
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next)
  }
}
