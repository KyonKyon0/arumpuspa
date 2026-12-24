import crypto from "node:crypto"
import { zValidator } from "@hono/zod-validator"
import { and, asc, eq } from "drizzle-orm"
import { Hono } from "hono"
import { ORDER_CODE_PREFIX } from "../../shared/constants"
import { PublicOrderSchema } from "../../shared/schemas"
import type { AgentStepLog, AgentToolDeps, AgentWarning } from "../agent/contracts"
import type { GroqAgentClient } from "../agent/groqClient"
import { runAgentIntakePipeline } from "../agent/runner"
import { getDb } from "../db/client"
import { agentRuns, catalogItems, orders, stores } from "../db/schema"
import { createRateLimit } from "../middleware/rateLimit"
import { createTursoAgentDeps } from "../services/agentDeps"

const publicOrderLimiter = createRateLimit({
  windowMs: 60_000,
  maxRequests: 15,
  keyPrefix: "pub_order",
})

async function saveFallbackPendingOrder(params: {
  storeId: string
  customerName: string
  customerEmail?: string
  customerContact?: string
  pickupDatetime: string
  rawMessage: string
  reasonCode: string
  reasonMessage: string
  steps?: AgentStepLog[]
}): Promise<{ orderCode: string; status: "PENDING_APPROVAL"; agentRunId: string }> {
  const db = getDb()
  const orderId = `ord_${crypto.randomBytes(6).toString("hex")}`
  const agentRunId = `run_${crypto.randomBytes(6).toString("hex")}`
  const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
  const orderCode = `${ORDER_CODE_PREFIX}-${dateStamp}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
  const now = new Date().toISOString()

  const fallbackSteps = (params.steps ?? []).map((s) => ({
    stage: s.stage,
    model: s.model,
    tool_name: s.toolName,
    input: s.input,
    output: s.output,
    duration_ms: s.durationMs,
    status: s.status,
  }))
  const warnings: AgentWarning[] = [
    {
      code: params.reasonCode,
      severity: "MEDIUM",
      message: params.reasonMessage,
    },
  ]

  await db.transaction(async (tx) => {
    await tx.insert(orders).values({
      id: orderId,
      storeId: params.storeId,
      orderCode,
      source: "PUBLIC_LINK",
      customerName: params.customerName,
      customerEmail: params.customerEmail?.trim() || null,
      customerContact: params.customerContact?.trim() || null,
      orderMode: "CUSTOM_ITEM",
      rawChatText: params.rawMessage,
      pickupDatetime: params.pickupDatetime,
      status: "PENDING_APPROVAL",
      emailStatus: "PENDING",
      createdAt: now,
      updatedAt: now,
    })

    await tx.insert(agentRuns).values({
      id: agentRunId,
      storeId: params.storeId,
      orderId,
      status: "PENDING_APPROVAL",
      intentJson: { source: "PUBLIC_LINK", fallback: params.reasonCode },
      stepsLogJson: fallbackSteps,
      proposedCompositionJson: {},
      warningsJson: warnings,
      createdAt: now,
    })
  })

  return { orderCode, status: "PENDING_APPROVAL", agentRunId }
}

export interface PublicOrdersRouterOptions {
  agentDeps?: AgentToolDeps
  groqClient?: GroqAgentClient
}

export function createPublicOrdersRouter(options?: PublicOrdersRouterOptions): Hono {
  const router = new Hono()

  router.get("/stores/:slug", async (c) => {
    const slug = c.req.param("slug")
    const db = getDb()

    const [store] = await db
      .select({ id: stores.id, slug: stores.slug, name: stores.name })
      .from(stores)
      .where(eq(stores.slug, slug))
      .limit(1)

    if (!store) {
      return c.json(
        { ok: false, error: { code: "STORE_NOT_FOUND", message: "Toko tidak ditemukan." } },
        404
      )
    }

    const catalogSummary = await db
      .select({
        id: catalogItems.id,
        name: catalogItems.name,
        itemType: catalogItems.itemType,
        craftType: catalogItems.craftType,
        sellingPrice: catalogItems.sellingPrice,
        stemsPerPack: catalogItems.stemsPerPack,
        imageUrl: catalogItems.imageUrl,
      })
      .from(catalogItems)
      .where(and(eq(catalogItems.storeId, store.id), eq(catalogItems.isActive, 1)))
      .orderBy(asc(catalogItems.itemType), asc(catalogItems.name))

    c.header("Cache-Control", "public, max-age=30, stale-while-revalidate=120")
    return c.json({ store, catalogSummary })
  })

  router.post(
    "/stores/:slug/orders",
    publicOrderLimiter,
    zValidator("json", PublicOrderSchema),
    async (c) => {
      const slug = c.req.param("slug")
      const input = c.req.valid("json")
      const db = getDb()

      const [store] = await db
        .select({ id: stores.id })
        .from(stores)
        .where(eq(stores.slug, slug))
        .limit(1)

      if (!store) {
        return c.json(
          { ok: false, error: { code: "STORE_NOT_FOUND", message: "Toko tidak ditemukan." } },
          404
        )
      }

      const deps = options?.agentDeps ?? createTursoAgentDeps()

      // Run 3-stage AI agent pipeline with HITL checkpoint (zero stock deduction).
      // Fallback safely to manual PENDING_APPROVAL so a buyer's checkout is never lost.
      try {
        const result = await runAgentIntakePipeline(
          {
            storeId: store.id,
            source: "PUBLIC_LINK",
            customerName: input.customerName,
            customerEmail: input.customerEmail,
            customerContact: input.customerContact,
            rawMessage: input.rawMessage,
            pickupDatetime: input.pickupDatetime,
          },
          deps,
          options?.groqClient
        )

        if (result.status === "PENDING_APPROVAL" && result.orderCode) {
          return c.json(
            {
              orderCode: result.orderCode,
              status: "PENDING_APPROVAL" as const,
              agentRunId: result.agentRunId,
            },
            201
          )
        }

        // Checkout submissions must never be silently dropped as FAQ_CLOSED.
        const fallback = await saveFallbackPendingOrder({
          storeId: store.id,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerContact: input.customerContact,
          pickupDatetime: input.pickupDatetime,
          rawMessage: input.rawMessage,
          reasonCode: "CHECKOUT_CLASSIFIED_AS_FAQ",
          reasonMessage:
            "Pesan checkout terdeteksi sebagai FAQ oleh triage; pesanan tetap disimpan untuk ditinjau manual penjual.",
          steps: result.steps,
        })
        return c.json(fallback, 201)
      } catch (err) {
        console.error(
          "[publicOrders:agentFallback]",
          err instanceof Error ? err.message : "Unknown error"
        )
        const fallback = await saveFallbackPendingOrder({
          storeId: store.id,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerContact: input.customerContact,
          pickupDatetime: input.pickupDatetime,
          rawMessage: input.rawMessage,
          reasonCode: "AI_FALLBACK_MANUAL_REVIEW",
          reasonMessage:
            "Agen AI belum sempat memproses checkout ini. Silakan tinjau dan lengkapi rincian secara manual.",
          steps: [
            {
              stage: "TRIAGE",
              durationMs: 0,
              status: "FAILED",
              output: { error: "AGENT_FALLBACK_MANUAL_REVIEW" },
            },
          ],
        })
        return c.json(fallback, 201)
      }
    }
  )

  return router
}

export const publicOrdersRouter = createPublicOrdersRouter()
