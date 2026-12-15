import { connectDB } from './db.js'
import { env } from './env.js'

// Local development only. Without MONGODB_URI, a real MongoDB runs in memory
// with the demo data: changes last until the API restarts.
if (!process.env.MONGODB_URI) {
  const { MongoMemoryServer } = await import('mongodb-memory-server-core')
  console.log('[db] starting MongoDB in memory (the first run downloads it, a few minutes)…')
  const server = await MongoMemoryServer.create()
  process.env.MONGODB_URI = server.getUri('konnach')
  process.env.DEMO_MODE = 'true'
  await connectDB()
  const { seedDatabase } = await import('./seedData.js')
  console.log('[db] demo data:', await seedDatabase())
}

const { createApp } = await import('./app.js')
createApp().listen(env.PORT, '127.0.0.1', () => {
  console.log(`[api] Konnach on http://127.0.0.1:${env.PORT}/api/health`)
})
