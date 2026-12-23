import { composeRestockSummary } from "../agent/composer"
import type { GroqAgentClient } from "../agent/groqClient"
import { createImageKitService, type ImageKitService } from "./imagekit"
import {
  sendInvoiceEmail,
  type ResendEmailSender,
  type SendInvoiceEmailResult,
} from "./mailer"
import { generateInvoicePdf, type InvoicePdfInput } from "./pdfInvoice"

export interface LowStockSummaryItem {
  name: string
  remainingQty: number
  minStock: number
  unit: string
}

export interface PostApprovalFulfillmentInput {
  storeSlug: string
  orderCode: string
  invoice: InvoicePdfInput
  customerEmail?: string | null
  lowStockItems?: LowStockSummaryItem[]
}

export interface PostApprovalFulfillmentResult {
  pdfBuffer: Buffer
  invoicePdfUrl: string | null
  imageKitErrorCode?: string
  emailStatus: SendInvoiceEmailResult["status"]
  emailMessageId?: string
  emailError?: string
  restockSummary?: string
}

export interface PostApprovalDeps {
  imageKit?: ImageKitService
  resendClient?: ResendEmailSender
  groqClient?: GroqAgentClient
  pdfGenerator?: (input: InvoicePdfInput) => Promise<Buffer>
  emailSender?: typeof sendInvoiceEmail
}

/**
 * Executes isolated post-approval side effects AFTER the atomic DB commit has
 * already set the order to `CONFIRMED`:
 * 1. Generates Nota PDF Buffer (`pdfInvoice.ts`).
 * 2. Uploads PDF to ImageKit CDN (`imagekit.ts`); failures fall back to server stream.
 * 3. Sends email via Oscar's Resend mailer (`mailer.ts`); failures keep order `CONFIRMED`.
 * 4. Optionally drafts Stage 3 restock summary when materials hit `<= min_stock`.
 */
export async function runPostApprovalFulfillment(
  input: PostApprovalFulfillmentInput,
  deps?: PostApprovalDeps
): Promise<PostApprovalFulfillmentResult> {
  const generatePdf = deps?.pdfGenerator ?? generateInvoicePdf
  const pdfBuffer = await generatePdf(input.invoice)

  const imageKit = deps?.imageKit ?? createImageKitService()
  const uploadRes = await imageKit.uploadInvoicePdf({
    storeSlug: input.storeSlug,
    orderCode: input.orderCode,
    pdfBuffer,
  })
  const invoicePdfUrl = uploadRes.ok ? uploadRes.url : null

  const emailSender = deps?.emailSender ?? sendInvoiceEmail
  const emailRes = await emailSender(
    {
      to: input.customerEmail ?? input.invoice.customerEmail,
      customerName: input.invoice.customerName,
      storeName: input.invoice.storeName,
      orderCode: input.orderCode,
      totalPrice: input.invoice.totalPrice,
      pickupDatetime: input.invoice.pickupDatetime,
      invoicePdfBuffer: pdfBuffer,
      invoicePdfUrl,
      paymentSimulationUrl: input.invoice.paymentSimulationUrl,
    },
    deps?.resendClient
  )

  let restockSummary: string | undefined
  if (input.lowStockItems && input.lowStockItems.length > 0) {
    if (deps?.groqClient) {
      restockSummary = await composeRestockSummary({
        orderCode: input.orderCode,
        lowStockItems: input.lowStockItems,
        client: deps.groqClient,
      })
    } else {
      const list = input.lowStockItems
        .map((i) => `${i.name} (sisa ${i.remainingQty} ${i.unit}, min ${i.minStock})`)
        .join(", ")
      restockSummary = `Stok menipis setelah pesanan ${input.orderCode}: ${list}. Disarankan segera restock agar slot berikutnya aman.`
    }
  }

  return {
    pdfBuffer,
    invoicePdfUrl,
    ...(!uploadRes.ok ? { imageKitErrorCode: uploadRes.errorCode } : {}),
    emailStatus: emailRes.status,
    ...(emailRes.messageId ? { emailMessageId: emailRes.messageId } : {}),
    ...(emailRes.error ? { emailError: emailRes.error } : {}),
    ...(restockSummary ? { restockSummary } : {}),
  }
}
