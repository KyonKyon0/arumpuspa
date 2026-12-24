import PDFDocument from "pdfkit"
import QRCode from "qrcode"
import type { PaymentStatus } from "../../shared/schemas"

export interface InvoiceLineItem {
  name: string
  detail?: string
  qty: number
  unitLabel?: string
  unitPrice: number
  subtotal: number
  isNonCatalog?: boolean
}

export interface InvoicePdfInput {
  storeName: string
  storeSlug?: string
  orderCode: string
  issuedAt?: string
  pickupDatetime: string
  customerName: string
  customerEmail?: string | null
  customerContact?: string | null
  wrappingColor?: string | null
  wrappingSheets?: number | null
  ribbonMeters?: number | null
  cardText?: string | null
  items: InvoiceLineItem[]
  serviceFee: number
  totalPrice: number
  paymentStatus: PaymentStatus
  pickupNotes?: string | null
  /**
   * Optional link for ADR-002 simulated QR payment confirmation flow.
   * Rendered as a clearly labeled demo notice + clickable URL inside the PDF.
   */
  paymentSimulationUrl?: string | null
}

/** Soft Garden palette (WCAG-paired inks only, no white text on pastel Sage/Rose). */
const COLORS = {
  ink: "#1E241B",
  muted: "#4E5649",
  sageDeep: "#4A5A35",
  sageSoft: "#EDF2E4",
  sageBorder: "#C9D6B5",
  roseDeep: "#8E5252",
  roseSoft: "#FFDCDC",
  butterSoft: "#FFF9D6",
  ochre: "#7D5A1F",
  canvas: "#FAF9F5",
  border: "#E1E4DA",
}

const PAYMENT_LABEL: Record<PaymentStatus, { label: string; bg: string; fg: string }> = {
  PAID: { label: "LUNAS", bg: COLORS.sageSoft, fg: COLORS.sageDeep },
  DP: { label: "DP", bg: COLORS.butterSoft, fg: COLORS.ochre },
  UNPAID: { label: "BELUM BAYAR", bg: COLORS.roseSoft, fg: COLORS.roseDeep },
}

function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0
  return `Rp${safe.toLocaleString("id-ID")}`
}

function formatDateTimeId(iso: string): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return iso
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(parsed) + " WIB"
}

/**
 * Strips unsupported non-WinAnsi characters (e.g. emojis) so built-in PDFKit
 * Helvetica/Times fonts never render garbled boxes.
 */
function safeText(raw: string | null | undefined): string {
  if (!raw) return ""
  return raw
    .replace(/[\u2014\u2013]/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "")
    .trim()
}

function drawHorizontalRule(doc: PDFKit.PDFDocument, x: number, y: number, width: number, color = COLORS.border): void {
  doc.save().strokeColor(color).lineWidth(0.75).moveTo(x, y).lineTo(x + width, y).stroke().restore()
}

async function generateQrPngBuffer(url: string): Promise<Buffer | null> {
  try {
    return await QRCode.toBuffer(url, {
      type: "png",
      width: 192,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: COLORS.ink, light: "#FFFFFF" },
    })
  } catch {
    return null
  }
}

/**
 * Generates an A4 Soft Garden Nota / Bukti Pengambilan PDF as a server-side `Buffer`
 * using PDFKit built-in fonts (zero filesystem font dependencies on Vercel).
 * Embeds a scannable QR code PNG when `paymentSimulationUrl` is supplied (ADR-002).
 *
 * @param input - Structured order/store invoice payload (all amounts pre-computed by backend)
 * @returns PDF binary `Buffer` ready for ImageKit upload, email attachment, or direct HTTP stream
 */
