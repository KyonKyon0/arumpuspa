import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  createPublicPaymentRouter,
  type PublicPaymentOrderRow,
  type PublicPaymentStorePort,
} from "../../server/routes/publicPayment"
import { signPaymentToken } from "../../server/services/paymentToken"

const TEST_SECRET = "test-secret-key-at-least-32-chars-long"
const TEST_BASE = "https://arumpuspa.example"

function makeFakeStore(initial: PublicPaymentOrderRow) {
  const row: PublicPaymentOrderRow = { ...initial }
  let paidWrites = 0
  const store: PublicPaymentStorePort = {
    async findByOrderCode(code) {
      return code === row.orderCode ? { ...row } : null
    },
    async markOrderPaid(orderId) {
      assert.equal(orderId, row.id)
      paidWrites += 1
      row.paymentStatus = "PAID"
    },
  }
  return { store, getPaidWrites: () => paidWrites, getRow: () => row }
}

describe("ADR-002 public simulated QR payment routes", () => {
  it("guards missing token (401), unknown order (404), and invalid HMAC (403)", async () => {
    const { store } = makeFakeStore({
      id: "ord_pay_1",
      storeId: "store_demo_01",
      storeName: "Arumpuspa Studio",
      storeSlug: "arumpuspa-demo",
      orderCode: "ARP-20261224-PAY1",
      customerName: "Rani",
      pickupDatetime: "2026-12-25T10:00:00.000Z",
      totalPrice: 75_000,
      status: "CONFIRMED",
      paymentStatus: "UNPAID",
    })
    const app = createPublicPaymentRouter({
      store,
      secretOverride: TEST_SECRET,
      baseUrlOverride: TEST_BASE,
    })

    const missing = await app.request("/orders/ARP-20261224-PAY1/payment")
    assert.equal(missing.status, 401)

    const notFound = await app.request(
      `/orders/ARP-NOPE/payment?token=${"a".repeat(64)}`
    )
    assert.equal(notFound.status, 404)

    const invalid = await app.request(
      `/orders/ARP-20261224-PAY1/payment?token=${"b".repeat(64)}`
    )
    assert.equal(invalid.status, 403)
  })

  it("blocks payment confirmation on unconfirmed orders (409)", async () => {
    const payload = {
      orderCode: "ARP-20261224-PEND",
      orderId: "ord_pay_2",
      storeId: "store_demo_01",
    }
    const token = signPaymentToken(payload, TEST_SECRET)
    const { store, getPaidWrites } = makeFakeStore({
      id: payload.orderId,
      storeId: payload.storeId,
      storeName: "Arumpuspa Studio",
      storeSlug: "arumpuspa-demo",
      orderCode: payload.orderCode,
      customerName: "Ucup",
      pickupDatetime: "2026-12-25T10:00:00.000Z",
      totalPrice: 200_000,
      status: "PENDING_APPROVAL",
      paymentStatus: "UNPAID",
    })
    const app = createPublicPaymentRouter({
      store,
      secretOverride: TEST_SECRET,
      baseUrlOverride: TEST_BASE,
    })

    const res = await app.request(`/orders/${payload.orderCode}/confirm-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
    assert.equal(res.status, 409)
    assert.equal(getPaidWrites(), 0)
  })

  it("returns payment detail and confirms idempotently with a single DB write", async () => {
    const payload = {
      orderCode: "ARP-20261224-CONF",
      orderId: "ord_pay_3",
      storeId: "store_demo_01",
    }
    const token = signPaymentToken(payload, TEST_SECRET)
    const { store, getPaidWrites } = makeFakeStore({
      id: payload.orderId,
      storeId: payload.storeId,
      storeName: "Arumpuspa Studio",
      storeSlug: "arumpuspa-demo",
      orderCode: payload.orderCode,
      customerName: "Rani",
      pickupDatetime: "2026-12-25T10:00:00.000Z",
      totalPrice: 75_000,
      status: "CONFIRMED",
      paymentStatus: "UNPAID",
    })
    const app = createPublicPaymentRouter({
      store,
      secretOverride: TEST_SECRET,
      baseUrlOverride: TEST_BASE,
    })

    const detail = await app.request(
      `/orders/${payload.orderCode}/payment?token=${encodeURIComponent(token)}`
    )
    assert.equal(detail.status, 200)
    const detailBody = (await detail.json()) as {
      isDemoSimulation: boolean
      paymentStatus: string
      paymentUrl: string
    }
    assert.equal(detailBody.isDemoSimulation, true)
    assert.equal(detailBody.paymentStatus, "UNPAID")
    assert.match(detailBody.paymentUrl, /^https:\/\/arumpuspa\.example\/bayar\/ARP-20261224-CONF\?token=/)

    const first = await app.request(`/orders/${payload.orderCode}/confirm-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
    assert.equal(first.status, 200)
    const firstBody = (await first.json()) as { alreadyPaid: boolean; paymentStatus: string }
    assert.equal(firstBody.paymentStatus, "PAID")
    assert.equal(firstBody.alreadyPaid, false)

    const second = await app.request(`/orders/${payload.orderCode}/confirm-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
    assert.equal(second.status, 200)
    const secondBody = (await second.json()) as { alreadyPaid: boolean; paymentStatus: string }
    assert.equal(secondBody.paymentStatus, "PAID")
    assert.equal(secondBody.alreadyPaid, true)
    assert.equal(getPaidWrites(), 1)
  })
})
