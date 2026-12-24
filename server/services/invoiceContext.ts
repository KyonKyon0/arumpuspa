import { and, desc, eq, inArray } from "drizzle-orm"
import type { BouquetSize } from "../../shared/constants"
import { getDb } from "../db/client"
import { agentRuns, catalogItems, orderItems, orders, stores } from "../db/schema"
import {
  calculateRibbonMeters,
  calculateWrappingSheets,
} from "../domain/inventoryWaste"
import { tryBuildPaymentSimulationUrl } from "./paymentToken"
import type { InvoicePdfInput } from "./pdfInvoice"

export function inferBouquetSize(raw: unknown): BouquetSize {
  if (raw && typeof raw === "object") {
    const size = (raw as { bouquetSize?: unknown }).bouquetSize
    if (size === "MINI" || size === "MEDIUM" || size === "LARGE") return size
  }
  return "MEDIUM"
}

function readOptionalNumber(raw: unknown, key: string): number | null {
  if (!raw || typeof raw !== "object") return null
  const val = (raw as Record<string, unknown>)[key]
  return typeof val === "number" && Number.isFinite(val) ? val : null
}

function formatItemDetail(item: typeof orderItems.$inferSelect): string | undefined {
  const parts: string[] = []
  if (item.color?.trim()) parts.push(item.color.trim())
  if (item.craftType?.trim()) parts.push(item.craftType.trim())
  return parts.length > 0 ? parts.join(" · ") : undefined
}

/**
 * Shared batch loader for Nota PDF input (store + order + items + agent run +
 * catalog names) reused by post-approval fulfillment and on-demand PDF/resend routes.
 * Populates deterministic wrapping/ribbon estimates and ADR-002 QR payment URL.
 */
export async function loadInvoiceContext(
  storeId: string,
  orderId: string,
  emailOverride?: string | null
): Promise<{
  storeRow: typeof stores.$inferSelect
  orderRow: typeof orders.$inferSelect
  invoiceInput: InvoicePdfInput
} | null> {
  const db = getDb()
  const [[storeRow], [orderRow], itemRows, [runRow]] = await Promise.all([
    db.select().from(stores).where(eq(stores.id, storeId)).limit(1),
    db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.storeId, storeId)))
      .limit(1),
    db.select().from(orderItems).where(eq(orderItems.orderId, orderId)),
    db
      .select({ proposedCompositionJson: agentRuns.proposedCompositionJson })
      .from(agentRuns)
      .where(and(eq(agentRuns.orderId, orderId), eq(agentRuns.storeId, storeId)))
      .orderBy(desc(agentRuns.createdAt))
      .limit(1),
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

  const proposed = runRow?.proposedCompositionJson
  const size = inferBouquetSize(proposed)
  const wrappingSheets =
    readOptionalNumber(proposed, "wrappingSheetsNeeded") ??
    calculateWrappingSheets(size)
  const ribbonMeters =
    readOptionalNumber(proposed, "ribbonMetersNeeded") ??
    calculateRibbonMeters(size)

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
      wrappingSheets,
      ribbonMeters,
      cardText: orderRow.cardText,
      items: itemRows.map((i) => ({
        name:
          (i.catalogItemId ? catNameMap.get(i.catalogItemId) : undefined) ??
          i.customItemName ??
          "Item Custom",
        detail: formatItemDetail(i),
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
