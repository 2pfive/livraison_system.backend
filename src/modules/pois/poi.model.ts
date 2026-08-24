import { Schema, model } from 'mongoose'
import { POI_CATEGORIES, type Poi, type PoiCategory } from './poi.types'

export interface PoiCacheDoc {
  _id: PoiCategory
  items: Poi[]
  fetchedAt: Date
  source: 'overpass' | 'fixture'
}

const poiSchema = new Schema<Poi>(
  {
    id: { type: String, required: true },
    category: { type: String, enum: POI_CATEGORIES, required: true },
    kind: { type: String, required: true },
    name: { type: String, default: null },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
  },
  { _id: false },
)

/** Un document par catégorie : les POI ne sont jamais interrogés à l'unité. */
const poiCacheSchema = new Schema<PoiCacheDoc>({
  _id: { type: String, enum: POI_CATEGORIES },
  items: { type: [poiSchema], default: [] },
  fetchedAt: { type: Date, required: true },
  source: { type: String, enum: ['overpass', 'fixture'], required: true },
})

export const PoiCache = model<PoiCacheDoc>('PoiCache', poiCacheSchema)
