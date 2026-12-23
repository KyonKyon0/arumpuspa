import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { sendInvoiceEmail } from "../../server/services/mailer"

const baseInput = {
  customerName: "Rani",
  storeName: "Arumpuspa Demo",
  orderCode: "ARP-20261223-01",
  totalPrice: 80_000,
  pickupDatetime: "2026-12-25 14:00",
  invoicePdfBuffer: Buffer.from("%PDF-1.4 fake"),
}

describe("mailer service (Resend isolated error handling)", () => {
  it("returns SKIPPED_NO_EMAIL when buyer email is empty", async () => {
    const res = await sendInvoiceEmail({ ...baseInput, to: "   " })
    assert.equal(res.status, "SKIPPED_NO_EMAIL")
  })

  it("returns SENT when provider accepts the invoice email", async () => {
    const res = await sendInvoiceEmail(
      { ...baseInput, to: "rani@example.com", invoicePdfUrl: "https://ik.example/nota.pdf" },
      {
        emails: {
          send: async () => ({ data: { id: "msg_123" }, error: null }),
        },
      }
    )
    assert.equal(res.status, "SENT")
    assert.equal(res.messageId, "msg_123")
  })

  it("returns FAILED without throwing when provider returns error", async () => {
    const res = await sendInvoiceEmail(
      { ...baseInput, to: "rani@example.com" },
      {
        emails: {
          send: async () => ({ data: null, error: { message: "Domain unverified" } }),
        },
      }
    )
    assert.equal(res.status, "FAILED")
    assert.equal(res.error, "Domain unverified")
  })
})
