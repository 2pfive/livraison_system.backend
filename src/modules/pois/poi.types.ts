export const POI_CATEGORIES = ['transport', 'public'] as const
export type PoiCategory = (typeof POI_CATEGORIES)[number]

export interface Poi {
  id: string
  category: PoiCategory
  kind: string
  name: string | null
  latitude: number
  longitude: number
}

/**
 * Tags OSM interrogés par catégorie. Affiner le filtrage — n'afficher que les hôpitaux,
 * séparer la santé de l'éducation… — se fait en éditant cette seule table.
 */
export const CATEGORY_TAGS: Record<PoiCategory, [string, string][]> = {
  transport: [
    ['highway', 'bus_stop'],
    ['amenity', 'bus_station'],
    ['public_transport', 'station'],
  ],
  public: [
    ['amenity', 'school'],
    ['amenity', 'college'],
    ['amenity', 'university'],
    ['amenity', 'hospital'],
    ['amenity', 'clinic'],
    ['amenity', 'police'],
    ['amenity', 'townhall'],
    ['amenity', 'post_office'],
    ['amenity', 'fire_station'],
    ['amenity', 'courthouse'],
  ],
}
