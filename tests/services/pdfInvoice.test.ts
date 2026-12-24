import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { generateInvoicePdf } from "../../server/services/pdfInvoice"

describe("generateInvoicePdf", () => {
  it("generates a valid Soft Garden PDF buffer for a confirmed order", async () => {
    const buffer = await generateInvoicePdf({
      storeName: "Arumpuspa",
      orderCode: "ARP-20261224-01",
      issuedAt: "2026-12-23T14:00:00.000Z",
      pickupDatetime: "2026-12-24T03:00:00.000Z",
      customerName: "Nadia (Sintetis)",
      customerEmail: "nadia.sintetis@example.com",
      customerContact: "@nadia.demo",
      wrappingColor: "biru pastel",
      wrappingSheets: 2.5,
      ribbonMeters: 1.2,
      cardText: "Selamat Wisuda! Semoga langkah berikutnya lancar.",
      items: [
        {
          name: "Lily Pipewire Biru",
          detail: "2 tangkai utama",
          qty: 2,
          unitLabel: "tangkai",
          unitPrice: 18000,
          subtotal: 36000,
        },
        {
          name: "Forget Me Not",
          detail: "1 pack = 4 tangkai",
          qty: 1,
          unitLabel: "pack",
          unitPrice: 9000,
          subtotal: 9000,
        },
      ],
      serviceFee: 25000,
      totalPrice: 70000,
      paymentStatus: "UNPAID",
      paymentSimulationUrl: "https://arumpuspa.example.com/bayar/ARP-20261224-01?token=demo",
    })

    assert.equal(Buffer.isBuffer(buffer), true)
    assert.ok(buffer.length > 2500, `Expected PDF with embedded QR image, got ${buffer.length} bytes`)
    assert.equal(buffer.subarray(0, 5).toString("ascii"), "%PDF-")
    assert.equal(buffer.toString("latin1").includes("/Subtype /Image"), true)
    assert.equal(buffer.toString("latin1").includes("%%EOF"), true)
  })

  it("handles minimal fields, PAID status, and strips unsupported emoji safely", async () => {
    const buffer = await generateInvoicePdf({
      storeName: "Arumpuspa 🌷",
      orderCode: "ARP-20261225-02",
      pickupDatetime: "2026-12-25T06:00:00.000Z",
      customerName: "Bima",
      items: [
        {
          name: "Anggrek Ungu 🌸",
          qty: 1,
          unitPrice: 25000,
          subtotal: 25000,
          isNonCatalog: true,
        },
      ],
      serviceFee: 20000,
      totalPrice: 45000,
      paymentStatus: "PAID",
    })

    assert.equal(buffer.subarray(0, 5).toString("ascii"), "%PDF-")
    assert.ok(buffer.length > 1200)
  })
})
