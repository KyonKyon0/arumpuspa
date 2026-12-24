import crypto from "node:crypto"
import type { Client } from "@libsql/client"
import { getLibsqlClient } from "../db/client"
import { validateApprovalGate } from "../domain/approvalGuard"
import { round2 } from "../domain/inventoryWaste"
import type {
  ApproveOrderInput,
  OrderStatus,
} from "../../shared/schemas"
import type { BouquetSize } from "../../shared/constants"

export class CommitConflictError extends Error {
  readonly code: string
  readonly status = 409

  constructor(code: string, message: string) {
    super(message)
    this.name = "CommitConflictError"
    this.code = code
  }
}

export class CommitNotFoundError extends Error {
  readonly code = "ORDER_NOT_FOUND"
  readonly status = 404

  constructor(message = "Pesanan tidak ditemukan.") {
    super(message)
    this.name = "CommitNotFoundError"
  }
}

export interface LowStockAlert {
  materialId: string
  name: string
  unit: string
  remainingQty: number
  minStock: number
  unitCost: number
}

export interface OrderCommitResult {
  orderId: string
  orderCode: string
  status: "CONFIRMED"
  totalPrice: number
  estimatedHpp: number
  estimatedProfit: number
  bookedMinutes: number
  lowStockItems: LowStockAlert[]
}

/**
 * Atomic post-approval DB commit using libSQL `transaction("write")` (`BEGIN IMMEDIATE`).
 * Enforces:
 * - Zero N+1 BOM aggregation via `Map<materialId, totalNeededQty>` + single `IN (...)` batch query.
 * - Guarded atomic updates (`WHERE status = 'PENDING_APPROVAL'` and stock/slot availability checks).
 * - Zero external I/O (PDF, ImageKit, Resend, LLM) inside the transaction.
 */
