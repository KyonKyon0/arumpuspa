import { Hono } from "hono"
import { cors } from "hono/cors"
import { HTTPException } from "hono/http-exception"
import { checkDbHealth } from "./db/client"
import { createWebhooksRouter } from "./routes/webhooks"
import { createMockDeps } from "./stubs/mockDeps"

export const app = new Hono().basePath("/api")

app.use("*", cors())

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json(
      {
        ok: false,
        error: {
          code: `HTTP_${err.status}`,
          message: err.message || "Terjadi kendala pada permintaan.",
        },
      },
      err.status
    )
  }
  console.error("[api:error]", err instanceof Error ? err.message : "Unknown error")
  return c.json(
    {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Terjadi kesalahan pada server. Silakan coba lagi.",
      },
    },
    500
  )
})

app.notFound((c) =>
  c.json(
    {
      ok: false,
      error: {
        code: "NOT_FOUND",
        message: "Endpoint tidak ditemukan.",
      },
    },
    404
  )
)

app.get("/health", async (c) => {
  const db = await checkDbHealth()
  const status = db === "error" ? 500 : 200
  return c.json({ ok: db !== "error", db }, status)
})

const webhookMockDeps = createMockDeps()
app.route(
  "/webhooks",
  createWebhooksRouter({
    deps: webhookMockDeps,
    resolveStoreIdBySlug: async (slug) =>
      slug === "arumpuspa-demo" ? "store_demo_01" : null,
  })
)
