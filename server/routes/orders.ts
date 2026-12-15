import { Router } from 'express'
import type { QueryFilter } from 'mongoose'
import { orderQuerySchema, orderSchema, paymentSchema, statusSchema, type OrderQuery } from '../../shared/schemas.js'
import { NEXT_STATUS, linesTotal, orderCode, paymentState, type City, type Order, type OrderRow, type OrderStatus, type Paged } from '../../shared/types.js'
import { HttpError, log, me, objectId, parse, requireRole, search } from '../http.js'
import { ClientModel, CounterModel, OrderModel, toOrder, toOrderRow, type PopulatedOrder } from '../models.js'

export const ordersRouter = Router()
const PAGE_SIZE = 12
const EXPORT_LIMIT = 5000
const SORTS = { recent: { date: -1 }, oldest: { date: 1 }, total: { total: -1 } } as const

async function buildFilter(query: OrderQuery): Promise<QueryFilter<unknown>> {
  const and: QueryFilter<unknown>[] = []
  if (query.q) {
    const clients = await ClientModel.find({ name: search(query.q) }).distinct('_id')
    const number = /^(?:kn-?)?(\d+)$/i.exec(query.q)?.[1]
    and.push({ $or: [{ client: { $in: clients } }, ...(number ? [{ number: Number(number) }] : [])] })
  }
  if (query.city) and.push({ client: { $in: await ClientModel.find({ city: query.city }).distinct('_id') } })
  if (query.status) and.push({ status: query.status })
  if (query.payment) and.push({ status: { $ne: 'cancelled' } })
  if (query.payment === 'due') and.push({ $expr: { $lt: ['$paid', '$total'] } })
  if (query.payment === 'unpaid') and.push({ paid: 0 })
  if (query.payment === 'partial') and.push({ paid: { $gt: 0 }, $expr: { $lt: ['$paid', '$total'] } })
  if (query.payment === 'paid') and.push({ $expr: { $gte: ['$paid', '$total'] } })
  // Tunisia stays on UTC+1 all year.
  if (query.from) and.push({ date: { $gte: new Date(`${query.from}T00:00:00+01:00`) } })
  if (query.to) and.push({ date: { $lte: new Date(`${query.to}T23:59:59.999+01:00`) } })
  return and.length > 0 ? { $and: and } : {}
}

async function readOrder(id: string): Promise<Order> {
  const doc = await OrderModel.findById(id).populate('client').lean<PopulatedOrder>()
  if (!doc) throw new HttpError(404, 'not_found')
  return toOrder(doc)
}

async function requireClient(id: string) {
  if (!(await ClientModel.exists({ _id: id }))) throw new HttpError(422, 'invalid_input', { client: 'not_found' })
}

