import { Hono, type Context } from "hono"
import { RESTOCK_STATUSES } from "../../shared/constants"
import {
  ApproveRestockSchema,
  RejectRestockSchema,
  type RestockStatus,
} from "../../shared/schemas"

export interface RestockItemAdjustment {
  materialId: string
  qtyToBuy: number
  unitCost?: number
}

export interface RestockDraftRecord {
  id: string
  storeId: string
  status: RestockStatus
  items: Array<{
    materialId: string
    name: string
    unit: string
    qtyToBuy: number
    unitCost: number
    subtotal: number
  }>
  estimatedTotalCost: number
  aiSummary: string | null
  reviewedAt: string | null
  createdAt: string
  [key: string]: unknown
}

export interface RestockStorePort {
  listDrafts(
    storeId: string,
    status?: RestockStatus
  ): Promise<RestockDraftRecord[]>
  getDraft(
    storeId: string,
    draftId: string
  ): Promise<RestockDraftRecord | null>
  approveDraft(
    storeId: string,
    draftId: string,
    adjustments?: RestockItemAdjustment[]
  ): Promise<{
    draft: RestockDraftRecord
    ledgerEntry: Record<string, unknown>
  } | null>
  rejectDraft(
    storeId: string,
    draftId: string,
    reason?: string
  ): Promise<RestockDraftRecord | null>
}

export interface RestockRouterOptions {
  store: RestockStorePort
  verifySellerJwt: (c: Context) => Promise<{ storeId: string } | null>
}

const VALID_RESTOCK_STATUS_SET = new Set<string>(RESTOCK_STATUSES)

async function parseOptionalJson(c: Context): Promise<{ ok: true; data: unknown } | { ok: false }> {
  const contentType = c.req.header("content-type") ?? ""
  if (!contentType.includes("application/json")) {
    return { ok: true, data: {} }
  }
  const text = await c.req.text()
  if (!text.trim()) return { ok: true, data: {} }
  try {
    return { ok: true, data: JSON.parse(text) }
  } catch {
    return { ok: false }
  }
}

/**
 * Standalone Hono sub-router for `/api/restock-drafts/*` (HITL Gate ke-2).
 * Accepts both `{ items }` (Hana hook) and `{ adjustedItems }` (`shared/schemas.ts`)
 * on approve, and tolerates empty request bodies on reject.
 */
export function createRestockRouter(options: RestockRouterOptions): Hono {
  const router = new Hono()

  async function requireStoreId(c: Context): Promise<string | Response> {
    const session = await options.verifySellerJwt(c)
    if (!session?.storeId) {
      return c.json(
        {
          ok: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Diperlukan sesi penjual yang valid.",
          },
        },
        401
      )
    }
    return session.storeId
  }

  router.get("/", async (c) => {
    const storeOrRes = await requireStoreId(c)
    if (storeOrRes instanceof Response) return storeOrRes

    const rawStatus = c.req.query("status")
    let status: RestockStatus | undefined
    if (rawStatus) {
      if (!VALID_RESTOCK_STATUS_SET.has(rawStatus)) {
        return c.json(
          {
            ok: false,
            error: {
              code: "INVALID_STATUS_FILTER",
              message: "Filter status draf restock tidak valid.",
            },
          },
          400
        )
      }
      status = rawStatus as RestockStatus
    }

    const drafts = await options.store.listDrafts(storeOrRes, status)
    return c.json({ drafts })
  })

  router.post("/:id/approve", async (c) => {
    const storeOrRes = await requireStoreId(c)
    if (storeOrRes instanceof Response) return storeOrRes

    const parsedBody = await parseOptionalJson(c)
    if (!parsedBody.ok) {
      return c.json(
        {
          ok: false,
          error: { code: "INVALID_JSON", message: "Format JSON tidak valid." },
        },
        400
      )
    }

    const validation = ApproveRestockSchema.safeParse(parsedBody.data)
    if (!validation.success) {
      return c.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Data penyesuaian restock tidak valid.",
            details: validation.error.flatten().fieldErrors,
          },
        },
        400
      )
    }

    const draftId = c.req.param("id")
    const existing = await options.store.getDraft(storeOrRes, draftId)
    if (!existing) {
      return c.json(
        {
          ok: false,
          error: { code: "RESTOCK_NOT_FOUND", message: "Draf restock tidak ditemukan." },
        },
        404
      )
    }
    if (existing.status !== "PENDING_APPROVAL") {
      return c.json(
        {
          ok: false,
          error: {
            code: "INVALID_STATUS",
            message: "Hanya draf restock PENDING_APPROVAL yang dapat disetujui.",
          },
        },
        409
      )
    }

    const adjustments = validation.data.adjustedItems ?? validation.data.items
    const committed = await options.store.approveDraft(storeOrRes, draftId, adjustments)
    if (!committed) {
      return c.json(
        {
          ok: false,
          error: { code: "RESTOCK_NOT_FOUND", message: "Draf restock tidak ditemukan." },
        },
        404
      )
    }

    return c.json({ draft: committed.draft, ledgerEntry: committed.ledgerEntry })
  })

  router.post("/:id/reject", async (c) => {
    const storeOrRes = await requireStoreId(c)
    if (storeOrRes instanceof Response) return storeOrRes

    const parsedBody = await parseOptionalJson(c)
    if (!parsedBody.ok) {
      return c.json(
        {
          ok: false,
          error: { code: "INVALID_JSON", message: "Format JSON tidak valid." },
        },
        400
      )
    }

    const validation = RejectRestockSchema.safeParse(parsedBody.data)
    if (!validation.success) {
      return c.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Alasan penolakan tidak valid.",
            details: validation.error.flatten().fieldErrors,
          },
        },
        400
      )
    }

    const draftId = c.req.param("id")
    const existing = await options.store.getDraft(storeOrRes, draftId)
    if (!existing) {
      return c.json(
        {
          ok: false,
          error: { code: "RESTOCK_NOT_FOUND", message: "Draf restock tidak ditemukan." },
        },
        404
      )
    }
    if (existing.status !== "PENDING_APPROVAL") {
      return c.json(
        {
          ok: false,
          error: {
            code: "INVALID_STATUS",
            message: "Hanya draf restock PENDING_APPROVAL yang dapat ditolak.",
          },
        },
        409
      )
    }

    const updated = await options.store.rejectDraft(
      storeOrRes,
      draftId,
      validation.data.reason
    )
    if (!updated) {
      return c.json(
        {
          ok: false,
          error: { code: "RESTOCK_NOT_FOUND", message: "Draf restock tidak ditemukan." },
        },
        404
      )
    }

    return c.json({ draft: updated })
  })

  return router
}
