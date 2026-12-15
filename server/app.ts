import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { connectDB } from './db.js'
import { env } from './env.js'
import { HttpError, requireRole } from './http.js'
import { activityRouter, usersRouter } from './routes/admin.js'
import { authRouter } from './routes/auth.js'
import { clientsRouter } from './routes/clients.js'
import { ordersRouter } from './routes/orders.js'
import { statsRouter } from './routes/stats.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  // Vercel puts the function behind one proxy; needed for real client IPs.
  app.set('trust proxy', 1)

  app.use(helmet())
  app.use(cors({ origin: env.origins, credentials: true }))
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 240,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { error: 'too_many_requests' },
    }),
  )
  app.use(express.json({ limit: '32kb' }))
  app.use(cookieParser())
  app.use(async (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    await connectDB()
    next()
  })

  const team = requireRole('admin', 'employee')
  const admin = requireRole('admin')

  app.get('/api/health', (_req, res) => void res.json({ ok: true, service: 'konnach' }))
  app.use('/api/auth', authRouter)
  app.use('/api/clients', team, clientsRouter)
  app.use('/api/orders', team, ordersRouter)
  app.use('/api/stats', team, statsRouter)
  app.use('/api/activity', admin, activityRouter)
  app.use('/api/users', admin, usersRouter)
  app.use(() => {
    throw new HttpError(404, 'not_found')
  })

  app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(error)
      return
    }
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.code, fields: error.fields })
      return
    }
    // Malformed or oversized JSON, reported by express.json().
    const status = (error as { status?: number } | null)?.status
    if (status && status >= 400 && status < 500) {
      res.status(status).json({ error: 'bad_request' })
      return
    }
    console.error('[api]', error)
    res.status(500).json({ error: 'server_error' })
  })

  return app
}