ordersRouter.get('/', async (req, res) => {
  const query = parse(orderQuerySchema, req.query)
  const filter = await buildFilter(query)
  const [docs, total] = await Promise.all([
    OrderModel.find(filter)
      .sort({ ...SORTS[query.sort], _id: -1 })
      .skip((query.page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate('client')
      .lean<PopulatedOrder[]>(),
    OrderModel.countDocuments(filter),
  ])
  const body: Paged<OrderRow> = {
    items: docs.map(toOrderRow),
    total,
    page: query.page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  }
  res.json(body)
})

/** Quotes a cell, and stops Excel from running a name such as "=CMD()" as a formula. */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

const CSV_HEADER = ['Commande', 'Date', 'Client', 'Ville', 'Statut', 'Paiement', 'Total (DT)', 'Payé (DT)', 'Reste (DT)']
const CSV_STATUS: Record<OrderStatus, string> = {
  new: 'Nouvelle',
  preparing: 'En préparation',
  shipped: 'En livraison',
  delivered: 'Livrée',
  cancelled: 'Annulée',
}
const CSV_CITY: Record<City, string> = {
  sfax: 'Sfax',
  sousse: 'Sousse',
  tunis: 'Tunis',
  gabes: 'Gabès',
  mahdia: 'Mahdia',
  kairouan: 'Kairouan',
  monastir: 'Monastir',
  'sidi-bouzid': 'Sidi Bouzid',
}
const CSV_PAYMENT = { unpaid: 'Impayée', partial: 'Partielle', paid: 'Payée' }

ordersRouter.get('/export.csv', async (req, res) => {
  const query = parse(orderQuerySchema, req.query)
  const docs = await OrderModel.find(await buildFilter(query))
    .sort(SORTS[query.sort])
    .limit(EXPORT_LIMIT)
    .populate('client')
    .lean<PopulatedOrder[]>()
  // Semicolons and decimal commas: what Excel expects on a French-language PC.
  const amount = (value: number) => (value / 1000).toFixed(3).replace('.', ',')
  const rows = docs.map(toOrderRow).map((row) => {
    const cancelled = row.status === 'cancelled'
    return [
      orderCode(row.number),
      row.date.slice(0, 10),
      row.client.name,
      CSV_CITY[row.client.city],
      CSV_STATUS[row.status],
      cancelled ? '' : CSV_PAYMENT[paymentState(row)],
      amount(row.total),
      amount(row.paid),
      amount(cancelled ? 0 : row.total - row.paid),
    ]
  })
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="konnach-commandes-${new Date().toISOString().slice(0, 10)}.csv"`)
  // The BOM makes Excel read the accents correctly.
  res.send('﻿' + [CSV_HEADER, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n'))
})

ordersRouter.get('/:id', async (req, res) => {
  res.json({ order: await readOrder(objectId(req)) })
})

ordersRouter.post('/', async (req, res) => {
  const input = parse(orderSchema, req.body)
  await requireClient(input.client)
  const counter = await CounterModel.findByIdAndUpdate('order', { $inc: { value: 1 } }, { upsert: true, returnDocument: 'after' })
  const doc = await OrderModel.create({
    ...input,
    number: counter.value,
    total: linesTotal(input.lines),
    date: new Date(),
  })
  await log(res, {
    action: 'order.create',
    target: orderCode(doc.number),
    link: `/app/commandes/${doc.id}`,
    amount: doc.total,
  })
  res.status(201).json({ order: await readOrder(doc.id) })
})

// The conditions below live inside the updates, so a payment recorded
// at the same moment by a colleague cannot slip past them.

ordersRouter.put('/:id', async (req, res) => {
  const id = objectId(req)
  const input = parse(orderSchema, req.body)
  await requireClient(input.client)
  const total = linesTotal(input.lines)
  const doc = await OrderModel.findOneAndUpdate(
    { _id: id, status: { $ne: 'cancelled' }, paid: { $lte: total } },
    { ...input, total },
  )
  if (!doc) {
    const order = await readOrder(id)
    throw new HttpError(409, order.status === 'cancelled' ? 'order_cancelled' : 'total_below_paid')
  }
  await log(res, { action: 'order.update', target: orderCode(doc.number), link: `/app/commandes/${id}`, amount: total })
  res.json({ order: await readOrder(id) })
})

ordersRouter.patch('/:id/status', async (req, res) => {
  const id = objectId(req)
  const { status } = parse(statusSchema, req.body)
  const order = await readOrder(id)
  if (!NEXT_STATUS[order.status].includes(status)) throw new HttpError(409, 'bad_transition')
  const doc = await OrderModel.findOneAndUpdate(
    { _id: id, status: order.status, ...(status === 'cancelled' ? { paid: 0 } : {}) },
    { status },
  )
  if (!doc) throw new HttpError(409, status === 'cancelled' ? 'order_has_payments' : 'bad_transition')
  await log(res, {
    action: 'order.status',
    target: orderCode(order.number),
    link: `/app/commandes/${id}`,
    from: order.status,
    to: status,
  })
  res.json({ order: await readOrder(id) })
})

ordersRouter.post('/:id/payments', async (req, res) => {
  const id = objectId(req)
  const { amount, method } = parse(paymentSchema, req.body)
  const doc = await OrderModel.findOneAndUpdate(
    { _id: id, status: { $ne: 'cancelled' }, $expr: { $gte: [{ $subtract: ['$total', '$paid'] }, amount] } },
    { $inc: { paid: amount }, $push: { payments: { amount, method, at: new Date(), by: me(res).name } } },
  )
  if (!doc) {
    const order = await readOrder(id)
    throw new HttpError(409, order.status === 'cancelled' ? 'order_cancelled' : 'payment_too_high')
  }
  await log(res, { action: 'order.payment', target: orderCode(doc.number), link: `/app/commandes/${id}`, amount })
  res.json({ order: await readOrder(id) })
})

ordersRouter.delete('/:id', requireRole('admin'), async (req, res) => {
  const id = objectId(req)
  const doc = await OrderModel.findOneAndDelete({ _id: id, paid: 0 })
  if (!doc) {
    await readOrder(id)
    throw new HttpError(409, 'order_has_payments')
  }
  await log(res, { action: 'order.delete', target: orderCode(doc.number), link: '', amount: doc.total })
  res.json({ ok: true })
})
