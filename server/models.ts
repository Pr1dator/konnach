import { Schema, model, type Types } from 'mongoose'
import {
  ACTIONS,
  CITIES,
  CLIENT_TYPES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  ROLES,
  type Activity,
  type Client,
  type ClientInput,
  type Order,
  type OrderLine,
  type OrderRow,
  type OrderStatus,
  type PaymentInput,
  type Role,
  type TeamUser,
} from '../shared/types.js'

type Id = { _id: Types.ObjectId }
type UserFields = {
  name: string
  email: string
  passwordHash: string
  role: Role
  active: boolean
  demo: boolean
  createdAt: Date
}
type ClientFields = ClientInput & { createdAt: Date }
type OrderFields = {
  number: number
  client: Types.ObjectId
  lines: OrderLine[]
  payments: (PaymentInput & { at: Date; by: string })[]
  total: number
  paid: number
  status: OrderStatus
  notes: string
  date: Date
}
type ActivityFields = Omit<Activity, 'id' | 'at'> & { at: Date }

export type UserDoc = UserFields & Id
export type ClientDoc = ClientFields & Id
export type PopulatedOrder = Omit<OrderFields, 'client'> & Id & { client: ClientDoc | null }

const userSchema = new Schema<UserFields>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, required: true },
  active: { type: Boolean, default: true },
  demo: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
})

const clientSchema = new Schema<ClientFields>({
  name: { type: String, required: true, index: true },
  type: { type: String, enum: CLIENT_TYPES, required: true },
  contact: { type: String, required: true },
  phone: { type: String, required: true },
  city: { type: String, enum: CITIES, required: true, index: true },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
})

const orderSchema = new Schema<OrderFields>({
  number: { type: Number, required: true, unique: true },
  client: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
  lines: [
    {
      _id: false,
      label: { type: String, required: true },
      qty: { type: Number, required: true },
      unitPrice: { type: Number, required: true },
    },
  ],
  payments: [
    {
      _id: false,
      amount: { type: Number, required: true },
      method: { type: String, enum: PAYMENT_METHODS, required: true },
      at: { type: Date, required: true },
      by: { type: String, required: true },
    },
  ],
  // Sums of `lines` and `payments`, always written in the same update as them.
  total: { type: Number, required: true },
  paid: { type: Number, default: 0 },
  status: { type: String, enum: ORDER_STATUSES, default: 'new', index: true },
  notes: { type: String, default: '' },
  date: { type: Date, required: true, index: true },
})

const activitySchema = new Schema<ActivityFields>({
  at: { type: Date, required: true, index: true },
  by: { type: String, required: true },
  action: { type: String, enum: ACTIONS, required: true },
  target: { type: String, required: true },
  link: { type: String, default: '' },
  from: String,
  to: String,
  amount: Number,
})

export const UserModel = model('User', userSchema)
export const ClientModel = model('Client', clientSchema)
export const OrderModel = model('Order', orderSchema)
export const ActivityModel = model('Activity', activitySchema)
/** Holds the last order number. */
export const CounterModel = model('Counter', new Schema<{ _id: string; value: number }>({ _id: String, value: Number }))

export const toUser = (doc: UserDoc): TeamUser => ({
  id: String(doc._id),
  name: doc.name,
  email: doc.email,
  role: doc.role,
  demo: doc.demo,
  active: doc.active,
  createdAt: doc.createdAt.toISOString(),
})

export const toClient = (doc: ClientDoc): Client => ({
  id: String(doc._id),
  name: doc.name,
  type: doc.type,
  contact: doc.contact,
  phone: doc.phone,
  city: doc.city,
  notes: doc.notes,
  createdAt: doc.createdAt.toISOString(),
})

export const toOrderRow = (doc: PopulatedOrder): OrderRow => ({
  id: String(doc._id),
  number: doc.number,
  client: {
    id: doc.client ? String(doc.client._id) : '',
    name: doc.client?.name ?? '—',
    city: doc.client?.city ?? 'sfax',
  },
  total: doc.total,
  paid: doc.paid,
  status: doc.status,
  date: doc.date.toISOString(),
  items: doc.lines.length,
})

export const toOrder = (doc: PopulatedOrder): Order => ({
  ...toOrderRow(doc),
  lines: doc.lines.map(({ label, qty, unitPrice }) => ({ label, qty, unitPrice })),
  payments: doc.payments.map(({ amount, method, at, by }) => ({ amount, method, by, at: at.toISOString() })),
  notes: doc.notes,
  phone: doc.client?.phone ?? '',
})

export const toActivity = ({ _id, at, by, action, target, link, from, to, amount }: ActivityFields & Id): Activity => ({
  id: String(_id),
  at: at.toISOString(),
  by,
  action,
  target,
  link,
  from,
  to,
  amount,
})
