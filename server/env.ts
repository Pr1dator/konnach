import 'dotenv/config'
import { randomBytes } from 'node:crypto'

const read = (name: string) => process.env[name]?.trim() || undefined

export const isProduction = process.env.NODE_ENV === 'production'

const secret = read('JWT_SECRET')
// A short secret, or a random one per serverless instance, would expose or break sessions online.
if (isProduction && (secret?.length ?? 0) < 32) {
  throw new Error('JWT_SECRET must be set to at least 32 characters in production')
}

export const env = {
  JWT_SECRET: secret ?? randomBytes(32).toString('hex'),
  PORT: Number(read('PORT')) || 3004,
  origins: (read('CORS_ORIGINS') ?? 'http://localhost:5177,http://127.0.0.1:5177').split(',').map((value) => value.trim()),
}

/** Demo mode opens one-click accounts to everyone. Never turn it on for a real business. */
export const isDemo = () => read('DEMO_MODE') === 'true'
