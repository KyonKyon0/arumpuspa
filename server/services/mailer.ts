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

export interface ResendEmailSender {
  emails: {
    send(payload: {
      from: string
      to: string[]
      subject: string
      html: string
      attachments?: Array<{ filename: string; content: Buffer }>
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

/**
 * Sends the order invoice PDF via Resend with isolated error handling.
 * Never throws uncaught errors and never logs RESEND_API_KEY.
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
  const paymentSection = input.paymentSimulationUrl
    ? `<p style="margin:12px 0 0;"><a href="${escapeHtml(input.paymentSimulationUrl)}" style="color:#4A5A35;font-weight:600;">Buka Simulasi Pembayaran QR (Demo)</a></p>`
    : ""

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
      attachments: [
        {
          filename: `Nota-${input.orderCode}.pdf`,
          content: input.invoicePdfBuffer,
        },
      ],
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
