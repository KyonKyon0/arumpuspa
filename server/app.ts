import { eq } from "drizzle-orm"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { HTTPException } from "hono/http-exception"
import { checkDbHealth, getDb } from "./db/client"
import { stores } from "./db/schema"
import { tryVerifySellerJwt } from "./middleware/auth"
import { authRouter, demoRouter } from "./routes/auth"
import { catalogRouter } from "./routes/catalog"
import { ledgerRouter } from "./routes/ledger"
import { materialsRouter } from "./routes/materials"
import { createOrdersRouter } from "./routes/orders"
import { publicOrdersRouter } from "./routes/publicOrders"
import { createPublicPaymentRouter } from "./routes/publicPayment"
import { createRestockRouter } from "./routes/restock"
import { createUploadsRouter } from "./routes/uploads"
import { createWebhooksRouter } from "./routes/webhooks"
import { createTursoAgentDeps } from "./services/agentDeps"
import { createTursoOrdersStore } from "./services/tursoOrdersStore"
import { createTursoRestockStore } from "./services/tursoRestockStore"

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

app.route("/auth", authRouter)
app.route("/demo", demoRouter)
app.route("/materials", materialsRouter)
app.route("/catalog", catalogRouter)
app.route("/public", publicOrdersRouter)
app.route("/public", createPublicPaymentRouter())
app.route("/ledger", ledgerRouter)
app.route(
  "/orders",
  createOrdersRouter({
    store: createTursoOrdersStore(),
    verifySellerJwt: tryVerifySellerJwt,
  })
)
app.route(
  "/restock-drafts",
  createRestockRouter({
    store: createTursoRestockStore(),
    verifySellerJwt: tryVerifySellerJwt,
  })
)
app.route(
  "/uploads",
  createUploadsRouter({
    verifySellerJwt: tryVerifySellerJwt,
  })
)

app.route(
  "/webhooks",
  createWebhooksRouter({
    deps: createTursoAgentDeps(),
    verifySellerJwt: tryVerifySellerJwt,
    resolveStoreIdBySlug: async (slug) => {
      const [row] = await getDb()
        .select({ id: stores.id })
        .from(stores)
        .where(eq(stores.slug, slug))
        .limit(1)
      return row?.id ?? null
    },
  })
)
