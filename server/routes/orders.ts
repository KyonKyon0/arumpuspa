import { zValidator } from "@hono/zod-validator"
import { Hono, type Context } from "hono"
import {
  ORDER_STATUSES,
  type BouquetSize,
} from "../../shared/constants"
import {
  ApproveOrderSchema,
  RejectOrderSchema,
  type ApproveOrderInput,
  type EmailStatus,
  type OrderStatus,
  type RejectOrderInput,
} from "../../shared/schemas"
import {
  validateApprovalGate,
  type ApprovalItemSnapshot,
} from "../domain/approvalGuard"
import type { PricingBreakdown } from "../domain/pricing"
import type { ResendEmailSender } from "../services/mailer"
import type { InvoicePdfInput } from "../services/pdfInvoice"
import {
  handleGetOrderInvoicePdf,
  handleResendOrderEmail,
} from "./orderInvoiceHandlers"

export interface OrderRecord {
  id: string
  storeId: string
  orderCode: string
  status: OrderStatus
  emailStatus: EmailStatus
  rejectionReason: string | null
  [key: string]: unknown
}

export interface OrderDetailRecord {
  order: OrderRecord
  items: ApprovalItemSnapshot[]
  agentRun: Record<string, unknown> | null
  slotStatus: Record<string, unknown> | null
  /** Sum of BOM material costs for catalog items (used by `validateApprovalGate`). */
  baseMaterialCost: number
  bouquetSize: BouquetSize
}

export interface OrderApproveCommitInput {
  storeId: string
  orderId: string
  payload: ApproveOrderInput
  unlockedItemIds: string[]
  recalculated: PricingBreakdown
}

export interface OrdersStorePort {
  listOrders(
    storeId: string,
    options?: { status?: OrderStatus; limit?: number }
  ): Promise<OrderRecord[]>
  getOrderDetail(
    storeId: string,
    orderId: string
  ): Promise<OrderDetailRecord | null>
  rejectOrder(
    storeId: string,
    orderId: string,
    input: RejectOrderInput
  ): Promise<OrderRecord | null>
  /**
   * Optional atomic post-approval commit hook (Oscar's `orderCommit.ts` + PDF/IK/Resend).
   * When omitted during Phase 4, the Non-Catalog Lock & status guard still run and
   * valid approvals return `501 ORDER_COMMIT_NOT_WIRED` without mutating state.
   */
  commitApprovedOrder?: (
    input: OrderApproveCommitInput
  ) => Promise<{
    ok: true
    order: OrderRecord
    invoicePdfUrl: string | null
    emailStatus: EmailStatus
    restockDraft?: Record<string, unknown> | null
  } | {
    ok: false
    status: 404 | 409 | 500
    code: string
    message: string
  }>
  /**
   * Builds structured invoice data for `GET /:id/invoice.pdf` stream fallback
   * and `POST /:id/resend-email`. Cross-tenant IDs must return `null`.
   */
  getInvoiceInput?: (
    storeId: string,
    orderId: string
  ) => Promise<InvoicePdfInput | null>
  /** Persists updated `email_status` after a manual resend attempt. */
  updateEmailStatus?: (
    storeId: string,
    orderId: string,
    emailStatus: EmailStatus,
    customerEmail?: string
  ) => Promise<void>
}

export interface OrdersRouterOptions {
  store: OrdersStorePort
  /**
   * Must extract verified `storeId` strictly from the JWT session
   * (never from request body or query params).
   */
  verifySellerJwt: (c: Context) => Promise<{ storeId: string } | null>
  /** Optional Resend sender override for offline integration tests. */
  resendClient?: ResendEmailSender
}

const VALID_ORDER_STATUS_SET = new Set<string>(ORDER_STATUSES)

/**
 * Standalone Hono sub-router for `/api/orders/*`.
 * Enforces strict multi-tenant `store_id` isolation (`404` on cross-tenant IDs),
 * server-side Non-Catalog Lock (`409 Conflict` via Oscar's `validateApprovalGate`),
 * and side-effect-free `REJECTED` transitions.
 */
