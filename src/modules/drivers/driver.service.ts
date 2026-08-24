import { Types } from 'mongoose'
import { AppError } from '../../utils/AppError'
import { Driver, type DriverDoc, type DriverStatus } from './driver.model'
import { toDriverDto, type DriverDto } from './driver.mapper'

type LeanDriver = DriverDoc & { _id: Types.ObjectId }

export const driverService = {
  async list(status?: DriverStatus): Promise<DriverDto[]> {
    const docs = await Driver.find(status ? { status } : {})
      .sort({ name: 1 })
      .lean<LeanDriver[]>()

    return docs.map(toDriverDto)
  },

  async getById(id: string): Promise<DriverDto> {
    if (!Types.ObjectId.isValid(id)) throw AppError.notFound('Livreur')
    const doc = await Driver.findById(id).lean<LeanDriver | null>()
    if (!doc) throw AppError.notFound('Livreur')
    return toDriverDto(doc)
  },

  async updateLocation(
    id: string,
    location: { latitude: number; longitude: number },
  ): Promise<DriverDto> {
    if (!Types.ObjectId.isValid(id)) throw AppError.notFound('Livreur')

    const doc = await Driver.findByIdAndUpdate(
      id,
      { $set: { currentLocation: location, lastLocationAt: new Date() } },
      { returnDocument: 'after' },
    ).lean<LeanDriver | null>()

    if (!doc) throw AppError.notFound('Livreur')
    return toDriverDto(doc)
  },

  async setStatus(id: string, status: DriverStatus): Promise<void> {
    await Driver.updateOne({ _id: id }, { $set: { status } })
  },
}
