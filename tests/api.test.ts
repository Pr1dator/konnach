import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import mongoose from 'mongoose'
import type { ClientOption, Order, Stats } from '../shared/types.js'

// Runs the real API against a real MongoDB in memory.
let mongo: MongoMemoryServer
let base = ''
let close = () => {}

type Body = Record<string, unknown>
async function call<T = Body>(path: string, cookie = '', method = 'GET', body?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  const json = (res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : {}) as T
  return { status: res.status, json, text, cookie: res.headers.get('set-cookie') ?? '' }
}
const demo = async (role: string) => (await call('/api/auth/demo', '', 'POST', { role })).cookie.split(';')[0] ?? ''

let admin = ''
let employee = ''
let shop: ClientOption

async function newOrder(unitPrice = 10_000, qty = 3) {
  const res = await call<{ order: Order }>('/api/orders', employee, 'POST', {
    client: shop.id,
    lines: [{ label: 'Harissa', qty, unitPrice }],
  })
  assert.equal(res.status, 201)
  return res.json.order
}

before(async () => {
  mongo = await MongoMemoryServer.create()
  process.env.MONGODB_URI = mongo.getUri('test')
  process.env.DEMO_MODE = 'true'
  const { connectDB } = await import('../server/db.js')
  await connectDB()
  const { seedDatabase } = await import('../server/seedData.js')
  await seedDatabase()
  const { createApp } = await import('../server/app.js')
  const server = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  close = () => void server.close()
  admin = await demo('admin')
  employee = await demo('employee')
  shop = (await call<{ items: ClientOption[] }>('/api/clients/options', employee)).json.items[0] as ClientOption
})

after(async () => {
  close()
  await mongoose.disconnect()
  await mongo.stop()
})

test('login: httpOnly cookie, wrong password and injected queries refused', async () => {
  const ok = await call('/api/auth/login', '', 'POST', { email: 'ADMIN@konnach.example', password: 'konnach-2026' })
  assert.equal(ok.status, 200)
  assert.match(ok.cookie, /HttpOnly/)
  assert.match(ok.cookie, /SameSite=Lax/)
  assert.ok(!ok.text.includes('passwordHash'))
  assert.equal((await call('/api/auth/login', '', 'POST', { email: 'admin@konnach.example', password: 'no' })).status, 401)
  assert.equal((await call('/api/auth/login', '', 'POST', { email: { $gt: '' }, password: 'x' })).status, 422)
})

test('roles are enforced by the server', async () => {
  assert.equal((await call('/api/orders')).status, 401)
  assert.equal((await call('/api/orders', 'konnach_session=forged')).status, 401)
  assert.equal((await call('/api/activity', employee)).status, 403)
  assert.equal((await call('/api/users', employee)).status, 403)
  const order = await newOrder()
  assert.equal((await call(`/api/orders/${order.id}`, employee, 'DELETE')).status, 403)
  assert.equal((await call(`/api/orders/${order.id}`, admin, 'DELETE')).status, 200)
})

test('payments: never above what is left, even at the same moment', async () => {
  const order = await newOrder(10_000, 3)
  assert.equal(order.total, 30_000)
  const pay = (amount: number) => call(`/api/orders/${order.id}/payments`, employee, 'POST', { amount, method: 'cash' })
  assert.equal((await pay(30_001)).status, 409)
  const both = await Promise.all([pay(20_000), pay(20_000)])
  assert.deepEqual(both.map((res) => res.status).sort(), [200, 409])
  const now = (await call<{ order: Order }>(`/api/orders/${order.id}`, employee)).json.order
  assert.equal(now.paid, 20_000)
  assert.equal(now.payments.length, 1)
  // With money recorded, the order can be neither cancelled, deleted nor cut below it.
  assert.equal((await call(`/api/orders/${order.id}/status`, employee, 'PATCH', { status: 'cancelled' })).status, 409)
  assert.equal((await call(`/api/orders/${order.id}`, admin, 'DELETE')).status, 409)
  const cut = { client: shop.id, lines: [{ label: 'Harissa', qty: 1, unitPrice: 10_000 }] }
  assert.equal((await call(`/api/orders/${order.id}`, employee, 'PUT', cut)).status, 409)
})

test('status only follows the allowed steps', async () => {
  const order = await newOrder()
  const move = (status: string) => call(`/api/orders/${order.id}/status`, employee, 'PATCH', { status })
  assert.equal((await move('delivered')).status, 409)
  for (const status of ['preparing', 'shipped', 'delivered']) assert.equal((await move(status)).status, 200)
})

test('a client with orders cannot be deleted', async () => {
  await newOrder()
  assert.equal((await call(`/api/clients/${shop.id}`, admin, 'DELETE')).status, 409)
})

test('dashboard figures match the orders', async () => {
  const { OrderModel } = await import('../server/models.js')
  const stats = (await call<Stats>('/api/stats', employee)).json
  const docs = await OrderModel.find({ status: { $ne: 'cancelled' } }).lean()
  assert.equal(stats.outstanding.value, docs.reduce((sum, doc) => sum + doc.total - doc.paid, 0))
  // The dashboard links this figure to the "due" filter: both must show the same orders.
  const due = (await call<{ total: number }>('/api/orders?payment=due', employee)).json
  assert.equal(due.total, stats.outstanding.orders)
  assert.equal(stats.months.length, 12)
  assert.ok(docs.every((doc) => doc.paid === doc.payments.reduce((sum, item) => sum + item.amount, 0)))
})

test('CSV follows the filters and defuses formulas', async () => {
  const created = await call<{ client: { id: string } }>('/api/clients', admin, 'POST', {
    name: '=HYPERLINK("x");1', type: 'cafe', contact: 'Test', phone: '+216 00 000 099', city: 'sfax',
  })
  await call('/api/orders', admin, 'POST', { client: created.json.client.id, lines: [{ label: 'Thé', qty: 1, unitPrice: 1500 }] })
  const csv = (await call('/api/orders/export.csv?q=HYPERLINK', admin)).text
  assert.equal(csv.trim().split('\r\n').length, 2)
  assert.ok(csv.includes(`"'=HYPERLINK(""x"");1"`))
  assert.ok(csv.includes('1,500'))
})

test('accounts: no self-demotion, demo accounts protected, disabling is immediate', async () => {
  const users = (await call<{ items: { id: string; role: string }[] }>('/api/users', admin)).json.items
  const self = users.find((user) => user.role === 'admin')
  const other = users.find((user) => user.role === 'employee')
  assert.equal((await call(`/api/users/${self?.id}`, admin, 'PATCH', { role: 'employee' })).status, 409)
  assert.equal((await call(`/api/users/${other?.id}`, admin, 'PATCH', { active: false })).status, 403)
  const input = { name: 'Test', email: 'test@konnach.example', password: 'longenough', role: 'employee' }
  const made = await call<{ user: { id: string } }>('/api/users', admin, 'POST', input)
  assert.equal(made.status, 201)
  const session = (await call('/api/auth/login', '', 'POST', input)).cookie.split(';')[0] ?? ''
  assert.equal((await call('/api/orders', session)).status, 200)
  await call(`/api/users/${made.json.user.id}`, admin, 'PATCH', { active: false })
  assert.equal((await call('/api/orders', session)).status, 401)
})