export async function generateInvoicePdf(input: InvoicePdfInput): Promise<Buffer> {
  const simUrl = safeText(input.paymentSimulationUrl)
  const qrPngBuffer = simUrl ? await generateQrPngBuffer(simUrl) : null

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 44,
      info: {
        Title: `Nota ${safeText(input.orderCode)} - ${safeText(input.storeName)}`,
        Author: safeText(input.storeName),
        Subject: "Nota & Bukti Pengambilan Pesanan Buket",
      },
    })

    const chunks: Buffer[] = []
    doc.on("data", (chunk: Buffer) => chunks.push(chunk))
    doc.on("end", () => resolve(Buffer.concat(chunks)))
    doc.on("error", reject)

    const pageW = doc.page.width
    const margin = 44
    const contentW = pageW - margin * 2

    // Top botanical accent bar
    doc.rect(0, 0, pageW, 10).fill(COLORS.sageDeep)

    // Header band
    doc.rect(0, 10, pageW, 104).fill(COLORS.canvas)
    drawHorizontalRule(doc, 0, 114, pageW, COLORS.sageBorder)

    doc
      .fillColor(COLORS.sageDeep)
      .font("Times-Bold")
      .fontSize(24)
      .text(safeText(input.storeName), margin, 32, { width: 320 })

    doc
      .fillColor(COLORS.muted)
      .font("Times-Italic")
      .fontSize(10.5)
      .text("Harumnya Bunga, Hangatnya Cerita.", margin, 60, { width: 320 })

    doc
      .fillColor(COLORS.ink)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("NOTA & BUKTI PENGAMBILAN", margin, 34, { width: contentW, align: "right" })

    doc
      .fillColor(COLORS.sageDeep)
      .font("Courier-Bold")
      .fontSize(12)
      .text(safeText(input.orderCode), margin, 50, { width: contentW, align: "right" })

    const badge = PAYMENT_LABEL[input.paymentStatus]
    const badgeW = 96
    const badgeX = pageW - margin - badgeW
    doc.roundedRect(badgeX, 72, badgeW, 22, 6).fill(badge.bg)
    doc
      .fillColor(badge.fg)
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(badge.label, badgeX, 79, { width: badgeW, align: "center" })

    // Buyer & Pickup metadata (2 columns)
    let y = 136
    const colW = (contentW - 24) / 2

    doc.fillColor(COLORS.muted).font("Helvetica-Bold").fontSize(8).text("DATA PEMBELI", margin, y)
    doc.text("JADWAL PENGAMBILAN", margin + colW + 24, y)
    y += 14

    doc.fillColor(COLORS.ink).font("Helvetica-Bold").fontSize(11).text(safeText(input.customerName), margin, y, { width: colW })
    doc.text(formatDateTimeId(input.pickupDatetime), margin + colW + 24, y, { width: colW })
    y += 16

    const contactParts = [safeText(input.customerEmail), safeText(input.customerContact)].filter(Boolean)
    doc
      .fillColor(COLORS.muted)
      .font("Helvetica")
      .fontSize(9.5)
      .text(contactParts.length > 0 ? contactParts.join(" | ") : "Kontak tidak dicantumkan", margin, y, { width: colW })

    const issuedLabel = `Diterbitkan: ${formatDateTimeId(input.issuedAt ?? new Date().toISOString())}`
    doc.text(issuedLabel, margin + colW + 24, y, { width: colW })

    y += 30
    drawHorizontalRule(doc, margin, y, contentW)
    y += 16

    // Item table header (10px right padding matches subtotal/total column alignment)
    const tableRight = margin + contentW - 10
    const colName = margin
    const colQty = margin + 255
    const colPrice = margin + 325
    const colSub = tableRight - 82

    doc.rect(margin, y, contentW, 24).fill(COLORS.sageSoft)
    doc.fillColor(COLORS.sageDeep).font("Helvetica-Bold").fontSize(8.5)
    doc.text("ITEM / RANGKAIAN", colName + 10, y + 8, { width: 235 })
    doc.text("QTY", colQty, y + 8, { width: 62, align: "right" })
    doc.text("HARGA", colPrice, y + 8, { width: 78, align: "right" })
    doc.text("SUBTOTAL", colSub, y + 8, { width: 82, align: "right" })
    y += 30

    for (const item of input.items) {
      const titleText = safeText(item.name) + (item.isNonCatalog ? " (Custom)" : "")
      const detailText = safeText(item.detail)

      doc.fillColor(COLORS.ink).font("Helvetica-Bold").fontSize(9.5)
      doc.text(titleText, colName + 10, y, { width: 235 })
      const titleBottom = doc.y

      let rowBottom = titleBottom
      if (detailText) {
        doc.fillColor(COLORS.muted).font("Helvetica").fontSize(8.5)
        doc.text(detailText, colName + 10, titleBottom + 2, { width: 235 })
        rowBottom = doc.y
      }

      const qtyText = `${item.qty}${item.unitLabel ? ` ${safeText(item.unitLabel)}` : ""}`
      doc.fillColor(COLORS.ink).font("Courier").fontSize(9)
      doc.text(qtyText, colQty, y, { width: 62, align: "right" })
      doc.text(formatRupiah(item.unitPrice), colPrice, y, { width: 78, align: "right" })
      doc.font("Courier-Bold").text(formatRupiah(item.subtotal), colSub, y, { width: 82, align: "right" })

      y = Math.max(rowBottom, y + 16) + 8
      drawHorizontalRule(doc, margin, y, contentW)
      y += 8

      if (y > 670) {
        doc.addPage()
        y = margin
      }
    }

    // Wrapping & ribbon summary strip
    const metaParts: string[] = []
    if (input.wrappingColor) metaParts.push(`Wrapping: ${safeText(input.wrappingColor)}`)
    if (typeof input.wrappingSheets === "number") {
      metaParts.push(`Kebutuhan kertas: ${input.wrappingSheets.toFixed(1).replace(".", ",")} lembar`)
    }
    if (typeof input.ribbonMeters === "number") {
      metaParts.push(`Pita: ${input.ribbonMeters.toFixed(1).replace(".", ",")} m`)
    }
    if (metaParts.length > 0) {
      doc.fillColor(COLORS.muted).font("Helvetica").fontSize(8.2).text(metaParts.join("  |  "), margin, y + 2, { width: 268 })
    }

    // Totals block (aligned to `tableRight` with 10px right padding inside the TOTAL pill)
    const totalsBoxX = margin + 284
    const totalsBoxW = contentW - 284
    doc.fillColor(COLORS.muted).font("Helvetica").fontSize(9.2).text("Biaya Merangkai & Wrapping", totalsBoxX + 10, y, { width: 132 })
    doc.fillColor(COLORS.ink).font("Courier").fontSize(9.2).text(formatRupiah(input.serviceFee), colSub, y, { width: 82, align: "right" })
    y += 22

    doc.roundedRect(totalsBoxX, y - 4, totalsBoxW, 28, 6).fill(COLORS.sageSoft)
    doc.fillColor(COLORS.sageDeep).font("Helvetica-Bold").fontSize(10.5).text("TOTAL", totalsBoxX + 10, y + 5, { width: 110 })
    doc.font("Courier-Bold").fontSize(11).text(formatRupiah(input.totalPrice), colSub - 12, y + 4, { width: 94, align: "right" })
    y += 44

    // Greeting card callout
    const cardClean = safeText(input.cardText)
    if (cardClean) {
      doc.roundedRect(margin, y, contentW, 48, 8).fill(COLORS.canvas)
      doc.roundedRect(margin, y, contentW, 48, 8).strokeColor(COLORS.sageBorder).lineWidth(0.75).stroke()
      doc.fillColor(COLORS.sageDeep).font("Helvetica-Bold").fontSize(8).text("KARTU UCAPAN", margin + 12, y + 10)
      doc.fillColor(COLORS.ink).font("Times-Italic").fontSize(10.5).text(`"${cardClean}"`, margin + 12, y + 23, { width: contentW - 24 })
      y += 62
    }

    // Optional ADR-002 Simulated QR Payment box (real scannable QR + clickable link)
    if (simUrl) {
      const boxH = qrPngBuffer ? 96 : 54
      doc.roundedRect(margin, y, contentW, boxH, 8).fill(COLORS.butterSoft)

      const textX = qrPngBuffer ? margin + 102 : margin + 12
      const textW = qrPngBuffer ? contentW - 116 : contentW - 24

      if (qrPngBuffer) {
        doc.roundedRect(margin + 10, y + 8, 80, 80, 6).fill("#FFFFFF")
        doc.image(qrPngBuffer, margin + 14, y + 12, { width: 72, height: 72 })
      }

      doc
        .fillColor(COLORS.ochre)
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text("SIMULASI PEMBAYARAN (DEMO)", textX, y + (qrPngBuffer ? 16 : 10), {
          width: textW,
        })
      doc
        .fillColor(COLORS.ink)
        .font("Helvetica")
        .fontSize(8.5)
        .text(
          qrPngBuffer
            ? "Pesanan sudah dikonfirmasi penjual. Pindai QR di samping atau buka tautan di bawah untuk simulasi konfirmasi pembayaran (bukan QRIS/bank asli):"
            : "Pesanan sudah dikonfirmasi penjual. Buka tautan berikut untuk simulasi konfirmasi pembayaran (bukan QRIS/bank asli):",
          textX,
          y + (qrPngBuffer ? 30 : 22),
          { width: textW }
        )
      doc
        .fillColor(COLORS.sageDeep)
        .font("Courier")
        .fontSize(7.5)
        .text(simUrl, textX, y + (qrPngBuffer ? 60 : 38), {
          width: textW,
          link: simUrl,
          underline: true,
        })
      y += boxH + 16
    }

    // Pickup notes
    const notesClean =
      safeText(input.pickupNotes) ||
      "Harap tunjukkan nota ini (kode pesanan ARP) saat pengambilan buket. Simpan di tempat sejuk dan kering."
    doc.fillColor(COLORS.muted).font("Helvetica-Bold").fontSize(8).text("CATATAN PENGAMBILAN", margin, y)
    doc.fillColor(COLORS.muted).font("Helvetica").fontSize(9).text(notesClean, margin, y + 13, { width: contentW })

    // Footer
    const storeLabel = safeText(input.storeName)
    const footerText =
      storeLabel.toLowerCase() === "arumpuspa"
        ? "Dokumen ini dibuat otomatis oleh Arumpuspa."
        : `Dokumen ini dibuat otomatis oleh ${storeLabel} melalui Arumpuspa.`
    drawHorizontalRule(doc, margin, 776, contentW)
    doc
      .fillColor(COLORS.muted)
      .font("Helvetica")
      .fontSize(8)
      .text(footerText, margin, 786, { width: contentW, align: "center" })

    doc.end()
  })
}
