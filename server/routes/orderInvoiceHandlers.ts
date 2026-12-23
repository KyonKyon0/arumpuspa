import type { Context } from "hono"
import { ResendEmailSchema } from "../../shared/schemas"
import { sendInvoiceEmail, type ResendEmailSender } from "../services/mailer"
import { generateInvoicePdf } from "../services/pdfInvoice"
import type { OrdersStorePort } from "./orders"

/**
 * Handles `GET /api/orders/:id/invoice.pdf`.
 * Redirects to ImageKit CDN when available; otherwise streams a freshly
 * generated PDFKit buffer so download never breaks if ImageKit fails.
 */
export async function handleGetOrderInvoicePdf(
  c: Context,
  storeId: string,
  orderId: string,
  store: OrdersStorePort
): Promise<Response> {
  const detail = await store.getOrderDetail(storeId, orderId)
  if (!detail) {
    return c.json(
      { ok: false, error: { code: "ORDER_NOT_FOUND", message: "Pesanan tidak ditemukan." } },
      404
    )
  }

  const cdnUrl =
    typeof detail.order.invoicePdfUrl === "string"
      ? detail.order.invoicePdfUrl
      : null
  if (cdnUrl && c.req.query("stream") !== "1") {
    return c.redirect(cdnUrl, 302)
  }

  const invoiceInput = store.getInvoiceInput
    ? await store.getInvoiceInput(storeId, orderId)
    : null
  if (!invoiceInput) {
    return c.json(
      { ok: false, error: { code: "INVOICE_NOT_AVAILABLE", message: "Nota PDF belum tersedia." } },
      404
    )
  }

  const pdfBuffer = await generateInvoicePdf(invoiceInput)
  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Nota-${detail.order.orderCode}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  })
}

/**
 * Handles `POST /api/orders/:id/resend-email`.
 * Tolerates empty bodies, isolates Resend errors, and persists updated
 * `email_status` without ever rolling back a confirmed order.
 */
export async function handleResendOrderEmail(
  c: Context,
  storeId: string,
  orderId: string,
  store: OrdersStorePort,
  resendClient?: ResendEmailSender
): Promise<Response> {
  const rawText = await c.req.text()
  let parsedBody: unknown = {}
  if (rawText.trim()) {
    try {
      parsedBody = JSON.parse(rawText)
    } catch {
      return c.json(
        { ok: false, error: { code: "INVALID_JSON", message: "Format JSON tidak valid." } },
        400
      )
    }
  }

  const validation = ResendEmailSchema.safeParse(parsedBody)
  if (!validation.success) {
    return c.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Alamat email tidak valid.",
          details: validation.error.flatten().fieldErrors,
        },
      },
      400
    )
  }

  const detail = await store.getOrderDetail(storeId, orderId)
  if (!detail) {
    return c.json(
      { ok: false, error: { code: "ORDER_NOT_FOUND", message: "Pesanan tidak ditemukan." } },
      404
    )
  }

  const invoiceInput = store.getInvoiceInput
    ? await store.getInvoiceInput(storeId, orderId)
    : null
  if (!invoiceInput) {
    return c.json(
      { ok: false, error: { code: "INVOICE_NOT_AVAILABLE", message: "Data nota belum tersedia." } },
      404
    )
  }

  const targetEmail = validation.data.customerEmail ?? invoiceInput.customerEmail
  const pdfBuffer = await generateInvoicePdf({ ...invoiceInput, customerEmail: targetEmail })
  const cdnUrl =
    typeof detail.order.invoicePdfUrl === "string"
      ? detail.order.invoicePdfUrl
      : null

  const mailRes = await sendInvoiceEmail(
    {
      to: targetEmail,
      customerName: invoiceInput.customerName,
      storeName: invoiceInput.storeName,
      orderCode: detail.order.orderCode,
      totalPrice: invoiceInput.totalPrice,
      pickupDatetime: invoiceInput.pickupDatetime,
      invoicePdfBuffer: pdfBuffer,
      invoicePdfUrl: cdnUrl,
      paymentSimulationUrl: invoiceInput.paymentSimulationUrl,
    },
    resendClient
  )

  if (store.updateEmailStatus) {
    await store.updateEmailStatus(storeId, orderId, mailRes.status, targetEmail ?? undefined)
  }

  return c.json({
    emailStatus: mailRes.status,
    ...(mailRes.error ? { error: mailRes.error } : {}),
  })
}
