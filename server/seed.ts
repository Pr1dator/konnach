import mongoose from 'mongoose'
import { connectDB } from './db.js'
import { OrderModel } from './models.js'
import { seedDatabase } from './seedData.js'

// Fills the database in MONGODB_URI with the demo data, replacing what is there.
await connectDB()
const existing = await OrderModel.countDocuments()
if (existing > 0 && !process.argv.includes('--force')) {
  console.error(`[seed] this database already holds ${existing} orders. Run "npm run seed -- --force" to erase them.`)
  process.exitCode = 1
} else {
  console.log('[seed] done:', await seedDatabase())
}
await mongoose.disconnect()
