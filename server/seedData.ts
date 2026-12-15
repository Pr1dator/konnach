import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import {
  linesTotal,
  orderCode,
  type City,
  type ClientType,
  type OrderLine,
  type OrderStatus,
  type PaymentMethod,
} from '../shared/types.js'
import { ActivityModel, ClientModel, CounterModel, OrderModel, UserModel } from './models.js'

// Everything here is fictional: shops, people, phone numbers and prices.

export const DEMO_PASSWORD = 'konnach-2026'
const USERS = [
  { name: 'Salma (démo)', email: 'admin@konnach.example', role: 'admin', demo: true },
  { name: 'Karim (démo)', email: 'employe@konnach.example', role: 'employee', demo: true },
] as const

const SHOPS: [string, ClientType, City, string][] = [
  ['Épicerie El Amen', 'grocery', 'sfax', 'Hédi'],
  ['Café du Port', 'cafe', 'sfax', 'Nizar'],
  ['Restaurant La Voile', 'restaurant', 'mahdia', 'Olfa'],
  ['Pâtisserie Yasmine', 'pastry', 'sfax', 'Yasmine'],
  ['Hôtel Dar Jasmin', 'hotel', 'sousse', 'Walid'],
  ['Superette Ennour', 'grocery', 'sfax', 'Mourad'],
  ['Café Les Remparts', 'cafe', 'kairouan', 'Anis'],
  ['Épicerie Bab Bhar', 'grocery', 'tunis', 'Samia'],
  ['Restaurant Le Figuier', 'restaurant', 'sfax', 'Rim'],
  ['Pâtisserie Zitouna', 'pastry', 'tunis', 'Foued'],
  ['Café de la Gare', 'cafe', 'gabes', 'Ridha'],
  ['Alimentation Ben Arous', 'grocery', 'tunis', 'Lotfi'],
  ['Hôtel Les Palmes', 'hotel', 'monastir', 'Ines'],
  ['Épicerie El Baraka', 'grocery', 'sidi-bouzid', 'Mongi'],
  ['Restaurant Chez Dada', 'restaurant', 'sousse', 'Dalila'],
  ['Café Panorama', 'cafe', 'sousse', 'Bilel'],
  ['Superette El Medina', 'grocery', 'kairouan', 'Noura'],
  ['Pâtisserie Fleur de Sel', 'pastry', 'sousse', 'Asma'],
  ['Épicerie du Marché', 'grocery', 'mahdia', 'Chokri'],
  ['Restaurant El Kasbah', 'restaurant', 'gabes', 'Tarek'],
  ['Café Sidi Salem', 'cafe', 'mahdia', 'Faten'],
  ['Alimentation Errahma', 'grocery', 'gabes', 'Habib'],
  ['Hôtel Cap Bleu', 'hotel', 'mahdia', 'Sonia'],
  ['Épicerie Les Oliviers', 'grocery', 'sfax', 'Jalel'],
  ['Café Le Métropole', 'cafe', 'tunis', 'Skander'],
  ['Restaurant Dar Nour', 'restaurant', 'kairouan', 'Nour'],
  ['Superette Ezzitouna', 'grocery', 'monastir', 'Adel'],
  ['Pâtisserie Royale', 'pastry', 'monastir', 'Hela'],
  ['Épicerie El Wafa', 'grocery', 'sfax', 'Kamel'],
  ['Café Bleu Marine', 'cafe', 'monastir', 'Slim'],
  ['Restaurant Le Phare', 'restaurant', 'sfax', 'Emna'],
  ['Alimentation Sidi Mansour', 'grocery', 'sfax', 'Fathi'],
  ['Épicerie Ettawfik', 'grocery', 'sidi-bouzid', 'Zied'],
  ['Café El Menzah', 'cafe', 'tunis', 'Amira'],
  ['Pâtisserie El Hana', 'pastry', 'gabes', 'Rania'],
  ['Restaurant Le Patio', 'restaurant', 'tunis', 'Mehdi'],
  ['Superette du Lac', 'grocery', 'tunis', 'Wafa'],
  ['Épicerie Essaada', 'grocery', 'sousse', 'Imed'],
  ['Café des Arts', 'cafe', 'sfax', 'Leila'],
  ['Restaurant El Bhira', 'restaurant', 'mahdia', 'Sami'],
]

/** [label, unit price in millimes, largest usual quantity] */
const PRODUCTS: [string, number, number][] = [
  ['Huile d’olive 5 L', 92_000, 12],
  ['Concentré de tomate (carton de 12)', 38_400, 15],
  ['Harissa (carton de 24)', 43_200, 8],
  ['Thon à l’huile (carton de 48)', 168_000, 5],
  ['Semoule fine 25 kg', 24_500, 20],
  ['Farine 25 kg', 22_000, 25],
  ['Couscous moyen (carton de 12)', 19_800, 14],
  ['Pâtes (carton de 20)', 17_600, 20],
  ['Sucre 50 kg', 72_500, 10],
  ['Café moulu 1 kg', 28_900, 12],
  ['Thé vert (carton de 20)', 54_000, 6],
  ['Eau minérale (pack de 6)', 4_200, 60],
  ['Lait demi-écrémé (pack de 10)', 14_500, 30],
  ['Pois chiches 10 kg', 46_000, 6],
  ['Dattes 5 kg', 41_500, 8],
  ['Amandes 2 kg', 68_000, 5],
]

