import { getRequestListener } from "@hono/node-server"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"

/**
 * Dev-only middleware that mounts the Hono `/api/*` app directly inside Vite
 * so `npm run dev` serves both frontend and backend on one port (same-origin,
 * matching production Vercel) with zero extra dependencies or second terminal.
 */
function honoApiDevPlugin(): Plugin {
  return {
    name: "arumpuspa-hono-api-dev",
    apply: "serve",
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "")
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) {
          process.env[key] = value
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? ""
        if (url !== "/api" && !url.startsWith("/api/") && !url.startsWith("/api?")) {
          next()
          return
        }

        try {
          const mod = (await server.ssrLoadModule("/server/app.ts")) as {
            app: { fetch: (request: Request) => Response | Promise<Response> }
          }
          const listener = getRequestListener(mod.app.fetch)
          await listener(req, res)
        } catch (err) {
          next(err)
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), honoApiDevPlugin()],
})
