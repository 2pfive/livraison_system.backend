import { AppError } from '../../utils/AppError'
import { Establishment } from '../establishments/establishment.model'
import { fetchFromOverpass } from './overpass.client'
import { PoiCache } from './poi.model'
import type { Poi, PoiCategory } from './poi.types'

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export interface PoiListResult {
  items: Poi[]
  fetchedAt: string
  source: 'overpass' | 'fixture'
  /** Vrai quand Overpass était injoignable et que le cache existant a été servi tel quel. */
  stale: boolean
}

export const poiService = {
  /**
   * Sert le cache, et ne rafraîchit depuis Overpass que s'il est périmé.
   * Overpass injoignable + cache présent → on renvoie le cache plutôt qu'une erreur :
   * un POI vieux d'une semaine vaut mieux qu'une carte vide.
   */
  async list(category: PoiCategory, establishmentId: string): Promise<PoiListResult> {
    const cached = await PoiCache.findById(category).lean()
    const age = cached ? Date.now() - cached.fetchedAt.getTime() : Infinity

    if (cached && age < MAX_AGE_MS) {
      return {
        items: cached.items,
        fetchedAt: cached.fetchedAt.toISOString(),
        source: cached.source,
        stale: false,
      }
    }

    const establishment = await Establishment.findById(establishmentId).lean()
    if (!establishment) throw AppError.notFound('Établissement')

    try {
      const items = await fetchFromOverpass(
        category,
        establishment.location,
        establishment.country,
      )
      const fetchedAt = new Date()

      await PoiCache.findByIdAndUpdate(
        category,
        { items, fetchedAt, source: 'overpass' },
        { upsert: true },
      )

      return { items, fetchedAt: fetchedAt.toISOString(), source: 'overpass', stale: false }
    } catch (err) {
      if (cached) {
        console.warn(`POI ${category} : rafraîchissement impossible, cache servi.`, err)
        return {
          items: cached.items,
          fetchedAt: cached.fetchedAt.toISOString(),
          source: cached.source,
          stale: true,
        }
      }

      throw new AppError(
        503,
        'POI_UNAVAILABLE',
        'Points d’intérêt indisponibles : aucune donnée en cache et OpenStreetMap ne répond pas.',
      )
    }
  },

  /** Alimente le cache sans passer par Overpass — utilisé par le seed. */
  async seedFromFixture(category: PoiCategory, items: Poi[]): Promise<void> {
    await PoiCache.findByIdAndUpdate(
      category,
      { items, fetchedAt: new Date(), source: 'fixture' },
      { upsert: true },
    )
  },
}
