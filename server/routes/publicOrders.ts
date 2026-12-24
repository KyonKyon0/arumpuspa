import crypto from "node:crypto"
import { zValidator } from "@hono/zod-validator"
import { and, asc, eq } from "drizzle-orm"
import { Hono } from "hono"
import { ORDER_CODE_PREFIX } from "../../shared/constants"
import { PublicOrderSchema } from "../../shared/schemas"
import { getDb } from "../db/client"
import { agentRuns, catalogItems, orders, stores } from "../db/schema"
import { createRateLimit } from "../middleware/rateLimit"

const publicOrderLimiter = createRateLimit({
  windowMs: 60_000,
  maxRequests: 15,
  keyPrefix: "pub_order",
})

export const publicOrdersRouter = new Hono()

publicOrdersRouter.get("/stores/:slug", async (c) => {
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

  return c.json({ store, catalogSummary })
})

publicOrdersRouter.post(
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

    // Stores incoming public request at PENDING_APPROVAL with zero stock deduction.
    const orderId = `ord_${crypto.randomBytes(6).toString("hex")}`
    const agentRunId = `run_${crypto.randomBytes(6).toString("hex")}`
    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
    const orderCode = `${ORDER_CODE_PREFIX}-${dateStamp}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
    const now = new Date().toISOString()

    await db.transaction(async (tx) => {
      await tx.insert(orders).values({
        id: orderId,
        storeId: store.id,
        orderCode,
        source: "PUBLIC_LINK",
        customerName: input.customerName,
        customerEmail: input.customerEmail?.trim() || null,
        customerContact: input.customerContact?.trim() || null,
        orderMode: "CUSTOM_ITEM",
        rawChatText: input.rawMessage,
        pickupDatetime: input.pickupDatetime,
        status: "PENDING_APPROVAL",
        emailStatus: "PENDING",
        createdAt: now,
        updatedAt: now,
      })

      await tx.insert(agentRuns).values({
        id: agentRunId,
        storeId: store.id,
        orderId,
        status: "PENDING_APPROVAL",
        intentJson: { source: "PUBLIC_LINK" },
        stepsLogJson: [],
        proposedCompositionJson: {},
        warningsJson: [],
        createdAt: now,
      })
    })

    return c.json(
      {
        orderCode,
        status: "PENDING_APPROVAL" as const,
        agentRunId,
      },
      201
    )
  }
)
