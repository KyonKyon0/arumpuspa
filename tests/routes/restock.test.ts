import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  createRestockRouter,
  type RestockDraftRecord,
  type RestockStorePort,
} from "../../server/routes/restock"

function createInMemoryRestockStore() {
  const drafts = new Map<string, RestockDraftRecord>([
    [
      "rst_01",
      {
        id: "rst_01",
        storeId: "store_a",
        status: "PENDING_APPROVAL",
        items: [
          {
            materialId: "mat_wrap_blue",
            name: "Kertas Wrapping Biru",
            unit: "lembar",
            qtyToBuy: 10,
            unitCost: 3000,
            subtotal: 30000,
          },
        ],
        estimatedTotalCost: 30000,
        aiSummary: "Stok biru menipis.",
        reviewedAt: null,
        createdAt: "2026-12-23T10:00:00.000Z",
      },
    ],
    [
      "rst_02",
      {
        id: "rst_02",
        storeId: "store_a",
        status: "PENDING_APPROVAL",
        items: [
          {
            materialId: "mat_ribbon_cream",
            name: "Pita Satin Krem",
            unit: "meter",
            qtyToBuy: 5,
            unitCost: 2000,
            subtotal: 10000,
          },
        ],
        estimatedTotalCost: 10000,
        aiSummary: "Stok pita menipis.",
        reviewedAt: null,
        createdAt: "2026-12-23T10:00:00.000Z",
      },
    ],
    [
      "rst_store_b",
      {
        id: "rst_store_b",
        storeId: "store_b",
        status: "PENDING_APPROVAL",
        items: [],
        estimatedTotalCost: 0,
        aiSummary: null,
        reviewedAt: null,
        createdAt: "2026-12-23T10:00:00.000Z",
      },
    ],
  ])

  let ledgerCount = 0

  const store: RestockStorePort = {
    async listDrafts(storeId, status) {
      return [...drafts.values()]
        .filter((d) => d.storeId === storeId)
        .filter((d) => !status || d.status === status)
        .map((d) => ({ ...d }))
    },
    async getDraft(storeId, draftId) {
      const found = drafts.get(draftId)
      if (!found || found.storeId !== storeId) return null
      return { ...found }
    },
    async approveDraft(storeId, draftId, adjustments) {
      const found = drafts.get(draftId)
      if (!found || found.storeId !== storeId) return null
      if (adjustments && adjustments.length > 0) {
        const total = adjustments.reduce(
          (sum, row) => sum + Math.round(row.qtyToBuy * (row.unitCost ?? 3000)),
          0
        )
        found.estimatedTotalCost = total
      }
      found.status = "APPROVED"
      found.reviewedAt = new Date().toISOString()
      ledgerCount += 1
      return {
        draft: { ...found },
        ledgerEntry: {
          id: `led_rst_${ledgerCount}`,
          entryType: "RESTOCK_EXPENSE",
          amount: found.estimatedTotalCost,
        },
      }
    },
    async rejectDraft(storeId, draftId) {
      const found = drafts.get(draftId)
      if (!found || found.storeId !== storeId) return null
      found.status = "REJECTED"
      found.reviewedAt = new Date().toISOString()
      return { ...found }
    },
  }

  return { store, getLedgerCount: () => ledgerCount }
}

function makeApp(store: RestockStorePort) {
  return createRestockRouter({
    store,
    verifySellerJwt: async (c) => {
      const auth = c.req.header("authorization")
      if (auth === "Bearer store_a") return { storeId: "store_a" }
      if (auth === "Bearer store_b") return { storeId: "store_b" }
      return null
    },
  })
}

describe("restock-drafts routes (TS-11)", () => {
  it("requires seller auth (401) and isolates drafts per store (404 cross-tenant)", async () => {
    const mem = createInMemoryRestockStore()
    const app = makeApp(mem.store)

    const unauth = await app.request("/")
    assert.equal(unauth.status, 401)

    const listA = await app.request("/", { headers: { authorization: "Bearer store_a" } })
    assert.equal(listA.status, 200)
    const body = (await listA.json()) as { drafts: RestockDraftRecord[] }
    assert.equal(body.drafts.length, 2)

    const crossApprove = await app.request("/rst_01/approve", {
      method: "POST",
      headers: { authorization: "Bearer store_b" },
    })
    assert.equal(crossApprove.status, 404)
  })

  it("accepts both { items } (Hana hook) and { adjustedItems } (shared schema), and prevents double-approve", async () => {
    const mem = createInMemoryRestockStore()
    const app = makeApp(mem.store)

    const viaItems = await app.request("/rst_01/approve", {
      method: "POST",
      headers: {
        authorization: "Bearer store_a",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        items: [{ materialId: "mat_wrap_blue", qtyToBuy: 12, unitCost: 3000 }],
      }),
    })
    assert.equal(viaItems.status, 200)
    const body1 = (await viaItems.json()) as {
      draft: RestockDraftRecord
      ledgerEntry: { entryType: string; amount: number }
    }
    assert.equal(body1.draft.status, "APPROVED")
    assert.equal(body1.ledgerEntry.entryType, "RESTOCK_EXPENSE")
    assert.equal(body1.ledgerEntry.amount, 36000)

    const doubleApprove = await app.request("/rst_01/approve", {
      method: "POST",
      headers: { authorization: "Bearer store_a" },
    })
    assert.equal(doubleApprove.status, 409)

    const viaAdjusted = await app.request("/rst_02/approve", {
      method: "POST",
      headers: {
        authorization: "Bearer store_a",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        adjustedItems: [{ materialId: "mat_ribbon_cream", qtyToBuy: 8, unitCost: 2000 }],
      }),
    })
    assert.equal(viaAdjusted.status, 200)
    assert.equal(mem.getLedgerCount(), 2)
  })

  it("tolerates empty body on reject without creating any ledger entry", async () => {
    const mem = createInMemoryRestockStore()
    const app = makeApp(mem.store)

    const res = await app.request("/rst_01/reject", {
      method: "POST",
      headers: { authorization: "Bearer store_a" },
    })
    assert.equal(res.status, 200)
    const body = (await res.json()) as { draft: RestockDraftRecord }
    assert.equal(body.draft.status, "REJECTED")
    assert.equal(mem.getLedgerCount(), 0)
  })
})
