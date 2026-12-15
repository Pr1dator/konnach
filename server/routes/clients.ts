import { Router } from 'express'
import type { QueryFilter, PipelineStage } from 'mongoose'
import { clientQuerySchema, clientSchema } from '../../shared/schemas.js'
import { type ClientOption, type ClientRow, type Paged } from '../../shared/types.js'
import { HttpError, log, objectId, parse, requireRole, search } from '../http.js'
import {
  ClientModel,
  OrderModel,
  toClient,
  toOrderRow,
  type ClientDoc,
  type PopulatedOrder,
} from '../models.js'

export const clientsRouter = Router()
const PAGE_SIZE = 12

type ClientSums = ClientDoc & { orders: number; balance: number }
const toRow = (doc: ClientSums): ClientRow => ({ ...toClient(doc), orders: doc.orders, balance: doc.balance })

/** Adds `orders` and `balance`, both computed from the client's live orders. */
const withBalance: PipelineStage[] = [
  {
    $lookup: {
      from: OrderModel.collection.name,
      localField: '_id',
      foreignField: 'client',
      pipeline: [
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, orders: { $sum: 1 }, balance: { $sum: { $subtract: ['$total', '$paid'] } } } },
      ],
      as: 'sums',
    },
  },
  {
    $set: {
      orders: { $ifNull: [{ $first: '$sums.orders' }, 0] },
      balance: { $ifNull: [{ $first: '$sums.balance' }, 0] },
    },
  },
]

const SORTS = { name: { name: 1 }, recent: { createdAt: -1 }, balance: { balance: -1 } } as const

clientsRouter.get('/', async (req, res) => {
  const query = parse(clientQuerySchema, req.query)
  const match: QueryFilter<ClientDoc> = {}
  if (query.q) match.$or = [{ name: search(query.q) }, { contact: search(query.q) }, { phone: search(query.q) }]
  if (query.type) match.type = query.type
  if (query.city) match.city = query.city
  const slice: PipelineStage[] = [
    { $sort: { ...SORTS[query.sort], _id: 1 } },
    { $skip: (query.page - 1) * PAGE_SIZE },
    { $limit: PAGE_SIZE },
  ]
  const [docs, total] = await Promise.all([
    ClientModel.aggregate<ClientSums>([
      { $match: match },
      // Balances are only needed for every client when they decide the order.
      ...(query.sort === 'balance' ? [...withBalance, ...slice] : [...slice, ...withBalance]),
    ]),
    ClientModel.countDocuments(match),
  ])
  const body: Paged<ClientRow> = {
    items: docs.map(toRow),
    total,
    page: query.page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  }
  res.json(body)
})

/** Light list for the order form. */
clientsRouter.get('/options', async (_req, res) => {
  const docs = await ClientModel.find().sort({ name: 1 }).select('name city').lean<ClientDoc[]>()
  const items: ClientOption[] = docs.map((doc) => ({ id: String(doc._id), name: doc.name, city: doc.city }))
  res.json({ items })
})

clientsRouter.get('/:id', async (req, res) => {
  const client = await ClientModel.findById(objectId(req))
  if (!client) throw new HttpError(404, 'not_found')
  const [[row], orders] = await Promise.all([
    ClientModel.aggregate<ClientSums>([{ $match: { _id: client._id } }, ...withBalance]),
    OrderModel.find({ client: client._id }).sort({ date: -1 }).limit(50).populate('client').lean<PopulatedOrder[]>(),
  ])
  if (!row) throw new HttpError(404, 'not_found')
  res.json({ client: toRow(row), orders: orders.map(toOrderRow) })
})

clientsRouter.post('/', async (req, res) => {
  const doc = await ClientModel.create(parse(clientSchema, req.body))
  await log(res, { action: 'client.create', target: doc.name, link: `/app/clients/${doc.id}` })
  res.status(201).json({ client: toClient(doc) })
})

clientsRouter.put('/:id', async (req, res) => {
  const id = objectId(req)
  const doc = await ClientModel.findByIdAndUpdate(id, parse(clientSchema, req.body), { returnDocument: 'after' }).lean<ClientDoc>()
  if (!doc) throw new HttpError(404, 'not_found')
  await log(res, { action: 'client.update', target: doc.name, link: `/app/clients/${id}` })
  res.json({ client: toClient(doc) })
})

clientsRouter.delete('/:id', requireRole('admin'), async (req, res) => {
  const id = objectId(req)
  // Orders are accounting records: a client who has some cannot vanish.
  if (await OrderModel.exists({ client: id })) throw new HttpError(409, 'client_has_orders')
  const doc = await ClientModel.findByIdAndDelete(id).lean<ClientDoc>()
  if (!doc) throw new HttpError(404, 'not_found')
  await log(res, { action: 'client.delete', target: doc.name, link: '' })
  res.json({ ok: true })
})
