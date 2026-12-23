import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  createOrdersRouter,
  type OrderDetailRecord,
  type OrderRecord,
  type OrdersStorePort,
} from "../../server/routes/orders"

function createInMemoryOrdersStore() {
  const details = new Map<string, OrderDetailRecord>([
    [
      "ord_noncat_01",
      {
        order: {
          id: "ord_noncat_01",
          storeId: "store_a",
          orderCode: "ARP-20261224-01",
          status: "PENDING_APPROVAL",
          emailStatus: "PENDING",
          rejectionReason: null,
        },
        items: [
          {
            id: "oi_noncat_1",
            qtyPacks: 1,
            unitPrice: 0,
            unitCostOverride: null,
            craftMinutesOverride: null,
            isNonCatalog: true,
          },
          {
            id: "oi_cat_2",
            qtyPacks: 1,
            unitPrice: 9000,
            unitCostOverride: null,
            craftMinutesOverride: null,
            isNonCatalog: false,
          },
        ],
        agentRun: { id: "run_1" },
        slotStatus: { bookedBouquets: 1, maxBouquets: 5 },
        baseMaterialCost: 4000,
        bouquetSize: "MEDIUM",
      },
    ],
    [
      "ord_confirmed_01",
      {
        order: {
          id: "ord_confirmed_01",
          storeId: "store_a",
          orderCode: "ARP-20261224-02",
          status: "CONFIRMED",
          emailStatus: "SENT",
          rejectionReason: null,
        },
        items: [
          {
            id: "oi_cat_3",
            qtyPacks: 2,
            unitPrice: 15000,
            unitCostOverride: null,
            craftMinutesOverride: null,
            isNonCatalog: false,
          },
        ],
        agentRun: null,
        slotStatus: null,
        baseMaterialCost: 10000,
        bouquetSize: "MINI",
      },
    ],
    [
      "ord_store_b",
      {
        order: {
          id: "ord_store_b",
          storeId: "store_b",
          orderCode: "ARP-20261224-99",
          status: "PENDING_APPROVAL",
          emailStatus: "PENDING",
          rejectionReason: null,
        },
        items: [],
        agentRun: null,
        slotStatus: null,
        baseMaterialCost: 0,
        bouquetSize: "MINI",
      },
    ],
  ])

  const committedCalls: Array<{
    orderId: string
    unlockedItemIds: string[]
    totalPrice: number
    estimatedHpp: number
  }> = []
  let stockOrLedgerTouched = false

  const store: OrdersStorePort = {
    async listOrders(storeId, options) {
      return [...details.values()]
        .filter((d) => d.order.storeId === storeId)
        .filter((d) => !options?.status || d.order.status === options.status)
        .slice(0, options?.limit ?? 100)
        .map((d) => ({ ...d.order }))
    },
    async getOrderDetail(storeId, orderId) {
      const found = details.get(orderId)
      if (!found || found.order.storeId !== storeId) return null
      return {
        ...found,
        order: { ...found.order },
        items: found.items.map((i) => ({ ...i })),
      }
    },
    async rejectOrder(storeId, orderId, input): Promise<OrderRecord | null> {
      const found = details.get(orderId)
      if (!found || found.order.storeId !== storeId) return null
      found.order.status = "REJECTED"
      found.order.rejectionReason = input.reason
      return { ...found.order }
    },
    async commitApprovedOrder(input) {
      committedCalls.push({
        orderId: input.orderId,
        unlockedItemIds: input.unlockedItemIds,
        totalPrice: input.recalculated.totalPrice,
        estimatedHpp: input.recalculated.estimatedHpp,
      })
      const found = details.get(input.orderId)!
      found.order.status = "CONFIRMED"
      stockOrLedgerTouched = true
      return {
        ok: true,
        order: { ...found.order },
        invoicePdfUrl: "https://ik.imagekit.io/demo/nota.pdf",
        emailStatus: "SENT",
      }
    },
  }

  return {
    store,
    committedCalls,
    wasStockOrLedgerTouched: () => stockOrLedgerTouched,
  }
}

function makeApp(store: OrdersStorePort) {
  return createOrdersRouter({
    store,
    verifySellerJwt: async (c) => {
      const token = c.req.header("authorization")
      if (token === "Bearer store_a") return { storeId: "store_a" }
      if (token === "Bearer store_b") return { storeId: "store_b" }
      return null
    },
  })
}

const VALID_APPROVE_BODY = {
  decision: "APPROVED",
  finalServiceFee: 25000,
  finalTotalPrice: 59000,
  finalReply: "Halo Kak, pesanan sudah kami konfirmasi ya!",
  paymentStatus: "UNPAID",
}

