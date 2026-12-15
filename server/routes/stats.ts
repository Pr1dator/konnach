import { Router } from 'express'
import type { City, OrderStatus, Stats } from '../../shared/types.js'
import { ClientModel, OrderModel, toOrderRow, type PopulatedOrder } from '../models.js'

export const statsRouter = Router()

const DAY = 24 * 60 * 60 * 1000
const live = { status: { $ne: 'cancelled' } }
const left = { $subtract: ['$total', '$paid'] }
const month = (field: string) => ({ $dateToString: { date: field, format: '%Y-%m', timezone: 'Africa/Tunis' } })

type Sum = { _id: unknown; total: number; count: number }
type Facets = {
  periods: Sum[]
  outstanding: { value: number; orders: number }[]
  billed: Sum[]
  collected: Sum[]
  statuses: { _id: OrderStatus; count: number }[]
  byClient: { _id: unknown; total: number; balance: number; client: { name: string; city: City } }[]
}

statsRouter.get('/', async (_req, res) => {
  const now = new Date()
  const from30 = new Date(now.getTime() - 30 * DAY)
  const from60 = new Date(now.getTime() - 60 * DAY)
  const months = Array.from({ length: 12 }, (_, index) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + index, 1)).toISOString().slice(0, 7),
  )
  const start = new Date(`${months[0]}-01T00:00:00+01:00`)

  const [[facets], newClients, oldClients, recent] = await Promise.all([
    OrderModel.aggregate<Facets>([
      {
        $facet: {
          periods: [
            { $match: { ...live, date: { $gte: from60 } } },
            { $group: { _id: { $gte: ['$date', from30] }, total: { $sum: '$total' }, count: { $sum: 1 } } },
          ],
          outstanding: [
            { $match: { ...live, $expr: { $lt: ['$paid', '$total'] } } },
            { $group: { _id: null, value: { $sum: left }, orders: { $sum: 1 } } },
          ],
          billed: [
            { $match: { ...live, date: { $gte: start } } },
            { $group: { _id: month('$date'), total: { $sum: '$total' } } },
          ],
          collected: [
            { $match: live },
            { $unwind: '$payments' },
            { $match: { 'payments.at': { $gte: start } } },
            { $group: { _id: month('$payments.at'), total: { $sum: '$payments.amount' } } },
          ],
          statuses: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byClient: [
            { $match: live },
            { $group: { _id: '$client', total: { $sum: '$total' }, balance: { $sum: left } } },
            { $lookup: { from: ClientModel.collection.name, localField: '_id', foreignField: '_id', as: 'client' } },
            { $unwind: '$client' },
          ],
        },
      },
    ]),
    ClientModel.countDocuments({ createdAt: { $gte: from30 } }),
    ClientModel.countDocuments({ createdAt: { $gte: from60, $lt: from30 } }),
    OrderModel.find().sort({ date: -1 }).limit(6).populate('client').lean<PopulatedOrder[]>(),
  ])
  if (!facets) throw new Error('stats aggregation returned nothing')

  const current = facets.periods.find((row) => row._id === true)
  const previous = facets.periods.find((row) => row._id === false)
  const sumOf = (rows: Sum[], key: string) => rows.find((row) => row._id === key)?.total ?? 0
  const cities = new Map<City, number>()
  for (const { client, total } of facets.byClient) cities.set(client.city, (cities.get(client.city) ?? 0) + total)

  const body: Stats = {
    revenue: { value: current?.total ?? 0, previous: previous?.total ?? 0 },
    orders: { value: current?.count ?? 0, previous: previous?.count ?? 0 },
    clients: { value: newClients, previous: oldClients },
    outstanding: { value: facets.outstanding[0]?.value ?? 0, orders: facets.outstanding[0]?.orders ?? 0 },
    months: months.map((key) => ({
      month: key,
      billed: sumOf(facets.billed, key),
      collected: sumOf(facets.collected, key),
    })),
    statuses: facets.statuses.map((row) => ({ status: row._id, count: row.count })),
    cities: [...cities].map(([city, total]) => ({ city, total })).sort((a, b) => b.total - a.total),
    debtors: facets.byClient
      .filter((row) => row.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5)
      .map((row) => ({ id: String(row._id), name: row.client.name, city: row.client.city, balance: row.balance })),
    recent: recent.map(toOrderRow),
  }
  res.json(body)
})