/** Small seeded random generator: the demo looks the same after every reset. */
function generator(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DAY = 24 * 60 * 60 * 1000
const ORDERS = 412

export async function seedDatabase() {
  const random = generator(2026)
  const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))
  const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)] as T
  const now = Date.now()
  /** A moment in opening hours, 8:00 to 17:59 in Tunisia, `days` after `from` and never in the future. */
  const atWork = (from: number, days: number) => {
    const at = new Date(from + days * DAY)
    at.setUTCHours(int(7, 16), int(0, 59), 0, 0)
    while (at.getTime() > now) at.setTime(at.getTime() - DAY)
    return at
  }
  /** `days` later in opening hours; for a date still to come, a moment between the order and now. */
  const after = (date: Date, days: number) => {
    const at = new Date(date.getTime() + days * DAY)
    at.setUTCHours(int(7, 16), int(0, 59), 0, 0)
    return at.getTime() < now ? at : new Date(date.getTime() + (now - date.getTime()) * random())
  }
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)

  const users = USERS.map((user, index) => ({
    ...user,
    passwordHash,
    active: true,
    createdAt: new Date(now - (400 - index) * DAY),
  }))

  const clients = SHOPS.map(([name, type, city, contact], index) => ({
    _id: new mongoose.Types.ObjectId(),
    name,
    type,
    city,
    contact,
    // 00 000 0xx is not an assigned Tunisian range.
    phone: `+216 00 000 ${String(index + 1).padStart(3, '0')}`,
    notes: index % 9 === 0 ? 'Livraison le matin avant 9 h.' : '',
    // The last five shops joined recently, so the "new clients" figure has something to say.
    createdAt: new Date(now - (index < 35 ? 365 - index * 8 : 48 - (index - 35) * 10) * DAY),
  }))

  const activity: Record<string, unknown>[] = []
  // Orders get a little denser towards today: the business is growing. Sorted, so numbers follow dates.
  const dates = Array.from({ length: ORDERS }, (_, index) => atWork(now, -Math.pow(1 - index / ORDERS, 1.25) * 360)).sort((a, b) => a.getTime() - b.getTime())
  const orders = Array.from({ length: ORDERS }, (_, index) => {
    const number = index + 1
    const date = dates[index] as Date
    const age = (now - date.getTime()) / DAY
    const known = clients.filter((client) => client.createdAt <= date)
    const client = pick(known.length > 0 ? known : clients.slice(0, 1))
    const lines: OrderLine[] = []
    const count = int(1, 5)
    while (lines.length < count) {
      const [label, unitPrice, most] = pick(PRODUCTS)
      if (!lines.some((line) => line.label === label)) lines.push({ label, unitPrice, qty: int(1, most) })
    }
    const total = linesTotal(lines)

    let status: OrderStatus = 'delivered'
    if (age < 1.5) status = 'new'
    else if (age < 4) status = pick(['new', 'preparing', 'preparing'] as const)
    else if (age < 7) status = pick(['preparing', 'shipped', 'shipped', 'delivered'] as const)
    if (age > 4 && random() < 0.04) status = 'cancelled'

    const payments: { amount: number; method: PaymentMethod; at: Date; by: string }[] = []
    const pay = (amount: number, afterDays: number) =>
      payments.push({
        amount,
        method: pick(['cash', 'cash', 'cheque', 'transfer'] as const),
        at: after(date, afterDays),
        by: pick(USERS).name,
      })
    if (status === 'delivered') {
      const luck = random()
      const settled = age > 60 ? 0.95 : 0.62
      if (luck < settled) pay(total, int(1, 12))
      else if (luck < settled + 0.03 + (age > 60 ? 0 : 0.18)) pay(Math.round((total * int(3, 6)) / 10 / 1000) * 1000, int(1, 9))
    }
    const paid = payments.reduce((sum, payment) => sum + payment.amount, 0)
    const _id = new mongoose.Types.ObjectId()

    if (age < 21) {
      const entry = { target: orderCode(number), link: `/app/commandes/${String(_id)}` }
      const by = pick(USERS).name
      activity.push({ ...entry, at: date, by, action: 'order.create', amount: total })
      if (status !== 'new') {
        const from = status === 'delivered' ? 'shipped' : status === 'shipped' ? 'preparing' : 'new'
        activity.push({ ...entry, at: after(date, 1), by, action: 'order.status', from, to: status })
      }
      for (const payment of payments) {
        activity.push({ ...entry, at: payment.at, by: payment.by, action: 'order.payment', amount: payment.amount })
      }
    }
    return { _id, number, client: client._id, lines, payments, total, paid, status, notes: '', date }
  })

  await Promise.all([
    UserModel.deleteMany(),
    ClientModel.deleteMany(),
    OrderModel.deleteMany(),
    ActivityModel.deleteMany(),
    CounterModel.deleteMany(),
  ])
  await Promise.all([
    UserModel.insertMany(users),
    ClientModel.insertMany(clients),
    OrderModel.insertMany(orders),
    ActivityModel.insertMany(activity),
    CounterModel.create({ _id: 'order', value: ORDERS }),
  ])
  return { clients: clients.length, orders: orders.length }
}
