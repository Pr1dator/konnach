import { z } from 'zod'
import { CITIES, CLIENT_TYPES, ORDER_STATUSES, PAYMENT_FILTERS, PAYMENT_METHODS, ROLES } from './types.js'

/** Money is stored in millimes (1 DT = 1000) so sums are always exact. */
const millimes = z.number().int().min(1).max(100_000_000)
const text = (max: number) => z.string().trim().max(max)

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(200),
})

export const clientSchema = z.object({
  name: text(80).min(2),
  type: z.enum(CLIENT_TYPES),
  contact: text(80).min(2),
  phone: text(20).regex(/^\+?[\d ]{8,20}$/),
  city: z.enum(CITIES),
  notes: text(500).default(''),
})
export type ClientInput = z.infer<typeof clientSchema>

export const lineSchema = z.object({
  label: text(80).min(2),
  qty: z.number().int().min(1).max(10_000),
  unitPrice: millimes,
})
export type OrderLine = z.infer<typeof lineSchema>

export const orderSchema = z.object({
  client: z.string().regex(/^[a-f\d]{24}$/),
  lines: z.array(lineSchema).min(1).max(30),
  notes: text(500).default(''),
})
export type OrderInput = z.infer<typeof orderSchema>

export const statusSchema = z.object({ status: z.enum(ORDER_STATUSES) })
export const paymentSchema = z.object({ amount: millimes, method: z.enum(PAYMENT_METHODS) })
export type PaymentInput = z.infer<typeof paymentSchema>

const password = z.string().min(8).max(72)
export const userCreateSchema = z.object({
  name: text(60).min(2),
  email: z.string().trim().toLowerCase().email().max(120),
  password,
  role: z.enum(ROLES),
})
export type UserCreate = z.infer<typeof userCreateSchema>
export const userPatchSchema = z
  .object({ role: z.enum(ROLES), active: z.boolean(), password })
  .partial()
  .refine((value) => Object.keys(value).length > 0)
export type UserPatch = z.infer<typeof userPatchSchema>

const page = z.coerce.number().int().min(1).max(10_000).catch(1)
const q = z.string().trim().max(80).catch('')
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => !Number.isNaN(Date.parse(value)))
  .optional()
  .catch(undefined)

export const clientQuerySchema = z.object({
  q,
  page,
  type: z.enum(CLIENT_TYPES).optional().catch(undefined),
  city: z.enum(CITIES).optional().catch(undefined),
  sort: z.enum(['name', 'recent', 'balance']).catch('name'),
})
export const orderQuerySchema = z.object({
  q,
  page,
  status: z.enum(ORDER_STATUSES).optional().catch(undefined),
  payment: z.enum(PAYMENT_FILTERS).optional().catch(undefined),
  city: z.enum(CITIES).optional().catch(undefined),
  from: day,
  to: day,
  sort: z.enum(['recent', 'oldest', 'total']).catch('recent'),
})
export type OrderQuery = z.infer<typeof orderQuerySchema>
