import crypto from "node:crypto"
import type { Client } from "@libsql/client"
import { getLibsqlClient } from "../db/client"
import { round2 } from "../domain/inventoryWaste"
import { CommitConflictError, CommitNotFoundError } from "./orderCommit"

export interface RestockCommitItem {
  materialId: string
  qtyToBuy: number
  unitCost?: number
}

export interface RestockCommitResult {
  draftId: string
  status: "APPROVED"
  estimatedTotalCost: number
  ledgerEntryId: string
}

/**
 * Atomic restock approval commit using libSQL `transaction("write")` (`BEGIN IMMEDIATE`).
 * Uses a single batch `IN (...)` query + `Map` lookup (zero N+1) and guarded status
 * transition to prevent double-approval.
 */
export async function commitRestockApproval(
  params: {
    storeId: string
    draftId: string
    adjustedItems?: RestockCommitItem[]
  },
  clientOverride?: Client
): Promise<RestockCommitResult> {
  const client = clientOverride ?? getLibsqlClient()
  const tx = await client.transaction("write")

  try {
    const draftRes = await tx.execute({
      sql: `SELECT id, status, items_json
            FROM restock_drafts WHERE id = ? AND store_id = ? LIMIT 1`,
      args: [params.draftId, params.storeId],
    })
    const draftRow = draftRes.rows[0]
    if (!draftRow) {
      throw new CommitNotFoundError("Draf restock tidak ditemukan.")
    }

    let draftItems: Array<{
      material_id: string
      name: string
      unit: string
      qty_to_buy: number
      unit_cost: number
      subtotal: number
    }> = []
    try {
      const parsed = JSON.parse(String(draftRow.items_json ?? "[]"))
      if (Array.isArray(parsed)) draftItems = parsed
    } catch {
      draftItems = []
    }

    const overrideMap = new Map(
      (params.adjustedItems ?? []).map((item) => [item.materialId, item])
    )
    const finalItems = draftItems.map((item) => {
      const adj = overrideMap.get(item.material_id)
      const qtyToBuy = round2(adj?.qtyToBuy ?? item.qty_to_buy)
      const unitCost = Math.max(0, Math.round(adj?.unitCost ?? item.unit_cost))
      return {
        material_id: item.material_id,
        name: item.name,
        unit: item.unit,
        qty_to_buy: qtyToBuy,
        unit_cost: unitCost,
        subtotal: Math.round(qtyToBuy * unitCost),
      }
    })

    const estimatedTotalCost = finalItems.reduce((sum, i) => sum + i.subtotal, 0)
    const now = new Date().toISOString()

    // Guarded status update prevents double-approval.
    const draftUpdate = await tx.execute({
      sql: `UPDATE restock_drafts
            SET status = 'APPROVED',
                items_json = ?,
                estimated_total_cost = ?,
                reviewed_at = ?
            WHERE id = ? AND store_id = ? AND status = 'PENDING_APPROVAL'`,
      args: [
        JSON.stringify(finalItems),
        estimatedTotalCost,
        now,
        params.draftId,
        params.storeId,
      ],
    })
    if (draftUpdate.rowsAffected !== 1) {
      throw new CommitConflictError(
        "INVALID_STATUS",
        "Draf restock sudah diproses sebelumnya."
      )
    }

    // Batch fetch current stock once (Zero N+1).
    const materialIds = finalItems.map((i) => i.material_id)
    if (materialIds.length > 0) {
      const placeholders = materialIds.map(() => "?").join(", ")
      const matRes = await tx.execute({
        sql: `SELECT id, stock_qty FROM materials WHERE store_id = ? AND id IN (${placeholders})`,
        args: [params.storeId, ...materialIds],
      })
      const stockMap = new Map<string, number>()
      for (const row of matRes.rows) {
        stockMap.set(String(row.id), Number(row.stock_qty))
      }

      const stockUpdates: Array<{ id: string; nextQty: number }> = []
      for (const item of finalItems) {
        const current = stockMap.get(item.material_id)
        if (current === undefined) continue
        stockUpdates.push({
          id: item.material_id,
          nextQty: round2(current + item.qty_to_buy),
        })
      }

      if (stockUpdates.length > 0) {
        const qtyCase = stockUpdates.map(() => "WHEN ? THEN ?").join(" ")
        const idPlaceholders = stockUpdates.map(() => "?").join(", ")
        await tx.execute({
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
      }
    }

    const ledgerEntryId = `led_${crypto.randomBytes(6).toString("hex")}`
    await tx.execute({
      sql: `INSERT INTO ledger_entries (id, store_id, restock_draft_id, entry_type, amount, description, created_at)
            VALUES (?, ?, ?, 'RESTOCK_EXPENSE', ?, ?, ?)`,
      args: [
        ledgerEntryId,
        params.storeId,
        params.draftId,
        estimatedTotalCost,
        `Belanja restock ${params.draftId}`,
        now,
      ],
    })

    await tx.commit()

    return {
      draftId: params.draftId,
      status: "APPROVED",
      estimatedTotalCost,
      ledgerEntryId,
    }
  } catch (err) {
    await tx.rollback()
    throw err
  }
}
