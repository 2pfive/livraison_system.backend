import { Types } from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../config/database'
import { Client } from '../modules/clients/client.model'
import { Delivery } from '../modules/deliveries/delivery.model'
import type { DeliveryStatus } from '../modules/deliveries/delivery.types'
import { Driver, type DriverStatus } from '../modules/drivers/driver.model'
import { Establishment } from '../modules/establishments/establishment.model'
import {
  DELIVERY_REFERENCE_SEQUENCE,
  REFERENCE_START,
} from '../modules/deliveries/delivery.service'
import { nextSequence, resetSequence } from '../utils/counter'
import { PoiCache } from '../modules/pois/poi.model'
import { poiService } from '../modules/pois/poi.service'
import { POI_CATEGORIES, type Poi, type PoiCategory } from '../modules/pois/poi.types'
import poiFixture from '../data/brazzaville-pois.json'

/**
 * Quartiers de Brazzaville, relevés sur les nœuds `place` d'OpenStreetMap
 * (7 × place=suburb, 1 × place=city) — et non estimés.
 */
const QUARTIERS = {
  centreVille: { latitude: -4.2694, longitude: 15.2712 },
  potoPoto: { latitude: -4.2711, longitude: 15.2788 },
  bacongo: { latitude: -4.2932, longitude: 15.2579 },
  makelekele: { latitude: -4.2924, longitude: 15.2351 },
  moungali: { latitude: -4.2536, longitude: 15.2593 },
  ouenze: { latitude: -4.2437, longitude: 15.2841 },
  talangai: { latitude: -4.2214, longitude: 15.2943 },
  mfilou: { latitude: -4.2186, longitude: 15.2145 },
} as const

/**
 * Décale chaque destination dans son quartier (±400 m environ).
 * Sans ça, deux livraisons vers Talangaï tombent au pixel près l'une sur l'autre.
 * Déterministe : un seed rejoué donne exactement la même carte.
 */
const jitter = (index: number, salt: number): number =>
  (((index * 73 + salt * 149) % 17) - 8) * 0.00045

const minutesAgo = (n: number): Date => new Date(Date.now() - n * 60_000)

