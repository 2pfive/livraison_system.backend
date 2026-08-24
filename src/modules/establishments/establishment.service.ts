import { Types } from 'mongoose'
import { AppError } from '../../utils/AppError'
import { Establishment, type EstablishmentDoc } from './establishment.model'

export interface EstablishmentDto {
  id: string
  name: string
  address?: string
  city: string
  country: string
  location: { latitude: number; longitude: number }
}

export const establishmentService = {
  async getById(id: string): Promise<EstablishmentDto> {
    if (!Types.ObjectId.isValid(id)) throw AppError.notFound('Établissement')

    const doc = await Establishment.findById(id).lean<
      (EstablishmentDoc & { _id: Types.ObjectId }) | null
    >()
    if (!doc) throw AppError.notFound('Établissement')

    return {
      id: doc._id.toString(),
      name: doc.name,
      address: doc.address,
      city: doc.city,
      country: doc.country,
      location: doc.location,
    }
  },
}
