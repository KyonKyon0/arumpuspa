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
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined
          if (id.includes("node_modules/motion") || id.includes("node_modules/framer-motion")) {
            return "vendor-motion"
          }
          if (id.includes("node_modules/@tanstack")) {
            return "vendor-query"
          }
          if (id.includes("node_modules/qrcode")) {
            return "vendor-qrcode"
          }
          return undefined
        },
      },
    },
  },
})
