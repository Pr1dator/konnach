import type { ClientInput, OrderLine, PaymentInput } from './schemas.js'

// No runtime import here: this file also ships to the browser, the Zod schemas do not.
export type { ClientInput, OrderInput, OrderLine, PaymentInput, UserCreate, UserPatch } from './schemas.js'

export type Lang = 'fr' | 'ar'

export const ROLES = ['admin', 'employee'] as const
export const CLIENT_TYPES = ['grocery', 'cafe', 'restaurant', 'pastry', 'hotel'] as const
export const ORDER_STATUSES = ['new', 'preparing', 'shipped', 'delivered', 'cancelled'] as const
export const PAYMENT_STATES = ['unpaid', 'partial', 'paid'] as const
/** "due": anything still owed, unpaid or partial. */
export const PAYMENT_FILTERS = ['due', ...PAYMENT_STATES] as const
export const PAYMENT_METHODS = ['cash', 'cheque', 'transfer'] as const
export const CITIES = ['sfax', 'sousse', 'tunis', 'gabes', 'mahdia', 'kairouan', 'monastir', 'sidi-bouzid'] as const

export type Role = (typeof ROLES)[number]
export type ClientType = (typeof CLIENT_TYPES)[number]
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export type PaymentState = (typeof PAYMENT_STATES)[number]
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]
export type City = (typeof CITIES)[number]

/** Where an order may go next. The server enforces it, the app only shows these. */
export const NEXT_STATUS: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ['preparing', 'cancelled'],
  preparing: ['shipped', 'new', 'cancelled'],
  shipped: ['delivered', 'preparing'],
  delivered: ['shipped'],
  cancelled: ['new'],
}

export type SessionUser = { id: string; name: string; email: string; role: Role; demo: boolean }
export type TeamUser = SessionUser & { active: boolean; createdAt: string }
export type Client = ClientInput & { id: string; createdAt: string }
export type ClientRow = Client & { orders: number; balance: number }
export type ClientOption = { id: string; name: string; city: City }
export type Payment = PaymentInput & { at: string; by: string }
export type OrderRow = {
  id: string
  number: number
  client: ClientOption
  total: number
  paid: number
  status: OrderStatus
  date: string
  items: number
}
export type Order = OrderRow & { lines: OrderLine[]; payments: Payment[]; notes: string; phone: string }
export type Paged<T> = { items: T[]; total: number; page: number; pages: number }

export const ACTIONS = [
  'order.create',
  'order.update',
  'order.status',
  'order.payment',
  'order.delete',
  'client.create',
  'client.update',
  'client.delete',
  'user.create',
  'user.update',
] as const
export type ActivityAction = (typeof ACTIONS)[number]
export type Activity = {
  id: string
  at: string
  by: string
  action: ActivityAction
  /** What was touched: an order code, a client or a user name. */
  target: string
  link: string
  from?: string
  to?: string
  amount?: number
}

type Trend = { value: number; previous: number }
export type Stats = {
  revenue: Trend
  orders: Trend
  clients: Trend
  outstanding: { value: number; orders: number }
  months: { month: string; billed: number; collected: number }[]
  statuses: { status: OrderStatus; count: number }[]
  cities: { city: City; total: number }[]
  debtors: (ClientOption & { balance: number })[]
  recent: OrderRow[]
}

export function paymentState(order: { total: number; paid: number }): PaymentState {
  if (order.paid <= 0) return 'unpaid'
  return order.paid < order.total ? 'partial' : 'paid'
}

export function linesTotal(lines: Pick<OrderLine, 'qty' | 'unitPrice'>[]): number {
  return lines.reduce((sum, line) => sum + line.qty * line.unitPrice, 0)
}

export function orderCode(number: number): string {
  return `KN-${String(number).padStart(4, '0')}`
}
