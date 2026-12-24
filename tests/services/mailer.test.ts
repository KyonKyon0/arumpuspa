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

  it("embeds an inline CID QR PNG attachment when paymentSimulationUrl is provided", async () => {
    let capturedHtml = ""
    let capturedAttachments: Array<{
      filename: string
      content: Buffer
      contentType?: string
      inlineContentId?: string
    }> = []

    const res = await sendInvoiceEmail(
      {
        ...baseInput,
        to: "rani@example.com",
        paymentSimulationUrl: "https://arumpuspa.simgun.my.id/bayar/ARP-20261223-01?token=abc",
      },
      {
        emails: {
          send: async (payload) => {
            capturedHtml = payload.html
            capturedAttachments = payload.attachments ?? []
            return { data: { id: "msg_qr" }, error: null }
          },
        },
      }
    )

    assert.equal(res.status, "SENT")
    assert.match(capturedHtml, /src="cid:payment-qr"/)
    assert.match(capturedHtml, /SIMULASI PEMBAYARAN \(DEMO\)/)
    const qrAtt = capturedAttachments.find((a) => a.inlineContentId === "payment-qr")
    assert.ok(qrAtt, "expected inline QR attachment")
    assert.equal(qrAtt.contentType, "image/png")
    assert.ok(qrAtt.content.byteLength > 100)
  })
})
