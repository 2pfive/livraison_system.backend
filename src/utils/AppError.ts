export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'AppError'
  }

  static notFound(resource: string): AppError {
    return new AppError(404, 'NOT_FOUND', `${resource} introuvable.`)
  }

  static badRequest(code: string, message: string): AppError {
    return new AppError(400, code, message)
  }

  static conflict(code: string, message: string): AppError {
    return new AppError(409, code, message)
  }
}
