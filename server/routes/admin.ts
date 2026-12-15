import bcrypt from 'bcryptjs'
import { Router } from 'express'
import { z } from 'zod'
import { userCreateSchema, userPatchSchema } from '../../shared/schemas.js'
import { type Activity, type Paged } from '../../shared/types.js'
import { HttpError, log, me, objectId, parse } from '../http.js'
import { ActivityModel, UserModel, toActivity, toUser, type UserDoc } from '../models.js'

export const activityRouter = Router()
const PAGE_SIZE = 20
const pageSchema = z.object({ page: z.coerce.number().int().min(1).max(10_000).catch(1) })

activityRouter.get('/', async (req, res) => {
  const { page } = parse(pageSchema, req.query)
  const [docs, total] = await Promise.all([
    ActivityModel.find().sort({ at: -1, _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    ActivityModel.countDocuments(),
  ])
  const body: Paged<Activity> = {
    items: docs.map(toActivity),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  }
  res.json(body)
})

export const usersRouter = Router()

usersRouter.get('/', async (_req, res) => {
  const docs = await UserModel.find().sort({ createdAt: 1 }).lean<UserDoc[]>()
  res.json({ items: docs.map(toUser) })
})

usersRouter.post('/', async (req, res) => {
  const { password, ...input } = parse(userCreateSchema, req.body)
  if (await UserModel.exists({ email: input.email })) throw new HttpError(409, 'email_taken', { email: 'taken' })
  const doc = await UserModel.create({ ...input, passwordHash: await bcrypt.hash(password, 10) })
  await log(res, { action: 'user.create', target: doc.name, link: '/app/equipe', to: doc.role })
  res.status(201).json({ user: toUser(doc) })
})

usersRouter.patch('/:id', async (req, res) => {
  const id = objectId(req)
  const { password, ...patch } = parse(userPatchSchema, req.body)
  // Nobody can demote or disable themselves, so one active admin always remains.
  if (id === String(me(res)._id)) throw new HttpError(409, 'own_account')
  const user = await UserModel.findById(id)
  if (!user) throw new HttpError(404, 'not_found')
  if (user.demo) throw new HttpError(403, 'demo_protected')
  user.set(patch)
  if (password) user.passwordHash = await bcrypt.hash(password, 10)
  await user.save()
  await log(res, { action: 'user.update', target: user.name, link: '/app/equipe', to: patch.role })
  res.json({ user: toUser(user) })
})
