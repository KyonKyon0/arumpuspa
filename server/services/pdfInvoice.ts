import PDFDocument from "pdfkit"
import QRCode from "qrcode"
import type { PaymentStatus } from "../../shared/schemas"
import {
  drawArumpuspaLogo,
  drawPdfLine,
  drawStatusStamp,
  formatInvoiceDateTimeId,
  formatInvoiceRupiah,
  PAYMENT_STYLE,
  PDF_COLORS,
  sanitizePdfText,
} from "./pdfInvoiceTheme"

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
   * Rendered as a clearly labeled demo notice + scannable QR + clickable URL.
   */
  paymentSimulationUrl?: string | null
}

async function generateQrPngBuffer(url: string): Promise<Buffer | null> {
  try {
    return await QRCode.toBuffer(url, {
      type: "png",
      width: 192,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: PDF_COLORS.ink, light: PDF_COLORS.white },
    })
  } catch {
    return null
  }
}

/**
 * Generates an A4 Soft Garden Nota Pembelian & Bukti Pengambilan PDF as a server-side `Buffer`
 * using PDFKit built-in fonts & crisp vector Arumpuspa emblem (zero filesystem dependencies).
 * Layout follows a clean commercial receipt grid with framed payment details, dashed subtotal
 * divider, status stamp, scannable ADR-002 QR code, and structured brand footer.
 */
