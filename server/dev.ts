import { serve } from "@hono/node-server"
import { app } from "./app"
import { getEnv } from "./env"

const { API_PORT } = getEnv()

serve({ fetch: app.fetch, port: API_PORT }, (info) => {
  console.log(`[arumpuspa-api] listening on http://localhost:${info.port}`)
})