export function createOrdersRouter(options: OrdersRouterOptions): Hono {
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
    let status: OrderStatus | undefined
    if (rawStatus) {
      if (!VALID_ORDER_STATUS_SET.has(rawStatus)) {
        return c.json(
          {
            ok: false,
            error: {
              code: "INVALID_STATUS_FILTER",
              message: "Filter status pesanan tidak valid.",
            },
          },
          400
        )
      }
      status = rawStatus as OrderStatus
    }

    const rawLimit = c.req.query("limit")
    let limit: number | undefined
    if (rawLimit !== undefined) {
      const parsed = Number(rawLimit)
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
        return c.json(
          {
            ok: false,
            error: {
              code: "INVALID_LIMIT",
              message: "Parameter limit harus berupa bilangan bulat 1-100.",
            },
          },
          400
        )
      }
      limit = parsed
    }

    const orders = await options.store.listOrders(storeOrRes, { status, limit })
    return c.json({ orders })
  })

  router.get("/:id", async (c) => {
    const storeOrRes = await requireStoreId(c)
    if (storeOrRes instanceof Response) return storeOrRes

    const detail = await options.store.getOrderDetail(storeOrRes, c.req.param("id"))
    if (!detail) {
      return c.json(
        {
          ok: false,
          error: {
            code: "ORDER_NOT_FOUND",
            message: "Pesanan tidak ditemukan.",
          },
        },
        404
      )
    }

    return c.json({
      order: detail.order,
      items: detail.items,
      agentRun: detail.agentRun,
      slotStatus: detail.slotStatus,
    })
  })

  router.post(
    "/:id/reject",
    zValidator("json", RejectOrderSchema, (result, c) => {
      if (!result.success) {
        return c.json(
          {
            ok: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Alasan penolakan minimal 3 karakter.",
              details: result.error.flatten().fieldErrors,
            },
          },
          400
        )
      }
      return undefined
    }),
    async (c) => {
      const storeOrRes = await requireStoreId(c)
      if (storeOrRes instanceof Response) return storeOrRes

      const orderId = c.req.param("id")
      const detail = await options.store.getOrderDetail(storeOrRes, orderId)
      if (!detail) {
        return c.json(
          {
            ok: false,
            error: {
              code: "ORDER_NOT_FOUND",
              message: "Pesanan tidak ditemukan.",
            },
          },
          404
        )
      }

      if (detail.order.status !== "PENDING_APPROVAL") {
        return c.json(
          {
            ok: false,
            error: {
              code: "INVALID_STATUS",
              message: "Hanya pesanan berstatus PENDING_APPROVAL yang dapat ditolak.",
            },
          },
          409
        )
      }

      const updated = await options.store.rejectOrder(
        storeOrRes,
        orderId,
        c.req.valid("json")
      )
      if (!updated) {
        return c.json(
          {
            ok: false,
            error: {
              code: "ORDER_NOT_FOUND",
              message: "Pesanan tidak ditemukan.",
            },
          },
          404
        )
      }

      return c.json({ order: updated })
    }
  )

  router.post(
    "/:id/approve",
    zValidator("json", ApproveOrderSchema, (result, c) => {
      if (!result.success) {
        return c.json(
          {
            ok: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Data persetujuan pesanan belum lengkap atau tidak valid.",
              details: result.error.flatten().fieldErrors,
            },
          },
          400
        )
      }
      return undefined
    }),
    async (c) => {
      const storeOrRes = await requireStoreId(c)
      if (storeOrRes instanceof Response) return storeOrRes

      const orderId = c.req.param("id")
      const detail = await options.store.getOrderDetail(storeOrRes, orderId)
      if (!detail) {
        return c.json(
          {
            ok: false,
            error: {
              code: "ORDER_NOT_FOUND",
              message: "Pesanan tidak ditemukan.",
            },
          },
          404
        )
      }

      const payload = c.req.valid("json")
      const gate = validateApprovalGate({
        orderStatus: detail.order.status,
        items: detail.items,
        nonCatalogPricing: payload.nonCatalogPricing,
        bouquetSize: detail.bouquetSize,
        baseMaterialCost: detail.baseMaterialCost,
        finalServiceFee: payload.finalServiceFee,
      })

      if (!gate.ok || !gate.recalculated) {
        return c.json(
          {
            ok: false,
            error: {
              code: gate.code ?? "APPROVAL_BLOCKED",
              message:
                gate.message ?? "Pesanan belum dapat disetujui saat ini.",
            },
          },
          409
        )
      }

      if (!options.store.commitApprovedOrder) {
        return c.json(
          {
            ok: false,
            error: {
              code: "ORDER_COMMIT_NOT_WIRED",
              message:
                "Validasi HITL lolos, namun transaksi atomik pasca-approval belum disambungkan.",
            },
          },
          501
        )
      }

      const committed = await options.store.commitApprovedOrder({
        storeId: storeOrRes,
        orderId,
        payload,
        unlockedItemIds: gate.unlockedItemIds ?? [],
        recalculated: gate.recalculated,
      })

      if (!committed.ok) {
        return c.json(
          {
            ok: false,
            error: {
              code: committed.code,
              message: committed.message,
            },
          },
          committed.status
        )
      }

      return c.json({
        order: committed.order,
        invoicePdfUrl: committed.invoicePdfUrl,
        emailStatus: committed.emailStatus,
        ...(committed.restockDraft !== undefined
          ? { restockDraft: committed.restockDraft }
          : {}),
      })
    }
  )

  router.get("/:id/invoice.pdf", async (c) => {
    const storeOrRes = await requireStoreId(c)
    if (storeOrRes instanceof Response) return storeOrRes
    return handleGetOrderInvoicePdf(c, storeOrRes, c.req.param("id"), options.store)
  })

  router.post("/:id/resend-email", async (c) => {
    const storeOrRes = await requireStoreId(c)
    if (storeOrRes instanceof Response) return storeOrRes
    return handleResendOrderEmail(c, storeOrRes, c.req.param("id"), options.store, options.resendClient)
  })

  return router
}
