import { createServer } from 'node:http'
import { createApp } from './app'
import { connectDatabase } from './config/database'
import { env } from './config/env'
import { initSocket } from './modules/realtime/socket'

async function main(): Promise<void> {
  await connectDatabase()

  const httpServer = createServer(createApp())
  initSocket(httpServer)

  httpServer.listen(env.PORT, () => {
    console.log(`API prête sur http://localhost:${env.PORT}/api`)
  })
}

main().catch((err) => {
  console.error('Démarrage impossible :', err)
  process.exit(1)
})
