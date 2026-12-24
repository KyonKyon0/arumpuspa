import fs from "node:fs"
import path from "node:path"
import { serve } from "@hono/node-server"
import { serveStatic } from "@hono/node-server/serve-static"
import { Hono } from "hono"
import { app } from "./app"
import { getEnv } from "./env"
import { loadDotEnv } from "./loadDotEnv"

loadDotEnv()

// Standalone host server: mounts /api Hono app and serves dist/ SPA on VPS/aaPanel.
const hostApp = new Hono()
hostApp.route("/", app)

const distDir = path.join(process.cwd(), "dist")
if (fs.existsSync(distDir)) {
  const indexHtmlPath = path.join(distDir, "index.html")
  hostApp.use("/*", serveStatic({ root: "./dist" }))
  hostApp.get("*", (c) => {
    const html = fs.readFileSync(indexHtmlPath, "utf8")
    return c.html(html)
  })
}

const { API_PORT } = getEnv()

serve({ fetch: hostApp.fetch, port: API_PORT }, (info) => {
  console.log(`[arumpuspa] listening on http://localhost:${info.port}`)
})
