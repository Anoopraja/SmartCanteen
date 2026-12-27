import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { projectRoot } from './src/config/config.js'
import { makeApp } from './src/app.js'
import dotenv from "dotenv"

export { makeApp }
dotenv.config()

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const envFile = resolve(projectRoot, '.env')
  if (existsSync(envFile)) process.loadEnvFile(envFile)
  let runtime
  try {
    runtime = await makeApp()
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
  const { app, db } = runtime
  const port = Number(process.env.PORT || 4000)
  const server = app.listen(port, process.env.HOST || '127.0.0.1', () =>
    console.log('SmartCanteen API: http://127.0.0.1:' + port),
  )
  const shutdown = () =>
    server.close(() => db.close().finally(() => process.exit(0)))
  process.once('SIGTERM', shutdown)
  process.once('SIGINT', shutdown)
}
