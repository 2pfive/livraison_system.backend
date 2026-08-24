import { CATEGORY_TAGS, type Poi, type PoiCategory } from './poi.types'

/** Les instances publiques tombent régulièrement : on en essaie plusieurs avant d'abandonner. */
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]

const TIMEOUT_MS = 45_000
/** ~16 km autour de l'établissement : couvre l'agglomération sans ratisser le pays. */
const RADIUS_DEG = 0.15

interface OverpassElement {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

function buildQuery(
  category: PoiCategory,
  center: { latitude: number; longitude: number },
  countryCode: string,
): string {
  const bbox = [
    center.latitude - RADIUS_DEG,
    center.longitude - RADIUS_DEG,
    center.latitude + RADIUS_DEG,
    center.longitude + RADIUS_DEG,
  ]
    .map((v) => v.toFixed(4))
    .join(',')

  // Le filtre pays évite de ramener Kinshasa, sur l'autre rive du fleuve.
  const clauses = CATEGORY_TAGS[category]
    .map(([key, value]) => `  nwr["${key}"="${value}"](area.zone)(${bbox});`)
    .join('\n')

  return `[out:json][timeout:40];
area["ISO3166-1"="${countryCode}"][admin_level=2]->.zone;
(
${clauses}
);
out center;`
}

const toPoi = (element: OverpassElement, category: PoiCategory): Poi | null => {
  const latitude = element.lat ?? element.center?.lat
  const longitude = element.lon ?? element.center?.lon
  if (latitude === undefined || longitude === undefined) return null

  const tags = element.tags ?? {}
  const kind = tags.amenity ?? tags.highway ?? tags.public_transport
  if (!kind) return null

  return {
    id: `${element.type}/${element.id}`,
    category,
    kind,
    name: tags.name ?? null,
    latitude,
    longitude,
  }
}

/**
 * Interroge Overpass sur la première instance qui répond.
 * Lève si toutes échouent — l'appelant retombe alors sur le cache.
 */
export async function fetchFromOverpass(
  category: PoiCategory,
  center: { latitude: number; longitude: number },
  countryCode: string,
): Promise<Poi[]> {
  const body = new URLSearchParams({ data: buildQuery(category, center, countryCode) })
  const failures: string[] = []

  for (const endpoint of ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })

      if (!response.ok) {
        failures.push(`${new URL(endpoint).host} → HTTP ${response.status}`)
        continue
      }

      const payload = (await response.json()) as { elements?: OverpassElement[] }
      const pois = (payload.elements ?? [])
        .map((element) => toPoi(element, category))
        .filter((poi): poi is Poi => poi !== null)

      if (pois.length > 0) return pois
      failures.push(`${new URL(endpoint).host} → 0 résultat`)
    } catch (err) {
      failures.push(`${new URL(endpoint).host} → ${err instanceof Error ? err.name : 'erreur'}`)
    }
  }

  throw new Error(`Overpass injoignable (${failures.join(', ')})`)
}
