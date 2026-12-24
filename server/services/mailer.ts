import QRCode from "qrcode"
import { Resend } from "resend"
import { getEnv } from "../env"

export interface SendInvoiceEmailInput {
  to: string | null | undefined
  customerName: string
  storeName: string
  orderCode: string
  totalPrice: number
  pickupDatetime: string
  invoicePdfBuffer: Buffer
  invoicePdfUrl?: string | null
  paymentSimulationUrl?: string | null
}

export interface SendInvoiceEmailResult {
  status: "SENT" | "FAILED" | "SKIPPED_NO_EMAIL"
  messageId?: string
  error?: string
}

export interface ResendEmailAttachment {
  filename: string
  content: Buffer
  contentType?: string
  inlineContentId?: string
}

export interface ResendEmailSender {
  emails: {
    send(payload: {
      from: string
      to: string[]
      subject: string
      html: string
      attachments?: ResendEmailAttachment[]
    }): Promise<{ data: { id?: string } | null; error: { message?: string } | null }>
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function formatRupiah(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`
}

const QR_INLINE_CID = "payment-qr"

async function buildPaymentQrBuffer(url: string): Promise<Buffer | null> {
  try {
    return await QRCode.toBuffer(url, {
      type: "png",
      width: 180,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#1E241B", light: "#FFFFFF" },
    })
  } catch {
    return null
  }
}

/**
 * Sends the order invoice PDF via Resend with isolated error handling.
 * Embeds an inline CID QR code (`cid:payment-qr`) for ADR-002 simulated payment
 * when `paymentSimulationUrl` is supplied. Never logs RESEND_API_KEY.
 */
export async function sendInvoiceEmail(
  input: SendInvoiceEmailInput,
  clientOverride?: ResendEmailSender
): Promise<SendInvoiceEmailResult> {
  const recipient = input.to?.trim()
  if (!recipient) {
    return { status: "SKIPPED_NO_EMAIL" }
  }

  const env = getEnv()
  const from = env.RESEND_FROM_EMAIL ?? "Arumpuspa <nota@arumpuspa.simgun.my.id>"

  if (!clientOverride && !env.RESEND_API_KEY) {
    return {
      status: "FAILED",
      error: "RESEND_API_KEY belum dikonfigurasi.",
    }
  }

  const safeStore = escapeHtml(input.storeName)
  const safeCustomer = escapeHtml(input.customerName)
  const safeCode = escapeHtml(input.orderCode)
  const safePickup = escapeHtml(input.pickupDatetime)
  const pdfLinkSection = input.invoicePdfUrl
    ? `<p style="margin:12px 0 0;"><a href="${escapeHtml(input.invoicePdfUrl)}" style="color:#4A5A35;font-weight:600;">Unduh Nota PDF Online</a></p>`
    : ""

  const paymentUrl = input.paymentSimulationUrl?.trim()
  const qrBuffer = paymentUrl ? await buildPaymentQrBuffer(paymentUrl) : null
  const qrImageHtml = qrBuffer
    ? `<div style="margin:12px 0;"><img src="cid:${QR_INLINE_CID}" alt="QR Simulasi Pembayaran ${safeCode}" width="160" height="160" style="display:block;border:1px solid #E2E5DC;border-radius:8px;background:#FFFFFF;padding:4px;" /></div>`
    : ""
  const paymentSection = paymentUrl
    ? `
      <div style="margin:16px 0 0;padding:14px;background:#EDF2E4;border:1px solid #CFD9C2;border-radius:10px;">
        <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#4A5A35;">SIMULASI PEMBAYARAN (DEMO)</p>
        <p style="margin:0;font-size:13px;color:#4E5649;">Pindai QR di bawah atau klik tautan untuk mengonfirmasi pembayaran simulasi.</p>
        ${qrImageHtml}
        <p style="margin:8px 0 0;"><a href="${escapeHtml(paymentUrl)}" style="color:#1E241B;font-weight:700;text-decoration:underline;">Buka Simulasi Pembayaran QR (Demo)</a></p>
      </div>
    `.trim()
    : ""

  const attachments: ResendEmailAttachment[] = [
    {
      filename: `Nota-${input.orderCode}.pdf`,
      content: input.invoicePdfBuffer,
    },
  ]
  if (qrBuffer) {
    attachments.push({
      filename: `QR-${input.orderCode}.png`,
      content: qrBuffer,
      contentType: "image/png",
      inlineContentId: QR_INLINE_CID,
    })
  }

  const html = `
    <div style="font-family:Arial,sans-serif;color:#1E241B;background:#FAF9F5;padding:24px;">
      <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E5DC;border-radius:12px;padding:24px;">
        <h2 style="margin:0 0 8px;color:#4A5A35;">Nota Pesanan ${safeCode}</h2>
        <p style="margin:0 0 16px;color:#4E5649;">Halo ${safeCustomer}, terima kasih sudah memesan di <strong>${safeStore}</strong>.</p>
        <p style="margin:0 0 6px;"><strong>Total:</strong> ${formatRupiah(input.totalPrice)}</p>
        <p style="margin:0 0 12px;"><strong>Jadwal Ambil:</strong> ${safePickup}</p>
        <p style="margin:0;color:#4E5649;">Nota PDF terlampir pada email ini sebagai bukti pengambilan pesanan.</p>
        ${pdfLinkSection}
        ${paymentSection}
      </div>
    </div>
  `.trim()

  try {
    const sender: ResendEmailSender =
      clientOverride ?? (new Resend(env.RESEND_API_KEY) as unknown as ResendEmailSender)
    const { data, error } = await sender.emails.send({
      from,
      to: [recipient],
      subject: `Nota Pesanan ${input.orderCode} — ${input.storeName}`,
      html,
      attachments,
    })

    if (error) {
      return {
        status: "FAILED",
        error: error.message ?? "Pengiriman email ditolak penyedia.",
      }
    }

    return {
      status: "SENT",
      messageId: data?.id,
    }
  } catch (err) {
    return {
      status: "FAILED",
      error: err instanceof Error ? err.message : "Gagal mengirim email.",
    }
  }
}
