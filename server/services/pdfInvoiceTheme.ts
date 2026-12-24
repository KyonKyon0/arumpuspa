import type { PaymentStatus } from "../../shared/schemas"

/** Soft Garden palette (WCAG-paired inks; never white text on pastel Sage/Rose). */
export const PDF_COLORS = {
  ink: "#1E241B",
  muted: "#4E5649",
  sage: "#8EA66B",
  sageDeep: "#4A5A35",
  sageSoft: "#EDF2E4",
  sageBorder: "#C9D6B5",
  roseDeep: "#8E5252",
  roseSoft: "#FFDCDC",
  butterSoft: "#FFF9D6",
  butterBorder: "#E7DC98",
  ochre: "#7D5A1F",
  canvas: "#FAF9F5",
  border: "#E1E4DA",
  white: "#FFFFFF",
} as const

export const PAYMENT_STYLE: Record<
  PaymentStatus,
  { badge: string; text: string; bg: string; fg: string; border: string }
> = {
  PAID: {
    badge: "LUNAS",
    text: "Lunas",
    bg: PDF_COLORS.sageSoft,
    fg: PDF_COLORS.sageDeep,
    border: PDF_COLORS.sage,
  },
  DP: {
    badge: "DP",
    text: "DP",
    bg: PDF_COLORS.butterSoft,
    fg: PDF_COLORS.ochre,
    border: PDF_COLORS.butterBorder,
  },
  UNPAID: {
    badge: "BELUM BAYAR",
    text: "Belum Bayar",
    bg: PDF_COLORS.roseSoft,
    fg: PDF_COLORS.roseDeep,
    border: "#D8A2A2",
  },
}

export function formatInvoiceRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0
  return `Rp${safe.toLocaleString("id-ID")}`
}

export function formatInvoiceDateTimeId(iso: string): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return iso
  return (
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(parsed) + " WIB"
  )
}

/** Strips unsupported non-WinAnsi characters (e.g. emojis) for built-in PDFKit fonts. */
export function sanitizePdfText(raw: string | null | undefined): string {
  if (!raw) return ""
  return raw
    .replace(/[\u2014\u2013]/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "")
    .trim()
}

export function drawPdfLine(
  doc: PDFKit.PDFDocument,
  x1: number,
  y: number,
  x2: number,
  color: string = PDF_COLORS.border,
  dashed = false
): void {
  doc.save().strokeColor(color).lineWidth(0.75)
  if (dashed) doc.dash(3.5, { space: 3 })
  doc.moveTo(x1, y).lineTo(x2, y).stroke().restore()
}

/** Draws the authentic Arumpuspa tulip emblem from public/favicon.svg in crisp vectors. */
export function drawArumpuspaLogo(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  size: number
): void {
  const scale = size / 256
  doc.save()
  doc.translate(x, y)
  doc.scale(scale)

  doc.roundedRect(0, 0, 256, 256, 56).fill(PDF_COLORS.ink)

  doc
    .path(
      "M 128 38 C 156 64, 162 88, 158 108 C 155 120, 142 128, 128 128 C 114 128, 101 120, 98 108 C 94 88, 100 64, 128 38 Z"
    )
    .fill(PDF_COLORS.roseSoft)

  doc
    .path(
      "M 46 106 C 42 96, 54 88, 64 96 L 112 138 C 116 142, 118 148, 118 156 L 114 210 C 114 218, 106 222, 98 218 C 78 202, 58 162, 46 106 Z"
    )
    .fill(PDF_COLORS.sage)

  doc
    .path(
      "M 210 106 C 214 96, 202 88, 192 96 L 144 138 C 140 142, 138 148, 138 156 L 142 210 C 142 218, 150 222, 158 218 C 178 202, 198 162, 210 106 Z"
    )
    .fill(PDF_COLORS.sage)

  doc.restore()
}

/** Draws a Soft Garden receipt status stamp inspired by modern commercial receipts. */
export function drawStatusStamp(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  status: PaymentStatus
): void {
  const st = PAYMENT_STYLE[status]
  doc.save()
  doc.roundedRect(x, y, w, h, 8).fill(st.bg)
  doc.roundedRect(x, y, w, h, 8).strokeColor(st.border).lineWidth(1).stroke()

  doc.roundedRect(x + 6, y + 7, w - 12, 16, 4).fill(PDF_COLORS.white)
  doc
    .fillColor(st.fg)
    .font("Helvetica-Bold")
    .fontSize(status === "UNPAID" ? 6.8 : 8)
    .text(st.badge, x + 6, y + (status === "UNPAID" ? 11.5 : 11), {
      width: w - 12,
      align: "center",
    })

  doc.fillColor(st.border)
  doc.roundedRect(x + 9, y + 29, w - 34, 3, 1.5).fill()
  doc.roundedRect(x + 9, y + 36, w - 42, 3, 1.5).fill()

  const cx = x + w - 14
  const cy = y + h - 14
  doc.circle(cx, cy, 8.5).fill(st.fg)
  doc.strokeColor(PDF_COLORS.white).lineWidth(1.5).lineCap("round").lineJoin("round")
  if (status === "PAID") {
    doc.moveTo(cx - 3.2, cy + 0.2).lineTo(cx - 0.8, cy + 2.8).lineTo(cx + 3.6, cy - 2.6).stroke()
  } else {
    doc.moveTo(cx, cy - 3.5).lineTo(cx, cy + 0.4).lineTo(cx + 2.8, cy + 1.8).stroke()
  }
  doc.restore()
}