describe("orders routes — multi-tenant isolation, Non-Catalog Lock & reject (TS-01, TS-08)", () => {
  it("returns 401 when seller session token is missing", async () => {
    const { store } = createInMemoryOrdersStore()
    const app = makeApp(store)
    const res = await app.request("/")
    assert.equal(res.status, 401)
  })

  it("scopes list and detail queries strictly to authenticated storeId (404 cross-tenant)", async () => {
    const { store } = createInMemoryOrdersStore()
    const app = makeApp(store)

    const listRes = await app.request("/?status=PENDING_APPROVAL", {
      headers: { authorization: "Bearer store_a" },
    })
    assert.equal(listRes.status, 200)
    const listBody = (await listRes.json()) as { orders: OrderRecord[] }
    assert.equal(listBody.orders.length, 1)
    assert.equal(listBody.orders[0]?.id, "ord_noncat_01")

    const crossRes = await app.request("/ord_noncat_01", {
      headers: { authorization: "Bearer store_b" },
    })
    assert.equal(crossRes.status, 404)
  })

  it("TS-08: blocks unpriced non-catalog approve with 409 NON_CATALOG_LOCKED", async () => {
    const mem = createInMemoryOrdersStore()
    const app = makeApp(mem.store)

    const lockedRes = await app.request("/ord_noncat_01/approve", {
      method: "POST",
      headers: {
        authorization: "Bearer store_a",
        "content-type": "application/json",
      },
      body: JSON.stringify(VALID_APPROVE_BODY),
    })

    assert.equal(lockedRes.status, 409)
    const body = (await lockedRes.json()) as { ok: boolean; error: { code: string } }
    assert.equal(body.ok, false)
    assert.equal(body.error.code, "NON_CATALOG_LOCKED")
    assert.equal(mem.committedCalls.length, 0)
    assert.equal(mem.wasStockOrLedgerTouched(), false)
  })

  it("TS-08: unlocks and recalculates deterministically when nonCatalogPricing is provided", async () => {
    const mem = createInMemoryOrdersStore()
    const app = makeApp(mem.store)

    const res = await app.request("/ord_noncat_01/approve", {
      method: "POST",
      headers: {
        authorization: "Bearer store_a",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        ...VALID_APPROVE_BODY,
        decision: "EDITED_APPROVED",
        nonCatalogPricing: [
          {
            orderItemId: "oi_noncat_1",
            unitPrice: 25000,
            unitCostOverride: 10000,
            craftMinutesOverride: 30,
          },
        ],
      }),
    })

    assert.equal(res.status, 200)
    assert.equal(mem.committedCalls.length, 1)
    // selling = 25k + 9k + 25k fee = 59k; HPP = 4k base + 10k noncat + 7.5k (30% fee) + 2.5k overhead = 24k
    assert.equal(mem.committedCalls[0]?.totalPrice, 59_000)
    assert.equal(mem.committedCalls[0]?.estimatedHpp, 24_000)
    assert.deepEqual(mem.committedCalls[0]?.unlockedItemIds, ["oi_noncat_1"])
  })

  it("returns 409 INVALID_STATUS when approving or rejecting non-PENDING orders", async () => {
    const mem = createInMemoryOrdersStore()
    const app = makeApp(mem.store)

    const approveConfirmed = await app.request("/ord_confirmed_01/approve", {
      method: "POST",
      headers: {
        authorization: "Bearer store_a",
        "content-type": "application/json",
      },
      body: JSON.stringify(VALID_APPROVE_BODY),
    })
    assert.equal(approveConfirmed.status, 409)

    const rejectConfirmed = await app.request("/ord_confirmed_01/reject", {
      method: "POST",
      headers: {
        authorization: "Bearer store_a",
        "content-type": "application/json",
      },
      body: JSON.stringify({ reason: "Sudah dikonfirmasi" }),
    })
    assert.equal(rejectConfirmed.status, 409)
    assert.equal(mem.wasStockOrLedgerTouched(), false)
  })

  it("rejects PENDING_APPROVAL orders with zero stock/ledger side effects", async () => {
    const mem = createInMemoryOrdersStore()
    const app = makeApp(mem.store)

    const crossReject = await app.request("/ord_noncat_01/reject", {
      method: "POST",
      headers: {
        authorization: "Bearer store_b",
        "content-type": "application/json",
      },
      body: JSON.stringify({ reason: "Akses lintas toko" }),
    })
    assert.equal(crossReject.status, 404)

    const okReject = await app.request("/ord_noncat_01/reject", {
      method: "POST",
      headers: {
        authorization: "Bearer store_a",
        "content-type": "application/json",
      },
      body: JSON.stringify({ reason: "Stok anggrek kosong minggu ini" }),
    })
    assert.equal(okReject.status, 200)
    const body = (await okReject.json()) as { order: OrderRecord }
    assert.equal(body.order.status, "REJECTED")
    assert.equal(body.order.rejectionReason, "Stok anggrek kosong minggu ini")
    assert.equal(mem.wasStockOrLedgerTouched(), false)
  })
})
