import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  createOrdersRouter,
  type OrderDetailRecord,
  type OrdersStorePort,
} from "../../server/routes/orders"
import type { ImageKitService } from "../../server/services/imagekit"
import type { InvoicePdfInput } from "../../server/services/pdfInvoice"
import { runPostApprovalFulfillment } from "../../server/services/postApproval"

const SAMPLE_INVOICE: InvoicePdfInput = {
  storeName: "Arumpuspa",
  storeSlug: "arumpuspa-demo",
  orderCode: "ARP-20261224-01",
  pickupDatetime: "2026-12-24T03:00:00.000Z",
  customerName: "Nadia (Sintetis)",
  customerEmail: "nadia.sintetis@example.com",
  items: [
    {
      name: "Lily Pipewire Biru",
      qty: 2,
      unitLabel: "tangkai",
      unitPrice: 18000,
      subtotal: 36000,
    },
  ],
  serviceFee: 25000,
  totalPrice: 61000,
  paymentStatus: "UNPAID",
}

describe("post-approval fulfillment & invoice/resend routes (TS-10, TS-11)", () => {
  it("isolates ImageKit failure, isolates Resend failure, and drafts low-stock summary", async () => {
    const failingImageKit: ImageKitService = {
      isConfigured: () => true,
      async uploadBuffer() {
        return {
          ok: false,
          status: "FAILED",
          errorCode: "IMAGEKIT_TIMEOUT",
          message: "Timeout",
        }
      },
      async uploadInvoicePdf() {
        return {
          ok: false,
          status: "FAILED",
          errorCode: "IMAGEKIT_TIMEOUT",
          message: "Timeout",
        }
      },
    }

    const res = await runPostApprovalFulfillment(
      {
        storeSlug: "arumpuspa-demo",
        orderCode: "ARP-20261224-01",
        invoice: SAMPLE_INVOICE,
        lowStockItems: [
          { name: "Kertas Wrapping Biru", remainingQty: 1, minStock: 3, unit: "lembar" },
        ],
      },
      {
        imageKit: failingImageKit,
        emailSender: async () => ({ status: "FAILED", error: "Domain belum terverifikasi" }),
      }
    )

    assert.equal(res.pdfBuffer.subarray(0, 5).toString("ascii"), "%PDF-")
    assert.equal(res.invoicePdfUrl, null)
    assert.equal(res.imageKitErrorCode, "IMAGEKIT_TIMEOUT")
    assert.equal(res.emailStatus, "FAILED")
    assert.match(res.restockSummary ?? "", /Kertas Wrapping Biru/)
  })

  it("streams local fallback PDF when CDN URL missing, redirects when present, and retries email", async () => {
    let emailStatus: "PENDING" | "SENT" | "FAILED" | "SKIPPED_NO_EMAIL" = "FAILED"
    const detail: OrderDetailRecord = {
      order: {
        id: "ord_1",
        storeId: "store_a",
        orderCode: "ARP-20261224-01",
        status: "CONFIRMED",
        emailStatus,
        invoicePdfUrl: null,
        rejectionReason: null,
      },
      items: [],
      agentRun: null,
      slotStatus: null,
      baseMaterialCost: 10000,
      bouquetSize: "MEDIUM",
    }

    const store: OrdersStorePort = {
      async listOrders() {
        return [{ ...detail.order }]
      },
      async getOrderDetail(storeId, orderId) {
        if (storeId !== "store_a" || orderId !== "ord_1") return null
        return { ...detail, order: { ...detail.order } }
      },
      async rejectOrder() {
        return null
      },
      async getInvoiceInput(storeId, orderId) {
        if (storeId !== "store_a" || orderId !== "ord_1") return null
        return SAMPLE_INVOICE
      },
      async updateEmailStatus(_storeId, _orderId, nextStatus) {
        emailStatus = nextStatus
        detail.order.emailStatus = nextStatus
      },
    }

    const app = createOrdersRouter({
      store,
      verifySellerJwt: async (c) =>
        c.req.header("authorization") === "Bearer store_a" ? { storeId: "store_a" } : null,
      resendClient: {
        emails: {
          async send() {
            return { data: { id: "msg_retry_1" }, error: null }
          },
        },
      },
    })

    // 1. Stream fallback PDF when invoicePdfUrl is null
    const pdfRes = await app.request("/ord_1/invoice.pdf", {
      headers: { authorization: "Bearer store_a" },
    })
    assert.equal(pdfRes.status, 200)
    assert.equal(pdfRes.headers.get("content-type"), "application/pdf")
    const bytes = Buffer.from(await pdfRes.arrayBuffer())
    assert.equal(bytes.subarray(0, 5).toString("ascii"), "%PDF-")

    // 2. Redirect to ImageKit CDN when URL exists
    detail.order.invoicePdfUrl = "https://ik.imagekit.io/demo/nota.pdf"
    const redirectRes = await app.request("/ord_1/invoice.pdf", {
      headers: { authorization: "Bearer store_a" },
      redirect: "manual",
    })
    assert.equal(redirectRes.status, 302)
    assert.equal(redirectRes.headers.get("location"), "https://ik.imagekit.io/demo/nota.pdf")

    // 3. Resend email updates status FAILED -> SENT
    const resendRes = await app.request("/ord_1/resend-email", {
      method: "POST",
      headers: { authorization: "Bearer store_a" },
    })
    assert.equal(resendRes.status, 200)
    const resendBody = (await resendRes.json()) as { emailStatus: string }
    assert.equal(resendBody.emailStatus, "SENT")
    assert.equal(emailStatus, "SENT")
  })
})
