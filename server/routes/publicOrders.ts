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

interface PendingCheckpointRef {
  orderId: string
  orderCode: string
  agentRunId: string
}

async function createAnalyzingOrder(params: {
  storeId: string
  customerName: string
  customerEmail?: string
  customerContact?: string
  pickupDatetime: string
  rawMessage: string
}): Promise<PendingCheckpointRef> {
  const db = getDb()
  const orderId = `ord_${crypto.randomBytes(6).toString("hex")}`
  const agentRunId = `run_${crypto.randomBytes(6).toString("hex")}`
  const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
  const orderCode = `${ORDER_CODE_PREFIX}-${dateStamp}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
  const now = new Date().toISOString()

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
      status: "ANALYZING",
      emailStatus: "PENDING",
      createdAt: now,
      updatedAt: now,
    })

    await tx.insert(agentRuns).values({
      id: agentRunId,
      storeId: params.storeId,
      orderId,
      status: "ANALYZING",
      intentJson: { source: "PUBLIC_LINK" },
      stepsLogJson: [],
      proposedCompositionJson: {},
      warningsJson: [],
      createdAt: now,
    })
  })

  return { orderId, orderCode, agentRunId }
}

async function finalizeFallbackPendingOrder(params: {
  storeId: string
  checkpoint: PendingCheckpointRef
  reasonCode: string
  reasonMessage: string
  steps?: AgentStepLog[]
}): Promise<void> {
  const db = getDb()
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
    await tx
      .update(orders)
      .set({ status: "PENDING_APPROVAL", updatedAt: now })
      .where(and(eq(orders.id, params.checkpoint.orderId), eq(orders.storeId, params.storeId)))

    await tx
      .update(agentRuns)
      .set({
        status: "PENDING_APPROVAL",
        intentJson: { source: "PUBLIC_LINK", fallback: params.reasonCode },
        stepsLogJson: fallbackSteps,
        warningsJson: warnings,
      })
      .where(and(eq(agentRuns.id, params.checkpoint.agentRunId), eq(agentRuns.storeId, params.storeId)))
  })
}

export interface PublicOrdersRouterOptions {
  agentDeps?: AgentToolDeps
  groqClient?: GroqAgentClient
  /** Optional background-task scheduler (e.g. serverless waitUntil). */
  waitUntil?: (task: Promise<unknown>) => void
  /** Optional test seams for fast unit verification without DB writes. */
  storeHooks?: {
    findStoreIdBySlug: (slug: string) => Promise<string | null>
    createAnalyzingOrder: typeof createAnalyzingOrder
    finalizeFallback: typeof finalizeFallbackPendingOrder
  }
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

      let storeId: string | null
      if (options?.storeHooks) {
        storeId = await options.storeHooks.findStoreIdBySlug(slug)
      } else {
        const [store] = await getDb()
          .select({ id: stores.id })
          .from(stores)
          .where(eq(stores.slug, slug))
          .limit(1)
        storeId = store?.id ?? null
      }

      if (!storeId) {
        return c.json(
          { ok: false, error: { code: "STORE_NOT_FOUND", message: "Toko tidak ditemukan." } },
          404
        )
      }

      const createInitial = options?.storeHooks?.createAnalyzingOrder ?? createAnalyzingOrder
      const finalizeFallback = options?.storeHooks?.finalizeFallback ?? finalizeFallbackPendingOrder

      // Fast-ack: persist ANALYZING order immediately so buyer checkout feels instant (< 500ms)
      // and never hits client timeout or creates duplicate orders on retry.
      const checkpoint = await createInitial({
        storeId,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerContact: input.customerContact,
        pickupDatetime: input.pickupDatetime,
        rawMessage: input.rawMessage,
      })

      const deps = options?.agentDeps ?? createTursoAgentDeps()
      const resolvedStoreId = storeId

      const bgTask = (async () => {
        try {
          const result = await runAgentIntakePipeline(
            {
              existingCheckpoint: checkpoint,
              storeId: resolvedStoreId,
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

          // Checkout submissions must never be silently dropped as FAQ_CLOSED.
          if (result.status !== "PENDING_APPROVAL") {
            await finalizeFallback({
              storeId: resolvedStoreId,
              checkpoint,
              reasonCode: "CHECKOUT_CLASSIFIED_AS_FAQ",
              reasonMessage:
                "Pesan checkout terdeteksi sebagai FAQ oleh triage; pesanan tetap disimpan untuk ditinjau manual penjual.",
              steps: result.steps,
            })
          }
        } catch (err) {
          console.error(
            "[publicOrders:agentFallback]",
            err instanceof Error ? err.message : "Unknown error"
          )
          await finalizeFallback({
            storeId: resolvedStoreId,
            checkpoint,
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
          }).catch((fallbackErr) => {
            console.error(
              "[publicOrders:fallbackWriteFailed]",
              fallbackErr instanceof Error ? fallbackErr.message : "Unknown error"
            )
          })
        }
      })()

      if (options?.waitUntil) {
        options.waitUntil(bgTask)
      } else {
        void bgTask
      }

      return c.json(
        {
          orderCode: checkpoint.orderCode,
          status: "ANALYZING" as const,
          agentRunId: checkpoint.agentRunId,
        },
        201
      )
    }
  )

  return router
}

export const publicOrdersRouter = createPublicOrdersRouter()
