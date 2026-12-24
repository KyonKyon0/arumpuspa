import { and, desc, eq } from "drizzle-orm"
import type { RestockStatus } from "../../shared/schemas"
import { getDb } from "../db/client"
import { ledgerEntries, restockDrafts } from "../db/schema"
import type {
  RestockDraftRecord,
  RestockStorePort,
} from "../routes/restock"
import { commitRestockApproval } from "./restockCommit"

function toDraftRecord(row: typeof restockDrafts.$inferSelect): RestockDraftRecord {
  return {
    id: row.id,
    storeId: row.storeId,
    sourceOrderId: row.sourceOrderId,
    status: row.status as RestockStatus,
    items: (row.itemsJson ?? []).map((item) => ({
      materialId: item.material_id,
      name: item.name,
      unit: item.unit,
      qtyToBuy: item.qty_to_buy,
      unitCost: item.unit_cost,
      subtotal: item.subtotal,
    })),
    estimatedTotalCost: row.estimatedTotalCost,
    aiSummary: row.aiSummary,
    reviewedAt: row.reviewedAt,
    createdAt: row.createdAt,
  }
}

/**
 * Turso/Drizzle implementation of `RestockStorePort` connecting Ridho's
 * `/api/restock-drafts/*` router to Oscar's atomic `commitRestockApproval`.
 */
export function createTursoRestockStore(): RestockStorePort {
  return {
    async listDrafts(storeId, status) {
      const db = getDb()
      const whereClause = status
        ? and(eq(restockDrafts.storeId, storeId), eq(restockDrafts.status, status))
        : eq(restockDrafts.storeId, storeId)

      const rows = await db
        .select()
        .from(restockDrafts)
        .where(whereClause)
        .orderBy(desc(restockDrafts.createdAt))

      return rows.map(toDraftRecord)
    },

    async getDraft(storeId, draftId) {
      const db = getDb()
      const [row] = await db
        .select()
        .from(restockDrafts)
        .where(
          and(eq(restockDrafts.id, draftId), eq(restockDrafts.storeId, storeId))
        )
        .limit(1)
      return row ? toDraftRecord(row) : null
    },

    async approveDraft(storeId, draftId, adjustments) {
      const committed = await commitRestockApproval({
        storeId,
        draftId,
        adjustedItems: adjustments,
      })

      const db = getDb()
      const [[draftRow], [ledgerRow]] = await Promise.all([
        db
          .select()
          .from(restockDrafts)
          .where(
            and(eq(restockDrafts.id, draftId), eq(restockDrafts.storeId, storeId))
          )
          .limit(1),
        db
          .select()
          .from(ledgerEntries)
          .where(
            and(
              eq(ledgerEntries.id, committed.ledgerEntryId),
              eq(ledgerEntries.storeId, storeId)
            )
          )
          .limit(1),
      ])

      if (!draftRow) return null
      return {
        draft: toDraftRecord(draftRow),
        ledgerEntry: ledgerRow
          ? {
              id: ledgerRow.id,
              storeId: ledgerRow.storeId,
              orderId: ledgerRow.orderId,
              restockDraftId: ledgerRow.restockDraftId,
              entryType: ledgerRow.entryType,
              amount: ledgerRow.amount,
              description: ledgerRow.description,
              createdAt: ledgerRow.createdAt,
            }
          : {
              id: committed.ledgerEntryId,
              entryType: "RESTOCK_EXPENSE",
              amount: committed.estimatedTotalCost,
            },
      }
    },

    async rejectDraft(storeId, draftId) {
      const db = getDb()
      const now = new Date().toISOString()
      const updated = await db
        .update(restockDrafts)
        .set({
          status: "REJECTED",
          reviewedAt: now,
        })
        .where(
          and(
            eq(restockDrafts.id, draftId),
            eq(restockDrafts.storeId, storeId),
            eq(restockDrafts.status, "PENDING_APPROVAL")
          )
        )
        .returning()

      return updated[0] ? toDraftRecord(updated[0]) : null
    },
  }
}
