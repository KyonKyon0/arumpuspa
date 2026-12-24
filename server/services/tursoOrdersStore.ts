import crypto from "node:crypto"
import { and, desc, eq, inArray } from "drizzle-orm"
import type { BouquetSize } from "../../shared/constants"
import type { EmailStatus, OrderStatus } from "../../shared/schemas"
import { getDb } from "../db/client"
import {
  agentRuns,
  catalogItems,
  materials,
  orderItems,
  orders,
  productionSlots,
  restockDrafts,
  stores,
} from "../db/schema"
import { round2 } from "../domain/inventoryWaste"
import type {
  OrderDetailRecord,
  OrderRecord,
  OrdersStorePort,
} from "../routes/orders"
import {
  CommitConflictError,
  CommitNotFoundError,
  commitOrderApproval,
} from "./orderCommit"
import type { InvoicePdfInput } from "./pdfInvoice"
import { tryBuildPaymentSimulationUrl } from "./paymentToken"
import { runPostApprovalFulfillment } from "./postApproval"

const PAYABLE_ORDER_STATUSES = new Set<string>([
  "CONFIRMED",
  "IN_PRODUCTION",
  "COMPLETED",
])

function toOrderRecord(row: typeof orders.$inferSelect): OrderRecord {
  const paymentUrl = PAYABLE_ORDER_STATUSES.has(row.status)
    ? tryBuildPaymentSimulationUrl({
        orderCode: row.orderCode,
        orderId: row.id,
        storeId: row.storeId,
      })
    : null
  return {
    id: row.id,
    storeId: row.storeId,
    orderCode: row.orderCode,
    source: row.source,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerContact: row.customerContact,
    orderMode: row.orderMode,
    rawChatText: row.rawChatText,
    wrappingColor: row.wrappingColor,
    cardText: row.cardText,
    pickupDatetime: row.pickupDatetime,
    serviceFee: row.serviceFee,
    overheadFee: row.overheadFee,
    totalPrice: row.totalPrice,
    estimatedHpp: row.estimatedHpp,
    estimatedProfit: row.estimatedProfit,
    paymentStatus: row.paymentStatus,
    status: row.status as OrderStatus,
    invoicePdfUrl: row.invoicePdfUrl,
    paymentUrl,
    emailStatus: row.emailStatus as EmailStatus,
    rejectionReason: row.rejectionReason,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function inferBouquetSize(raw: unknown): BouquetSize {
  if (raw && typeof raw === "object") {
    const size = (raw as { bouquetSize?: unknown }).bouquetSize
    if (size === "MINI" || size === "MEDIUM" || size === "LARGE") return size
  }
  return "MEDIUM"
}

function mapAgentRun(row: typeof agentRuns.$inferSelect | undefined): Record<string, unknown> | null {
  if (!row) return null
  return {
    id: row.id,
    storeId: row.storeId,
    orderId: row.orderId,
    status: row.status,
    intent: row.intentJson,
    stepsLog: (row.stepsLogJson ?? []).map((s) => ({
      stage: s.stage,
      model: s.model,
      toolName: s.tool_name,
      input: s.input,
      output: s.output,
      durationMs: s.duration_ms,
      status: s.status,
    })),
    proposedComposition: row.proposedCompositionJson,
    proposedReply: row.proposedReply,
    warnings: row.warningsJson ?? [],
    reviewedAt: row.reviewedAt,
    createdAt: row.createdAt,
  }
}

/**
 * Shared batch loader for Nota PDF input (store + order + items + catalog names)
 * reused by both post-approval fulfillment and on-demand PDF/resend routes.
 */
async function loadInvoiceContext(
  storeId: string,
  orderId: string,
  emailOverride?: string | null
): Promise<{
  storeRow: typeof stores.$inferSelect
  orderRow: typeof orders.$inferSelect
  invoiceInput: InvoicePdfInput
} | null> {
  const db = getDb()
  const [[storeRow], [orderRow], itemRows] = await Promise.all([
    db.select().from(stores).where(eq(stores.id, storeId)).limit(1),
    db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.storeId, storeId)))
      .limit(1),
    db.select().from(orderItems).where(eq(orderItems.orderId, orderId)),
  ])
  if (!storeRow || !orderRow) return null

  const catIds = Array.from(
    new Set(
      itemRows
        .map((i) => i.catalogItemId)
        .filter((id): id is string => Boolean(id))
    )
  )
  const catNameMap = new Map<string, string>()
  if (catIds.length > 0) {
    const catRows = await db
      .select({ id: catalogItems.id, name: catalogItems.name })
      .from(catalogItems)
      .where(
        and(eq(catalogItems.storeId, storeId), inArray(catalogItems.id, catIds))
      )
    for (const c of catRows) catNameMap.set(c.id, c.name)
  }

  return {
    storeRow,
    orderRow,
    invoiceInput: {
      storeName: storeRow.name,
      storeSlug: storeRow.slug,
      orderCode: orderRow.orderCode,
      issuedAt: orderRow.updatedAt,
      pickupDatetime: orderRow.pickupDatetime,
      customerName: orderRow.customerName,
      customerEmail: emailOverride?.trim() || orderRow.customerEmail,
      customerContact: orderRow.customerContact,
      wrappingColor: orderRow.wrappingColor,
      cardText: orderRow.cardText,
      items: itemRows.map((i) => ({
        name:
          (i.catalogItemId ? catNameMap.get(i.catalogItemId) : undefined) ??
          i.customItemName ??
          "Item Custom",
        qty: i.qtyPacks,
        unitLabel: "pack",
        unitPrice: i.unitPrice,
        subtotal: i.unitPrice * i.qtyPacks,
        isNonCatalog: i.isNonCatalog === 1,
      })),
      serviceFee: orderRow.serviceFee,
      totalPrice: orderRow.totalPrice,
      paymentStatus: orderRow.paymentStatus as InvoicePdfInput["paymentStatus"],
      paymentSimulationUrl: tryBuildPaymentSimulationUrl({
        orderCode: orderRow.orderCode,
        orderId: orderRow.id,
        storeId: orderRow.storeId,
      }),
    },
  }
}

