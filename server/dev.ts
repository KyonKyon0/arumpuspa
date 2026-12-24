import fs from "node:fs"
import path from "node:path"
import { serve } from "@hono/node-server"
import { serveStatic } from "@hono/node-server/serve-static"
import { Hono } from "hono"
import { compress } from "hono/compress"
import { app } from "./app"
import { getEnv } from "./env"
import { loadDotEnv } from "./loadDotEnv"

loadDotEnv()

// Standalone host server: mounts /api Hono app and serves dist/ SPA on VPS/aaPanel.
const hostApp = new Hono()
hostApp.use("*", compress())
hostApp.route("/", app)

const distDir = path.join(process.cwd(), "dist")
if (fs.existsSync(distDir)) {
  const indexHtmlPath = path.join(distDir, "index.html")
  const cachedIndexHtml = fs.readFileSync(indexHtmlPath, "utf8")

  // Long-lived immutable cache for content-hashed Vite bundles
  hostApp.use("/assets/*", async (c, next) => {
    await next()
    c.header("Cache-Control", "public, max-age=31536000, immutable")
  })
  hostApp.use("/videos/*", async (c, next) => {
    await next()
    c.header("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400")
  })

  hostApp.use("/*", serveStatic({ root: "./dist" }))
  hostApp.get("*", (c) => {
    c.header("Cache-Control", "no-cache")
    return c.html(cachedIndexHtml)
  })
}

const { API_PORT } = getEnv()

serve({ fetch: hostApp.fetch, port: API_PORT }, (info) => {
  console.log(`[arumpuspa] listening on http://localhost:${info.port}`)
})
