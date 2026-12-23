import type { RestockDraftDTO } from "../types"

const nowIso = "2026-12-23T09:00:00.000Z"

/**
 * Synthetic proactive AI restock draft fixture representing the second HITL gate
 * (triggered after an approval leaves wrapping paper below min_stock).
 */
export const MOCK_RESTOCK_FIXTURES: RestockDraftDTO[] = [
  {
    id: "rst_pending_01",
    storeId: "store_demo_01",
    sourceOrderId: "ord_pending_01",
    status: "PENDING_APPROVAL",
    items: [
      {
        materialId: "mat_wrap_blue",
        name: "Kertas Wrapping Cellophane Biru",
        unit: "lembar",
        qtyToBuy: 10,
        unitCost: 3000,
        subtotal: 30000,
      },
      {
        materialId: "mat_ribbon_cream",
        name: "Pita Satin Krem",
        unit: "meter",
        qtyToBuy: 5,
        unitCost: 2000,
        subtotal: 10000,
      },
    ],
    estimatedTotalCost: 40000,
    aiSummary:
      "Stok Kertas Wrapping Cellophane Biru tersisa 1,0 lembar setelah proyeksi pesanan ARP-20261221-01 (di bawah batas minimum 3 lembar). Disarankan restock 10 lembar + 5 meter pita satin untuk menjaga slot besok.",
    reviewedAt: null,
    createdAt: nowIso,
  },
]
