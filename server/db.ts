import mongoose from 'mongoose'

// Serverless instances are reused: keep one connection between requests.
const store = globalThis as typeof globalThis & { __konnachDb?: Promise<typeof mongoose> }

export function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI
  if (!uri) return Promise.reject(new Error('MONGODB_URI is not configured'))
  store.__konnachDb ??= mongoose
    .connect(uri, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 })
    .catch((error: unknown) => {
      store.__konnachDb = undefined
      throw error
    })
  return store.__konnachDb
}