export async function commitOrderApproval(
  params: {
    storeId: string
    orderId: string
    input: ApproveOrderInput
    bouquetSize?: BouquetSize
  },
  clientOverride?: Client
): Promise<OrderCommitResult> {
  const client = clientOverride ?? getLibsqlClient()
  const tx = await client.transaction("write")

  try {
    const orderRes = await tx.execute({
      sql: `SELECT id, order_code, status, pickup_datetime, overhead_fee
            FROM orders WHERE id = ? AND store_id = ? LIMIT 1`,
      args: [params.orderId, params.storeId],
    })
    const orderRow = orderRes.rows[0]
    if (!orderRow) {
      throw new CommitNotFoundError()
    }

    const itemsRes = await tx.execute({
      sql: `SELECT id, catalog_item_id, qty_packs, unit_price, unit_cost_override,
                   craft_minutes_override, is_non_catalog
            FROM order_items WHERE order_id = ?`,
      args: [params.orderId],
    })

    const itemSnapshots = itemsRes.rows.map((r) => ({
      id: String(r.id),
      catalogItemId: r.catalog_item_id ? String(r.catalog_item_id) : null,
      qtyPacks: Number(r.qty_packs),
      unitPrice: Number(r.unit_price),
      unitCostOverride: r.unit_cost_override !== null ? Number(r.unit_cost_override) : null,
      craftMinutesOverride:
        r.craft_minutes_override !== null ? Number(r.craft_minutes_override) : null,
      isNonCatalog: Number(r.is_non_catalog) === 1,
    }))

    // Batch fetch catalog BOMs (Zero N+1).
    const catalogIds = Array.from(
      new Set(itemSnapshots.map((i) => i.catalogItemId).filter((id): id is string => Boolean(id)))
    )
    const catalogMap = new Map<
      string,
      { craftMinutes: number; bom: Array<{ material_id: string; qty_needed: number }> }
    >()

    if (catalogIds.length > 0) {
      const placeholders = catalogIds.map(() => "?").join(", ")
      const catRes = await tx.execute({
        sql: `SELECT id, craft_minutes, bom_recipe_json
              FROM catalog_items WHERE store_id = ? AND id IN (${placeholders})`,
        args: [params.storeId, ...catalogIds],
      })
      for (const row of catRes.rows) {
        let bom: Array<{ material_id: string; qty_needed: number }> = []
        try {
          const parsed = JSON.parse(String(row.bom_recipe_json ?? "[]"))
          if (Array.isArray(parsed)) bom = parsed
        } catch {
          bom = []
        }
        catalogMap.set(String(row.id), {
          craftMinutes: Number(row.craft_minutes),
          bom,
        })
      }
    }

    // Aggregate BOM needs into Map<materialId, totalNeededQty> (O(n * b)).
    const pricingMap = new Map(
      (params.input.nonCatalogPricing ?? []).map((p) => [p.orderItemId, p])
    )
    const bomNeeds = new Map<string, number>()
    let bookedMinutes = 0

    for (const item of itemSnapshots) {
      if (item.catalogItemId) {
        const cat = catalogMap.get(item.catalogItemId)
        if (cat) {
          bookedMinutes += cat.craftMinutes * item.qtyPacks
          for (const bomEntry of cat.bom) {
            const prev = bomNeeds.get(bomEntry.material_id) ?? 0
            bomNeeds.set(
              bomEntry.material_id,
              round2(prev + bomEntry.qty_needed * item.qtyPacks)
            )
          }
        }
      } else {
        const override = pricingMap.get(item.id)
        const mins = override?.craftMinutesOverride ?? item.craftMinutesOverride ?? 0
        bookedMinutes += mins * item.qtyPacks
      }
    }

    // Single batch query for all referenced materials (Zero N+1).
    const materialIds = Array.from(bomNeeds.keys())
    const materialMap = new Map<
      string,
      { id: string; name: string; unit: string; stockQty: number; minStock: number; unitCost: number }
    >()
    let baseMaterialCost = 0

    if (materialIds.length > 0) {
      const placeholders = materialIds.map(() => "?").join(", ")
      const matRes = await tx.execute({
        sql: `SELECT id, name, unit, stock_qty, min_stock, unit_cost
              FROM materials WHERE store_id = ? AND id IN (${placeholders})`,
        args: [params.storeId, ...materialIds],
      })
      for (const row of matRes.rows) {
        const id = String(row.id)
        const unitCost = Number(row.unit_cost)
        materialMap.set(id, {
          id,
          name: String(row.name),
          unit: String(row.unit),
          stockQty: Number(row.stock_qty),
          minStock: Number(row.min_stock),
          unitCost,
        })
        const needed = bomNeeds.get(id) ?? 0
        baseMaterialCost += Math.round(needed * unitCost)
      }
    }

    const guard = validateApprovalGate({
      orderStatus: String(orderRow.status) as OrderStatus,
      items: itemSnapshots,
      nonCatalogPricing: params.input.nonCatalogPricing,
      bouquetSize: params.bouquetSize,
      baseMaterialCost,
      finalServiceFee: params.input.finalServiceFee,
      overheadFee: Number(orderRow.overhead_fee),
    })

    if (!guard.ok || !guard.recalculated) {
      throw new CommitConflictError(
        guard.code ?? "APPROVAL_BLOCKED",
        guard.message ?? "Pesanan tidak dapat disetujui."
      )
    }

    // Guarded atomic order transition prevents double-approve race conditions.
    const now = new Date().toISOString()
    const updateOrder = await tx.execute({
      sql: `UPDATE orders
            SET status = 'CONFIRMED',
                service_fee = ?,
                total_price = ?,
                estimated_hpp = ?,
                estimated_profit = ?,
                payment_status = ?,
                customer_email = COALESCE(?, customer_email),
                updated_at = ?
            WHERE id = ? AND store_id = ? AND status = 'PENDING_APPROVAL'`,
      args: [
        guard.recalculated.serviceFee,
        guard.recalculated.totalPrice,
        guard.recalculated.estimatedHpp,
        guard.recalculated.estimatedProfit,
        params.input.paymentStatus,
        params.input.customerEmail?.trim() || null,
        now,
        params.orderId,
        params.storeId,
      ],
    })
    if (updateOrder.rowsAffected !== 1) {
      throw new CommitConflictError(
        "INVALID_STATUS",
        "Pesanan sudah diproses oleh permintaan lain."
      )
    }

    // Persist unlocked non-catalog pricing overrides in a single batch UPDATE (1 RTT).
    const overrides = params.input.nonCatalogPricing ?? []
    if (overrides.length > 0) {
      const priceCase = overrides.map(() => "WHEN ? THEN ?").join(" ")
      const costCase = overrides.map(() => "WHEN ? THEN ?").join(" ")
      const minCase = overrides.map(() => "WHEN ? THEN ?").join(" ")
      const idPlaceholders = overrides.map(() => "?").join(", ")
      await tx.execute({
        sql: `UPDATE order_items
              SET unit_price = CASE id ${priceCase} ELSE unit_price END,
                  unit_cost_override = CASE id ${costCase} ELSE unit_cost_override END,
                  craft_minutes_override = CASE id ${minCase} ELSE craft_minutes_override END
              WHERE order_id = ? AND id IN (${idPlaceholders})`,
        args: [
          ...overrides.flatMap((o) => [o.orderItemId, o.unitPrice]),
          ...overrides.flatMap((o) => [o.orderItemId, o.unitCostOverride]),
          ...overrides.flatMap((o) => [o.orderItemId, o.craftMinutesOverride]),
          params.orderId,
          ...overrides.map((o) => o.orderItemId),
        ],
      })
    }

    // Validate all stock changes first, then execute one atomic CASE batch UPDATE (1 RTT).
    const lowStockItems: LowStockAlert[] = []
    const stockUpdates: Array<{ id: string; nextQty: number }> = []
    for (const [materialId, neededQty] of bomNeeds.entries()) {
      const mat = materialMap.get(materialId)
      if (!mat) {
        throw new CommitConflictError(
          "MATERIAL_NOT_FOUND",
          `Bahan baku ${materialId} tidak ditemukan.`
        )
      }
      const nextQty = round2(mat.stockQty - neededQty)
      if (nextQty < 0) {
        throw new CommitConflictError(
          "INSUFFICIENT_STOCK",
          `Stok ${mat.name} tidak mencukupi (tersedia ${mat.stockQty} ${mat.unit}, butuh ${neededQty} ${mat.unit}).`
        )
      }
      stockUpdates.push({ id: materialId, nextQty })
      if (nextQty <= mat.minStock) {
        lowStockItems.push({
          materialId: mat.id,
          name: mat.name,
          unit: mat.unit,
          remainingQty: nextQty,
          minStock: mat.minStock,
          unitCost: mat.unitCost,
        })
      }
    }

    if (stockUpdates.length > 0) {
      const qtyCase = stockUpdates.map(() => "WHEN ? THEN ?").join(" ")
      const idPlaceholders = stockUpdates.map(() => "?").join(", ")
      const stockUpdate = await tx.execute({
        sql: `UPDATE materials
              SET stock_qty = CASE id ${qtyCase} ELSE stock_qty END,
                  updated_at = ?
              WHERE store_id = ? AND id IN (${idPlaceholders})`,
        args: [
          ...stockUpdates.flatMap((u) => [u.id, u.nextQty]),
          now,
          params.storeId,
          ...stockUpdates.map((u) => u.id),
        ],
      })
      if (stockUpdate.rowsAffected !== stockUpdates.length) {
        throw new CommitConflictError(
          "INSUFFICIENT_STOCK",
          "Stok bahan baku berubah atau tidak mencukupi."
        )
      }
    }

    // Guarded production slot booking when a slot row exists for pickup date.
    const slotDate = String(orderRow.pickup_datetime).slice(0, 10)
    const slotCheck = await tx.execute({
      sql: `SELECT id FROM production_slots WHERE store_id = ? AND slot_date = ? LIMIT 1`,
      args: [params.storeId, slotDate],
    })
    if (slotCheck.rows[0]) {
      const slotId = String(slotCheck.rows[0].id)
      const slotUpdate = await tx.execute({
        sql: `UPDATE production_slots
              SET booked_bouquets = booked_bouquets + 1,
                  booked_minutes = booked_minutes + ?
              WHERE id = ? AND store_id = ?
                AND (max_bouquets - booked_bouquets) >= 1
                AND (max_craft_minutes - booked_minutes) >= ?`,
        args: [bookedMinutes, slotId, params.storeId, bookedMinutes],
      })
      if (slotUpdate.rowsAffected !== 1) {
        throw new CommitConflictError(
          "SLOT_CAPACITY_FULL",
          `Slot produksi tanggal ${slotDate} tidak mencukupi.`
        )
      }
    }

    // Batch insert REVENUE and COGS_HPP ledger entries.
    const orderCode = String(orderRow.order_code)
    await tx.execute({
      sql: `INSERT INTO ledger_entries (id, store_id, order_id, entry_type, amount, description, created_at)
            VALUES (?, ?, ?, 'REVENUE', ?, ?, ?), (?, ?, ?, 'COGS_HPP', ?, ?, ?)`,
      args: [
        `led_${crypto.randomBytes(6).toString("hex")}`,
        params.storeId,
        params.orderId,
        guard.recalculated.totalPrice,
        `Pendapatan pesanan ${orderCode}`,
        now,
        `led_${crypto.randomBytes(6).toString("hex")}`,
        params.storeId,
        params.orderId,
        guard.recalculated.estimatedHpp,
        `HPP pesanan ${orderCode}`,
        now,
      ],
    })

    await tx.commit()

    return {
      orderId: params.orderId,
      orderCode,
      status: "CONFIRMED",
      totalPrice: guard.recalculated.totalPrice,
      estimatedHpp: guard.recalculated.estimatedHpp,
      estimatedProfit: guard.recalculated.estimatedProfit,
      bookedMinutes,
      lowStockItems,
    }
  } catch (err) {
    await tx.rollback()
    throw err
  }
}