export async function generateInvoicePdf(input: InvoicePdfInput): Promise<Buffer> {
  const simUrl = sanitizePdfText(input.paymentSimulationUrl)
  const qrPngBuffer = simUrl ? await generateQrPngBuffer(simUrl) : null

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 42,
      info: {
        Title: `Nota ${sanitizePdfText(input.orderCode)} - ${sanitizePdfText(input.storeName)}`,
        Author: sanitizePdfText(input.storeName),
        Subject: "Nota Pembelian & Bukti Pengambilan Pesanan Buket",
      },
    })

    const chunks: Buffer[] = []
    doc.on("data", (chunk: Buffer) => chunks.push(chunk))
    doc.on("end", () => resolve(Buffer.concat(chunks)))
    doc.on("error", reject)

    const pageW = doc.page.width
    const margin = 42
    const contentW = pageW - margin * 2
    const storeLabel = sanitizePdfText(input.storeName) || "Arumpuspa"
    const orderCodeClean = sanitizePdfText(input.orderCode)
    const payStyle = PAYMENT_STYLE[input.paymentStatus]

    // Subtle top Soft Garden accent bar
    doc.rect(0, 0, pageW, 6).fill(PDF_COLORS.sageDeep)

    // 1. Header: Left Receipt Title + Order ID | Right Arumpuspa Logo + Wordmark
    const headerY = 34
    doc
      .fillColor(PDF_COLORS.ink)
      .font("Helvetica-Bold")
      .fontSize(20)
      .text("Nota Pembelian", margin, headerY, { width: 280 })

    doc
      .fillColor(PDF_COLORS.muted)
      .font("Helvetica")
      .fontSize(10.5)
      .text("Order ID ", margin, headerY + 26, { continued: true })
      .fillColor(PDF_COLORS.sageDeep)
      .font("Helvetica-Bold")
      .text(`#${orderCodeClean}`)

    const logoSize = 32
    const brandRightX = margin + contentW
    const wordmarkW = 102
    const logoX = brandRightX - wordmarkW - logoSize - 8

    drawArumpuspaLogo(doc, logoX, headerY + 1, logoSize)
    doc
      .fillColor(PDF_COLORS.ink)
      .font("Times-Bold")
      .fontSize(20)
      .text("Arumpuspa", logoX + logoSize + 8, headerY + 3, {
        width: wordmarkW + 6,
        align: "right",
      })
    doc
      .fillColor(PDF_COLORS.muted)
      .font("Times-Italic")
      .fontSize(8)
      .text("Harumnya Bunga, Hangatnya Cerita.", brandRightX - 190, headerY + 37, {
        width: 190,
        align: "right",
      })

    // 2. Buyer & Pickup Info Box (left) + Status Receipt Stamp (right)
    let y = 96
    const stampW = 78
    const infoBoxH = 52
    const infoBoxW = contentW - stampW - 14

    doc.roundedRect(margin, y, infoBoxW, infoBoxH, 8).fill(PDF_COLORS.white)
    doc
      .roundedRect(margin, y, infoBoxW, infoBoxH, 8)
      .strokeColor(PDF_COLORS.border)
      .lineWidth(0.9)
      .stroke()

    const c1W = 122
    const c2W = 152
    const c3W = infoBoxW - c1W - c2W - 36
    const c1X = margin + 14
    const c2X = c1X + c1W + 8
    const c3X = c2X + c2W + 8

    doc.fillColor(PDF_COLORS.muted).font("Helvetica-Bold").fontSize(7.5)
    doc.text("Nama Pembeli", c1X, y + 11, { width: c1W })
    doc.text("Email / Kontak", c2X, y + 11, { width: c2W })
    doc.text("Jadwal Pengambilan", c3X, y + 11, { width: c3W })

    const contactLine =
      [sanitizePdfText(input.customerEmail), sanitizePdfText(input.customerContact)]
        .filter(Boolean)
        .join(" · ") || "-"

    doc.fillColor(PDF_COLORS.ink).font("Helvetica-Bold").fontSize(9.2)
    doc.text(sanitizePdfText(input.customerName), c1X, y + 24, { width: c1W, ellipsis: true })
    doc.font("Helvetica").fontSize(8.3).fillColor(PDF_COLORS.ink)
    doc.text(contactLine, c2X, y + 24, { width: c2W, lineGap: 1.5 })
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(PDF_COLORS.sageDeep)
    doc.text(formatInvoiceDateTimeId(input.pickupDatetime), c3X, y + 24, { width: c3W })

    drawStatusStamp(doc, margin + infoBoxW + 14, y, stampW, infoBoxH, input.paymentStatus)
    y += infoBoxH + 22

    // 3. Framed "Rincian Pembayaran" Card
    doc
      .fillColor(PDF_COLORS.ink)
      .font("Helvetica-Bold")
      .fontSize(12)
      .text("Rincian Pembayaran", margin, y)
    y += 18

    const cardTopY = y
    const padX = 14
    const colNo = margin + padX
    const colProd = colNo + 26
    const colDesc = colProd + 138
    const colQty = margin + contentW - padX - 150
    const colTot = margin + contentW - padX - 92

    doc.save()
    doc.roundedRect(margin, cardTopY, contentW, 26, 8).fill(PDF_COLORS.sageSoft)
    doc.rect(margin, cardTopY + 18, contentW, 8).fill(PDF_COLORS.sageSoft)
    doc.restore()

    doc.fillColor(PDF_COLORS.sageDeep).font("Helvetica-Bold").fontSize(8.2)
    doc.text("No.", colNo, cardTopY + 9, { width: 22 })
    doc.text("Produk", colProd, cardTopY + 9, { width: 132 })
    doc.text("Deskripsi", colDesc, cardTopY + 9, { width: 152 })
    doc.text("Qty", colQty, cardTopY + 9, { width: 52, align: "right" })
    doc.text("Total", colTot, cardTopY + 9, { width: 92, align: "right" })

    y = cardTopY + 34

    let itemsSubtotal = 0
    input.items.forEach((item, index) => {
      itemsSubtotal += item.subtotal
      const prodText = sanitizePdfText(item.name) + (item.isNonCatalog ? " (Custom)" : "")
      const descParts: string[] = []
      if (item.detail) descParts.push(sanitizePdfText(item.detail))
      descParts.push(
        `${formatInvoiceRupiah(item.unitPrice)} / ${sanitizePdfText(item.unitLabel) || "unit"}`
      )
      const qtyText = `${item.qty}${item.unitLabel ? ` ${sanitizePdfText(item.unitLabel)}` : ""}`

      doc.fillColor(PDF_COLORS.muted).font("Helvetica").fontSize(8.5)
      doc.text(String(index + 1), colNo, y, { width: 22 })

      doc.fillColor(PDF_COLORS.ink).font("Helvetica-Bold").fontSize(9)
      doc.text(prodText, colProd, y, { width: 132 })
      const prodBottom = doc.y

      doc.fillColor(PDF_COLORS.muted).font("Helvetica").fontSize(8.3)
      doc.text(descParts.join(" · "), colDesc, y, { width: 152 })
      const descBottom = doc.y

      doc.fillColor(PDF_COLORS.ink).font("Helvetica").fontSize(8.8)
      doc.text(qtyText, colQty, y, { width: 52, align: "right" })
      doc.font("Helvetica-Bold").text(formatInvoiceRupiah(item.subtotal), colTot, y, {
        width: 92,
        align: "right",
      })

      y = Math.max(prodBottom, descBottom, y + 14) + 10
    })

    // Dashed horizontal divider inside framed card
    drawPdfLine(doc, margin + padX, y, margin + contentW - padX, PDF_COLORS.sageBorder, true)
    y += 12

    // Left: wrapping/ribbon details | Right: subtotal & additional fees
    const metaNotes: string[] = []
    if (input.wrappingColor) metaNotes.push(`Wrapping: ${sanitizePdfText(input.wrappingColor)}`)
    if (typeof input.wrappingSheets === "number") {
      metaNotes.push(`Kertas: ${input.wrappingSheets.toFixed(1).replace(".", ",")} lembar`)
    }
    if (typeof input.ribbonMeters === "number") {
      metaNotes.push(`Pita: ${input.ribbonMeters.toFixed(1).replace(".", ",")} m`)
    }
    if (metaNotes.length > 0) {
      doc
        .fillColor(PDF_COLORS.muted)
        .font("Helvetica-Bold")
        .fontSize(7.5)
        .text("DETAIL KEMASAN", colNo, y)
      doc
        .fillColor(PDF_COLORS.muted)
        .font("Helvetica")
        .fontSize(8.2)
        .text(metaNotes.join("\n"), colNo, y + 12, { width: 210, lineGap: 2 })
    }

    const sumLabelX = margin + 240
    const sumLabelW = 160

    doc.fillColor(PDF_COLORS.ink).font("Helvetica-Bold").fontSize(8.8)
    doc.text("Subtotal Rangkaian", sumLabelX, y, { width: sumLabelW, align: "right" })
    doc.text(formatInvoiceRupiah(itemsSubtotal), colTot, y, { width: 92, align: "right" })
    y += 18

    doc.fillColor(PDF_COLORS.ink).font("Helvetica-Bold").fontSize(8.2)
    doc.text("Biaya Tambahan", sumLabelX, y, { width: sumLabelW, align: "right" })
    y += 13

    const wrapSuffix = input.wrappingColor ? ` (${sanitizePdfText(input.wrappingColor)})` : ""
    doc.fillColor(PDF_COLORS.muted).font("Helvetica").fontSize(8.3)
    doc.text(`Jasa Merangkai & Wrapping${wrapSuffix}`, sumLabelX - 24, y, {
      width: sumLabelW + 24,
      align: "right",
    })
    doc.fillColor(PDF_COLORS.ink).font("Helvetica").fontSize(8.5)
    doc.text(formatInvoiceRupiah(input.serviceFee), colTot, y, { width: 92, align: "right" })
    y += 13

    doc.fillColor(PDF_COLORS.muted).font("Helvetica").fontSize(8.3)
    doc.text("Kartu Ucapan", sumLabelX, y, { width: sumLabelW, align: "right" })
    doc.fillColor(PDF_COLORS.sageDeep).font("Helvetica-Bold").fontSize(8.3)
    doc.text("Gratis (Rp0)", colTot, y, { width: 92, align: "right" })
    y += 18

    // Card bottom summary strip
    const footerStripY = y
    const footerStripH = 48
    doc.save()
    doc.roundedRect(margin, footerStripY, contentW, footerStripH, 8).fill(PDF_COLORS.canvas)
    doc.rect(margin, footerStripY, contentW, 8).fill(PDF_COLORS.canvas)
    doc.restore()
    drawPdfLine(doc, margin, footerStripY, margin + contentW, PDF_COLORS.border)

    const issuedFormatted = formatInvoiceDateTimeId(input.issuedAt ?? new Date().toISOString())
    doc.fillColor(PDF_COLORS.ink).font("Helvetica-Bold").fontSize(8.5)
    doc.text("Waktu terbit & status pembayaran", colNo, footerStripY + 12, { width: 260 })
    doc.fillColor(PDF_COLORS.muted).font("Helvetica").fontSize(8)
    doc.text(`${issuedFormatted} · Status: ${payStyle.text}`, colNo, footerStripY + 25, {
      width: 280,
    })

    doc.fillColor(PDF_COLORS.muted).font("Helvetica-Bold").fontSize(8.2)
    doc.text("Total Pembayaran", colTot - 48, footerStripY + 9, { width: 140, align: "right" })
    doc.fillColor(PDF_COLORS.ink).font("Helvetica-Bold").fontSize(14.5)
    doc.text(formatInvoiceRupiah(input.totalPrice), colTot - 48, footerStripY + 22, {
      width: 140,
      align: "right",
    })

    const cardBottomY = footerStripY + footerStripH
    doc
      .roundedRect(margin, cardTopY, contentW, cardBottomY - cardTopY, 8)
      .strokeColor(PDF_COLORS.border)
      .lineWidth(0.9)
      .stroke()

    y = cardBottomY + 14

    // 4. Optional Kartu Ucapan callout
    const cardClean = sanitizePdfText(input.cardText)
    if (cardClean) {
      doc.font("Times-Italic").fontSize(9.5)
      const measuredCardH = doc.heightOfString(`"${cardClean}"`, { width: contentW - 28 })
      const cardBoxH = Math.max(42, measuredCardH + 26)
      doc.roundedRect(margin, y, contentW, cardBoxH, 8).fill(PDF_COLORS.canvas)
      doc
        .roundedRect(margin, y, contentW, cardBoxH, 8)
        .strokeColor(PDF_COLORS.sageBorder)
        .lineWidth(0.8)
        .stroke()
      doc
        .fillColor(PDF_COLORS.sageDeep)
        .font("Helvetica-Bold")
        .fontSize(7.5)
        .text("KARTU UCAPAN", margin + 14, y + 9)
      doc
        .fillColor(PDF_COLORS.ink)
        .font("Times-Italic")
        .fontSize(9.5)
        .text(`"${cardClean}"`, margin + 14, y + 21, { width: contentW - 28 })
      y += cardBoxH + 12
    }

    // 5. Optional ADR-002 Simulated QR Payment box
    if (simUrl) {
      const boxH = qrPngBuffer ? 88 : 52
      doc.roundedRect(margin, y, contentW, boxH, 8).fill(PDF_COLORS.butterSoft)
      doc
        .roundedRect(margin, y, contentW, boxH, 8)
        .strokeColor(PDF_COLORS.butterBorder)
        .lineWidth(0.8)
        .stroke()

      const textX = qrPngBuffer ? margin + 96 : margin + 14
      const textW = qrPngBuffer ? contentW - 110 : contentW - 28

      if (qrPngBuffer) {
        doc.roundedRect(margin + 10, y + 8, 72, 72, 6).fill(PDF_COLORS.white)
        doc.image(qrPngBuffer, margin + 13, y + 11, { width: 66, height: 66 })
      }

      doc
        .fillColor(PDF_COLORS.ochre)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text("SIMULASI PEMBAYARAN (DEMO)", textX, y + (qrPngBuffer ? 12 : 10), { width: textW })
      doc
        .fillColor(PDF_COLORS.ink)
        .font("Helvetica")
        .fontSize(8)
        .text(
          qrPngBuffer
            ? "Pesanan sudah dikonfirmasi penjual. Pindai QR di samping atau buka tautan di bawah untuk simulasi konfirmasi pembayaran (bukan QRIS/bank asli):"
            : "Pesanan sudah dikonfirmasi penjual. Buka tautan berikut untuk simulasi konfirmasi pembayaran (bukan QRIS/bank asli):",
          textX,
          y + (qrPngBuffer ? 25 : 22),
          { width: textW }
        )
      doc
        .fillColor(PDF_COLORS.sageDeep)
        .font("Courier")
        .fontSize(7.2)
        .text(simUrl, textX, y + (qrPngBuffer ? 52 : 37), {
          width: textW,
          link: simUrl,
          underline: true,
        })
      y += boxH + 12
    }

    // 6. Structured Bottom Footer
    const footerInfoY = Math.max(y + 8, 722)
    const notesClean =
      sanitizePdfText(input.pickupNotes) ||
      "Harap tunjukkan nota ini (kode pesanan ARP) saat pengambilan buket. Simpan di tempat sejuk dan kering."

    doc.fillColor(PDF_COLORS.ink).font("Helvetica-Bold").fontSize(9).text(storeLabel, margin, footerInfoY)
    doc
      .fillColor(PDF_COLORS.muted)
      .font("Helvetica")
      .fontSize(7.8)
      .text(notesClean, margin, footerInfoY + 13, { width: 295, lineGap: 1.5 })

    const rightFooterX = margin + 320
    const rightFooterW = contentW - 320
    doc
      .fillColor(PDF_COLORS.ink)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("Informasi Layanan", rightFooterX, footerInfoY, { width: rightFooterW, align: "right" })
    doc
      .fillColor(PDF_COLORS.muted)
      .font("Helvetica")
      .fontSize(7.8)
      .text(
        `Kode Pesanan: #${orderCodeClean}\nDokumen resmi otomatis via Arumpuspa`,
        rightFooterX,
        footerInfoY + 13,
        { width: rightFooterW, align: "right", lineGap: 1.5 }
      )

    const subFooterY = Math.max(footerInfoY + 46, 774)
    drawPdfLine(doc, margin, subFooterY, margin + contentW, PDF_COLORS.border)

    drawArumpuspaLogo(doc, margin, subFooterY + 8, 15)
    doc
      .fillColor(PDF_COLORS.sageDeep)
      .font("Times-Bold")
      .fontSize(10.5)
      .text("Arumpuspa", margin + 20, subFooterY + 10)

    doc
      .fillColor(PDF_COLORS.muted)
      .font("Helvetica")
      .fontSize(8)
      .text("Halaman 1 dari 1", margin, subFooterY + 11, { width: contentW, align: "right" })

    doc.end()
  })
}
