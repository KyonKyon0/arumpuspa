import { eq } from "drizzle-orm"
import { Hono } from "hono"
import { z } from "zod"
import type { OrderStatus, PaymentStatus } from "../../shared/schemas"
import { getDb } from "../db/client"
import { orders, stores } from "../db/schema"
import { createRateLimit } from "../middleware/rateLimit"
import {
  buildPaymentSimulationUrl,
  verifyPaymentToken,
} from "../services/paymentToken"

const confirmPaymentLimiter = createRateLimit({
  windowMs: 60_000,
  maxRequests: 20,
  keyPrefix: "pub_pay",
})

const ConfirmPaymentBodySchema = z.object({
  token: z.string().trim().min(1),
})

const PAYABLE_STATUSES = new Set<string>(["CONFIRMED", "IN_PRODUCTION", "COMPLETED"])

export interface PublicPaymentOrderRow {
  id: string
  storeId: string
  storeName: string
  storeSlug: string
  orderCode: string
  customerName: string
  pickupDatetime: string
  totalPrice: number
  status: OrderStatus
  paymentStatus: PaymentStatus
}

export interface PublicPaymentStorePort {
  findByOrderCode(orderCode: string): Promise<PublicPaymentOrderRow | null>
  markOrderPaid(orderId: string, paidAtIso: string): Promise<void>
}

export function createTursoPublicPaymentStore(): PublicPaymentStorePort {
  return {
    async findByOrderCode(orderCode) {
      const db = getDb()
      const [row] = await db
        .select({
          id: orders.id,
          storeId: orders.storeId,
          storeName: stores.name,
          storeSlug: stores.slug,
          orderCode: orders.orderCode,
          customerName: orders.customerName,
          pickupDatetime: orders.pickupDatetime,
          totalPrice: orders.totalPrice,
          status: orders.status,
          paymentStatus: orders.paymentStatus,
        })
        .from(orders)
        .innerJoin(stores, eq(stores.id, orders.storeId))
        .where(eq(orders.orderCode, orderCode))
        .limit(1)
      if (!row) return null
      return {
        ...row,
        status: row.status as OrderStatus,
        paymentStatus: row.paymentStatus as PaymentStatus,
      }
    },

    async markOrderPaid(orderId, paidAtIso) {
      // Zero duplicate ledger entries: REVENUE & COGS_HPP are written once at seller approve.
      await getDb()
        .update(orders)
        .set({ paymentStatus: "PAID", updatedAt: paidAtIso })
        .where(eq(orders.id, orderId))
    },
  }
}

export interface PublicPaymentRouterOptions {
  store?: PublicPaymentStorePort
  secretOverride?: string
  baseUrlOverride?: string
}

/**
 * ADR-002 simulated QR payment confirmation routes mounted under `/api/public`.
 * Uses constant-time HMAC verification, strict state guard (`409`), and
 * idempotent `payment_status = 'PAID'` updates without duplicating ledger rows.
 */
export function createPublicPaymentRouter(options?: PublicPaymentRouterOptions): Hono {
  const router = new Hono()
  const store = options?.store ?? createTursoPublicPaymentStore()

  router.get("/orders/:orderCode/payment", async (c) => {
    const orderCode = (c.req.param("orderCode") ?? "").trim()
    const token = c.req.query("token") ?? ""

    if (!token.trim()) {
      return c.json(
        {
          ok: false,
          error: {
            code: "MISSING_PAYMENT_TOKEN",
            message: "Token pembayaran tidak ditemukan.",
          },
        },
        401
      )
    }

    const row = await store.findByOrderCode(orderCode)
    if (!row) {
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

    const valid = verifyPaymentToken(
      { orderCode: row.orderCode, orderId: row.id, storeId: row.storeId },
      token,
      options?.secretOverride
    )
    if (!valid) {
      return c.json(
        {
          ok: false,
          error: {
            code: "INVALID_PAYMENT_TOKEN",
            message: "Token pembayaran tidak valid.",
          },
        },
        403
      )
    }

    const paymentUrl = buildPaymentSimulationUrl(
      { orderCode: row.orderCode, orderId: row.id, storeId: row.storeId },
      { baseUrl: options?.baseUrlOverride, secretOverride: options?.secretOverride }
    )

    return c.json({
      orderCode: row.orderCode,
      storeName: row.storeName,
      storeSlug: row.storeSlug,
      customerName: row.customerName,
      pickupDatetime: row.pickupDatetime,
      totalPrice: row.totalPrice,
      status: row.status,
      paymentStatus: row.paymentStatus,
      paymentUrl,
      isDemoSimulation: true,
    })
  })

  router.post(
    "/orders/:orderCode/confirm-payment",
    confirmPaymentLimiter,
    async (c) => {
      const orderCode = (c.req.param("orderCode") ?? "").trim()
      const rawBody = await c.req.json().catch(() => null)
      const parsed = ConfirmPaymentBodySchema.safeParse(rawBody)
      if (!parsed.success) {
        return c.json(
          {
            ok: false,
            error: {
              code: "MISSING_PAYMENT_TOKEN",
              message: "Token pembayaran wajib diisi.",
            },
          },
          401
        )
      }

      const row = await store.findByOrderCode(orderCode)
      if (!row) {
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

      const valid = verifyPaymentToken(
        { orderCode: row.orderCode, orderId: row.id, storeId: row.storeId },
        parsed.data.token,
        options?.secretOverride
      )
      if (!valid) {
        return c.json(
          {
            ok: false,
            error: {
              code: "INVALID_PAYMENT_TOKEN",
              message: "Token pembayaran tidak valid.",
            },
          },
          403
        )
      }

      if (!PAYABLE_STATUSES.has(row.status)) {
        return c.json(
          {
            ok: false,
            error: {
              code: "ORDER_NOT_CONFIRMED",
              message: "Pesanan belum disetujui penjual sehingga belum dapat dibayar.",
            },
          },
          409
        )
      }

      const now = new Date().toISOString()
      if (row.paymentStatus === "PAID") {
        return c.json({
          orderCode: row.orderCode,
          paymentStatus: "PAID" as const,
          alreadyPaid: true,
          paidAt: now,
        })
      }

      await store.markOrderPaid(row.id, now)
      return c.json({
        orderCode: row.orderCode,
        paymentStatus: "PAID" as const,
        alreadyPaid: false,
        paidAt: now,
      })
    }
  )

  return router
}
