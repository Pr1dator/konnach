import { createApp } from '../server/app.js'

// Keep this the only file in /api: Vercel turns each one into its own function.
// vercel.json sends every /api/* request here.
export default createApp()