/**
 * Turso/Drizzle implementation of `OrdersStorePort` connecting Ridho's
 * `/api/orders/*` router to Oscar's atomic `commitOrderApproval` and
 * isolated `runPostApprovalFulfillment` (PDF QR + ImageKit + Resend + Restock).
 * Strictly follows `docs/BACKEND-ALGORITHMS.md` (zero N+1, `Map` O(1), `Promise.all`).
 */
export function createTursoOrdersStore(): OrdersStorePort {
  return {
    async listOrders(storeId, options) {
      const db = getDb()
      const whereClause = options?.status
        ? and(eq(orders.storeId, storeId), eq(orders.status, options.status))
        : eq(orders.storeId, storeId)

      const rows = await db
        .select()
        .from(orders)
        .where(whereClause)
        .orderBy(desc(orders.createdAt))
        .limit(options?.limit ?? 100)

      return rows.map(toOrderRecord)
    },

    async getOrderDetail(storeId, orderId): Promise<OrderDetailRecord | null> {
      const db = getDb()
      const [orderRow] = await db
        .select()
        .from(orders)
        .where(and(eq(orders.id, orderId), eq(orders.storeId, storeId)))
        .limit(1)

      if (!orderRow) return null

      const slotDate = orderRow.pickupDatetime.slice(0, 10)
      const [itemRows, runRows, slotRows] = await Promise.all([
        db.select().from(orderItems).where(eq(orderItems.orderId, orderId)),
        db
          .select()
          .from(agentRuns)
          .where(and(eq(agentRuns.storeId, storeId), eq(agentRuns.orderId, orderId)))
          .orderBy(desc(agentRuns.createdAt))
          .limit(1),
        db
          .select()
          .from(productionSlots)
          .where(
            and(
              eq(productionSlots.storeId, storeId),
              eq(productionSlots.slotDate, slotDate)
            )
          )
          .limit(1),
      ])

      // Batch fetch catalog BOMs and referenced materials (zero N+1).
      const catalogIds = Array.from(
        new Set(
          itemRows
            .map((i) => i.catalogItemId)
            .filter((id): id is string => Boolean(id))
        )
      )
      const catalogMap = new Map<string, typeof catalogItems.$inferSelect>()
      const bomNeeds = new Map<string, number>()

      if (catalogIds.length > 0) {
        const catRows = await db
          .select()
          .from(catalogItems)
          .where(
            and(
              eq(catalogItems.storeId, storeId),
              inArray(catalogItems.id, catalogIds)
            )
          )
        for (const cat of catRows) {
          catalogMap.set(cat.id, cat)
        }
        for (const item of itemRows) {
          const cat = item.catalogItemId ? catalogMap.get(item.catalogItemId) : undefined
          if (!cat) continue
          for (const bom of cat.bomRecipeJson ?? []) {
            const prev = bomNeeds.get(bom.material_id) ?? 0
            bomNeeds.set(bom.material_id, round2(prev + bom.qty_needed * item.qtyPacks))
          }
        }
      }

      let baseMaterialCost = 0
      const materialIds = Array.from(bomNeeds.keys())
      if (materialIds.length > 0) {
        const matRows = await db
          .select({ id: materials.id, unitCost: materials.unitCost })
          .from(materials)
          .where(
            and(eq(materials.storeId, storeId), inArray(materials.id, materialIds))
          )
        for (const mat of matRows) {
          baseMaterialCost += Math.round((bomNeeds.get(mat.id) ?? 0) * mat.unitCost)
        }
      }

      const run = runRows[0]
      const slot = slotRows[0] ?? null

      return {
        order: toOrderRecord(orderRow),
        items: itemRows.map((i) => ({
          id: i.id,
          orderId: i.orderId,
          catalogItemId: i.catalogItemId,
          customItemName: i.customItemName,
          color: i.color,
          craftType: i.craftType,
          qtyPacks: i.qtyPacks,
          unitPrice: i.unitPrice,
          unitCostOverride: i.unitCostOverride,
          craftMinutesOverride: i.craftMinutesOverride,
          isNonCatalog: i.isNonCatalog === 1,
        })),
        agentRun: mapAgentRun(run),
        slotStatus: slot
          ? {
              id: slot.id,
              storeId: slot.storeId,
              slotDate: slot.slotDate,
              maxBouquets: slot.maxBouquets,
              bookedBouquets: slot.bookedBouquets,
              maxCraftMinutes: slot.maxCraftMinutes,
              bookedMinutes: slot.bookedMinutes,
              notes: slot.notes,
            }
          : null,
        baseMaterialCost,
        bouquetSize: inferBouquetSize(run?.proposedCompositionJson),
      }
    },

    async rejectOrder(storeId, orderId, input) {
      const db = getDb()
      const now = new Date().toISOString()
      const updated = await db
        .update(orders)
        .set({
          status: "REJECTED",
          rejectionReason: input.reason,
          updatedAt: now,
        })
        .where(
          and(
            eq(orders.id, orderId),
            eq(orders.storeId, storeId),
            eq(orders.status, "PENDING_APPROVAL")
          )
        )
        .returning()

      return updated[0] ? toOrderRecord(updated[0]) : null
    },

    async commitApprovedOrder({ storeId, orderId, payload }) {
      const db = getDb()
      try {
        const committed = await commitOrderApproval({
          storeId,
          orderId,
          input: payload,
        })

        // Fetch fresh store/order/items snapshot after commit (zero external I/O in tx).
        const ctx = await loadInvoiceContext(storeId, orderId, payload.customerEmail)
        if (!ctx) {
          return {
            ok: false,
            status: 404,
            code: "ORDER_NOT_FOUND",
            message: "Pesanan tidak ditemukan.",
          }
        }
        const { storeRow, orderRow, invoiceInput } = ctx

        const fulfillment = await runPostApprovalFulfillment({
          storeSlug: storeRow.slug,
          orderCode: orderRow.orderCode,
          invoice: invoiceInput,
          customerEmail: invoiceInput.customerEmail,
          lowStockItems: committed.lowStockItems,
        })

        const now = new Date().toISOString()
        await db
          .update(orders)
          .set({
            invoicePdfUrl: fulfillment.invoicePdfUrl,
            emailStatus: fulfillment.emailStatus,
            updatedAt: now,
          })
          .where(and(eq(orders.id, orderId), eq(orders.storeId, storeId)))

        let createdDraft: Record<string, unknown> | null = null
        if (committed.lowStockItems.length > 0) {
          const draftId = `rst_${crypto.randomBytes(6).toString("hex")}`
          const draftItems = committed.lowStockItems.map((m) => {
            const qtyToBuy = Math.max(5, Math.ceil(m.minStock * 2 - m.remainingQty))
            return {
              material_id: m.materialId,
              name: m.name,
              unit: m.unit,
              qty_to_buy: qtyToBuy,
              unit_cost: m.unitCost,
              subtotal: Math.round(qtyToBuy * m.unitCost),
            }
          })
          const estimatedTotalCost = draftItems.reduce((s, d) => s + d.subtotal, 0)
          await db.insert(restockDrafts).values({
            id: draftId,
            storeId,
            sourceOrderId: orderId,
            status: "PENDING_APPROVAL",
            itemsJson: draftItems,
            estimatedTotalCost,
            aiSummary: fulfillment.restockSummary ?? null,
            createdAt: now,
          })
          createdDraft = {
            id: draftId,
            storeId,
            sourceOrderId: orderId,
            status: "PENDING_APPROVAL",
            items: draftItems.map((d) => ({
              materialId: d.material_id,
              name: d.name,
              unit: d.unit,
              qtyToBuy: d.qty_to_buy,
              unitCost: d.unit_cost,
              subtotal: d.subtotal,
            })),
            estimatedTotalCost,
            aiSummary: fulfillment.restockSummary ?? null,
            reviewedAt: null,
            createdAt: now,
          }
        }

        return {
          ok: true,
          order: toOrderRecord({
            ...orderRow,
            invoicePdfUrl: fulfillment.invoicePdfUrl,
            emailStatus: fulfillment.emailStatus,
            updatedAt: now,
          }),
          invoicePdfUrl: fulfillment.invoicePdfUrl,
          emailStatus: fulfillment.emailStatus,
          restockDraft: createdDraft,
        }
      } catch (err) {
        if (err instanceof CommitNotFoundError) {
          return { ok: false, status: 404, code: err.code, message: err.message }
        }
        if (err instanceof CommitConflictError) {
          return { ok: false, status: 409, code: err.code, message: err.message }
        }
        throw err
      }
    },

    async getInvoiceInput(storeId, orderId) {
      const ctx = await loadInvoiceContext(storeId, orderId)
      return ctx ? ctx.invoiceInput : null
    },

    async updateEmailStatus(storeId, orderId, emailStatus, customerEmail) {
      const db = getDb()
      const now = new Date().toISOString()
      await db
        .update(orders)
        .set({
          emailStatus,
          ...(customerEmail ? { customerEmail } : {}),
          updatedAt: now,
        })
        .where(and(eq(orders.id, orderId), eq(orders.storeId, storeId)))
    },
  }
}
