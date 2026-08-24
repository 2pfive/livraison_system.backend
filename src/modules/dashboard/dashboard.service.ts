import { Types } from 'mongoose'
import { Delivery } from '../deliveries/delivery.model'
import { DELIVERY_STATUSES, type DeliveryStatus } from '../deliveries/delivery.types'
import { DRIVER_STATUSES, Driver, type DriverStatus } from '../drivers/driver.model'

export interface DashboardStats {
  total: number
  pending: number
  accepted: number
  inProgress: number
  delivered: number
  cancelled: number
  driversAvailable: number
  driversBusy: number
  driversOffline: number
}

type Bucket = { _id: string; count: number }

const toCounts = <T extends string>(rows: Bucket[], keys: readonly T[]): Record<T, number> => {
  const counts = Object.fromEntries(keys.map((k) => [k, 0])) as Record<T, number>
  for (const row of rows) {
    if ((keys as readonly string[]).includes(row._id)) counts[row._id as T] = row.count
  }
  return counts
}

export const dashboardService = {
  async getStats(establishmentId: string): Promise<DashboardStats> {
    const [deliveryRows, driverRows] = await Promise.all([
      Delivery.aggregate<Bucket>([
        { $match: { establishmentId: new Types.ObjectId(establishmentId) } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Driver.aggregate<Bucket>([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ])

    const d = toCounts<DeliveryStatus>(deliveryRows, DELIVERY_STATUSES)
    const dr = toCounts<DriverStatus>(driverRows, DRIVER_STATUSES)

    return {
      total: d.PENDING + d.ACCEPTED + d.IN_PROGRESS + d.DELIVERED + d.CANCELLED,
      pending: d.PENDING,
      accepted: d.ACCEPTED,
      inProgress: d.IN_PROGRESS,
      delivered: d.DELIVERED,
      cancelled: d.CANCELLED,
      driversAvailable: dr.AVAILABLE,
      driversBusy: dr.BUSY,
      driversOffline: dr.OFFLINE,
    }
  },
}
