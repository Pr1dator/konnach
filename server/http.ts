import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import type { z } from 'zod'
import type { Activity, Role } from '../shared/types.js'
import { env, isProduction } from './env.js'
import { ActivityModel, UserModel, type UserDoc } from './models.js'

/** Thrown anywhere in a route; app.ts turns it into `{ error, fields? }`. */
export class HttpError extends Error {
  readonly status: number
  readonly code: string
  readonly fields?: Record<string, string>

  constructor(status: number, code: string, fields?: Record<string, string>) {
    super(code)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export function parse<T extends z.ZodTypeAny>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data)
  if (result.success) return result.data
  const fields: Record<string, string> = {}
  for (const issue of result.error.issues) fields[issue.path.join('.') || 'form'] ??= issue.code
  throw new HttpError(422, 'invalid_input', fields)
}

/** Checks `:id` before it reaches a query. */
export function objectId(req: Request): string {
  const id = String(req.params.id)
  if (!/^[a-f\d]{24}$/.test(id)) throw new HttpError(404, 'not_found')
  return id
}

/** Makes user text safe inside a RegExp. */
export const search = (value: string) => new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')

const COOKIE = 'konnach_session'
const SESSION_SECONDS = 8 * 60 * 60
// Lax: browsers never attach the cookie to another site's POST, PATCH or DELETE.
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: isProduction, path: '/' } as const

export function startSession(res: Response, user: UserDoc) {
  const token = jwt.sign({}, env.JWT_SECRET, { subject: String(user._id), expiresIn: SESSION_SECONDS, algorithm: 'HS256' })
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_SECONDS * 1000 })
}

export const endSession = (res: Response) => res.clearCookie(COOKIE, cookieOptions)

/** Reads the user again on every request, so a disabled account or a new role applies at once. */
export async function currentUser(req: Request): Promise<UserDoc | null> {
  const token: unknown = req.cookies?.[COOKIE]
  if (typeof token !== 'string') return null
  let id: string | undefined
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })
    id = typeof payload === 'object' ? payload.sub : undefined
  } catch {
    return null
  }
  const user = id ? await UserModel.findById(id).lean<UserDoc>() : null
  return user?.active ? user : null
}

export function requireRole(...roles: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = (res.locals.user as UserDoc | undefined) ?? (await currentUser(req))
    if (!user) throw new HttpError(401, 'unauthorized')
    if (!roles.includes(user.role)) throw new HttpError(403, 'forbidden')
    res.locals.user = user
    next()
  }
}

export const me = (res: Response) => res.locals.user as UserDoc

export async function log(res: Response, entry: Omit<Activity, 'id' | 'at' | 'by'>) {
  await ActivityModel.create({ ...entry, at: new Date(), by: me(res).name })
}