async function seed(): Promise<void> {
  await connectDatabase()

  await Promise.all([
    Establishment.deleteMany({}),
    Client.deleteMany({}),
    Driver.deleteMany({}),
    Delivery.deleteMany({}),
    PoiCache.deleteMany({}),
    resetSequence(DELIVERY_REFERENCE_SEQUENCE),
  ])

  // POI OpenStreetMap embarqués : la carte est utilisable même si Overpass est en panne.
  // Le backend les rafraîchira de lui-même quand le cache aura plus d'une semaine.
  const fixture = poiFixture as Record<PoiCategory, Poi[]>
  for (const category of POI_CATEGORIES) {
    await poiService.seedFromFixture(category, fixture[category])
  }

  const establishment = await Establishment.create({
    name: 'Chez Mado',
    address: '12 av. Amilcar Cabral, Centre-ville',
    city: 'Brazzaville',
    country: 'CG',
    location: QUARTIERS.centreVille,
  })

  const drivers = await Driver.insertMany([
    {
      name: 'Patrick Nkodia',
      phone: '+242 06 512 40 18',
      vehicle: 'Moto',
      status: 'BUSY' satisfies DriverStatus,
      currentLocation: { latitude: -4.2764, longitude: 15.2668 },
      lastLocationAt: minutesAgo(1),
    },
    {
      name: 'Serge Mabiala',
      phone: '+242 05 337 91 24',
      vehicle: 'Moto',
      status: 'BUSY' satisfies DriverStatus,
      currentLocation: { latitude: -4.2451, longitude: 15.2954 },
      lastLocationAt: minutesAgo(2),
    },
    {
      name: 'Alphonse Ngoma',
      phone: '+242 06 884 12 07',
      vehicle: 'Tricycle',
      status: 'BUSY' satisfies DriverStatus,
      currentLocation: { latitude: -4.2632, longitude: 15.2761 },
      lastLocationAt: minutesAgo(1),
    },
    {
      name: 'Christelle Ondongo',
      phone: '+242 06 220 65 43',
      vehicle: 'Moto',
      status: 'AVAILABLE' satisfies DriverStatus,
      currentLocation: { latitude: -4.2678, longitude: 15.2848 },
      lastLocationAt: minutesAgo(4),
    },
    {
      name: 'Bernadette Loubaki',
      phone: '+242 05 774 08 96',
      vehicle: 'Moto',
      status: 'OFFLINE' satisfies DriverStatus,
      currentLocation: { latitude: -4.2907, longitude: 15.2437 },
      lastLocationAt: minutesAgo(180),
    },
  ])

  const clients = await Client.insertMany([
    { name: 'Grâce Mbemba', phone: '+242 06 401 22 71' },
    { name: 'Rodrigue Samba', phone: '+242 05 118 63 40' },
    { name: 'Chancelle Okemba', phone: '+242 06 927 55 13' },
    { name: 'Prince Bouiti', phone: '+242 06 350 87 62' },
    { name: 'Merveille Tchibinda', phone: '+242 05 660 34 09' },
    { name: 'Arsène Malonga', phone: '+242 06 745 19 28' },
    { name: 'Divine Kaya', phone: '+242 05 283 70 55' },
    { name: 'Franck Ibara', phone: '+242 06 019 46 83' },
    { name: 'Nadège Massamba', phone: '+242 05 592 11 74' },
    { name: 'Elvis Ngouala', phone: '+242 06 638 25 90' },
  ])

  const pickup = {
    ...QUARTIERS.centreVille,
    address: `${establishment.address}, Brazzaville`,
  }

  const clientId = (i: number): Types.ObjectId => clients[i]!._id
  const driverId = (i: number): Types.ObjectId => drivers[i]!._id

  interface SeedDelivery {
    client: number
    driver?: number
    status: DeliveryStatus
    to: { latitude: number; longitude: number }
    address: string
    ageMinutes: number
  }

  const rows: SeedDelivery[] = [
    // 3 en attente
    { client: 0, status: 'PENDING', to: QUARTIERS.talangai, address: 'Rue Mayama, Talangaï', ageMinutes: 6 },
    { client: 1, status: 'PENDING', to: QUARTIERS.ouenze, address: 'Av. des Trois Martyrs, Ouenzé', ageMinutes: 14 },
    { client: 2, status: 'PENDING', to: QUARTIERS.mfilou, address: 'Rue Nkombo, Mfilou', ageMinutes: 23 },
    // 1 acceptée
    { client: 3, driver: 2, status: 'ACCEPTED', to: QUARTIERS.moungali, address: 'Av. de la Paix, Moungali', ageMinutes: 11 },
    // 2 en cours
    { client: 4, driver: 0, status: 'IN_PROGRESS', to: QUARTIERS.bacongo, address: 'Av. Matsoua, Bacongo', ageMinutes: 27 },
    { client: 5, driver: 1, status: 'IN_PROGRESS', to: QUARTIERS.talangai, address: 'Bd Alfred Raoul, Talangaï', ageMinutes: 19 },
    // 3 livrées
    { client: 6, driver: 0, status: 'DELIVERED', to: QUARTIERS.potoPoto, address: 'Rue Bangala, Poto-Poto', ageMinutes: 95 },
    { client: 7, driver: 3, status: 'DELIVERED', to: QUARTIERS.makelekele, address: 'Av. Loutassi, Makélékélé', ageMinutes: 140 },
    { client: 8, driver: 1, status: 'DELIVERED', to: QUARTIERS.moungali, address: 'Rue Mbochis, Moungali', ageMinutes: 210 },
    // 1 annulée
    { client: 9, driver: 4, status: 'CANCELLED', to: QUARTIERS.potoPoto, address: 'Av. de la République, Poto-Poto', ageMinutes: 320 },
  ]

  const documents = []

  for (const row of rows) {
    const createdAt = minutesAgo(row.ageMinutes)
    const at = (offset: number): Date => new Date(createdAt.getTime() + offset * 60_000)
    const reached = (status: DeliveryStatus[]): boolean => status.includes(row.status)

    documents.push({
      // Passe par le compteur atomique : la prochaine livraison créée via l'API suit la séquence.
      reference: await nextSequence(DELIVERY_REFERENCE_SEQUENCE, REFERENCE_START),
      establishmentId: establishment._id,
      clientId: clientId(row.client),
      driverId: row.driver === undefined ? undefined : driverId(row.driver),
      pickupLocation: pickup,
      deliveryLocation: {
        latitude: row.to.latitude + jitter(documents.length, 1),
        longitude: row.to.longitude + jitter(documents.length, 2),
        address: `${row.address}, Brazzaville`,
      },
      status: row.status,
      acceptedAt: reached(['ACCEPTED', 'IN_PROGRESS', 'DELIVERED']) ? at(3) : undefined,
      startedAt: reached(['IN_PROGRESS', 'DELIVERED']) ? at(6) : undefined,
      deliveredAt: reached(['DELIVERED']) ? at(34) : undefined,
      cancelledAt: reached(['CANCELLED']) ? at(8) : undefined,
      createdAt,
      updatedAt: createdAt,
    })
  }

  await Delivery.insertMany(documents, { timestamps: false })

  console.log(
    `Seed OK — 1 établissement, ${drivers.length} livreurs, ${clients.length} clients, ${documents.length} livraisons.`,
  )
  console.log(
    `POI OSM — ${POI_CATEGORIES.map((c) => `${c}: ${fixture[c].length}`).join(', ')}.`,
  )
  console.log(`establishmentId = ${establishment._id.toString()}`)

  await disconnectDatabase()
}

seed().catch(async (err) => {
  console.error('Seed échoué :', err)
  await disconnectDatabase()
  process.exit(1)
})
