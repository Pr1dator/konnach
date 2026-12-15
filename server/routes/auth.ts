import bcrypt from 'bcryptjs'
import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { loginSchema } from '../../shared/schemas.js'
import { ROLES } from '../../shared/types.js'
import { isDemo } from '../env.js'
import { HttpError, currentUser, endSession, parse, startSession } from '../http.js'
import { UserModel, toUser, type UserDoc } from '../models.js'

export const authRouter = Router()

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'too_many_attempts' },
})

// Compared against when the e-mail is unknown, so both failures take the same time.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10)

authRouter.get('/me', async (req, res) => {
  const user = await currentUser(req)
  res.json({ user: user ? toUser(user) : null, demo: isDemo() })
})

authRouter.post('/login', limiter, async (req, res) => {
  const { email, password } = parse(loginSchema, req.body)
  const user = await UserModel.findOne({ email }).select('+passwordHash').lean<UserDoc>()
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !ok || !user.active) throw new HttpError(401, 'bad_credentials')
  startSession(res, user)
  res.json({ user: toUser(user) })
})

/** One-click demo accounts. */
authRouter.post('/demo', limiter, async (req, res) => {
  if (!isDemo()) throw new HttpError(404, 'not_found')
  const { role } = parse(z.object({ role: z.enum(ROLES) }), req.body)
  const user = await UserModel.findOne({ demo: true, role }).lean<UserDoc>()
  if (!user) throw new HttpError(503, 'demo_unavailable')
  startSession(res, user)
  res.json({ user: toUser(user) })
})

authRouter.post('/logout', (_req, res) => {
  endSession(res)
  res.json({ ok: true })
})
