import { z } from "zod"
import type {
  AgentStepLog,
  AgentWarning,
  DomainEvaluationResult,
} from "./contracts"
import type { GroqAgentClient } from "./groqClient"

const ReplyDraftSchema = z.object({
  reply: z.string().trim().min(5).max(1500),
})

const BUYER_FACING_WARNING_CODES = new Set([
  "NON_CATALOG_LOCK",
  "UNKNOWN_CATALOG_ITEM",
  "INSUFFICIENT_STOCK",
  "MIN_CUSTOM_FLOWERS",
  "SLOT_CAPACITY_TIGHT",
  "BUDGET_EXCEEDED",
])

const COMPOSER_SYSTEM_PROMPT = `Kamu menyusun draf balasan DM Instagram/WhatsApp Bahasa Indonesia untuk toko buket bunga Arumpuspa.
Gaya penulisan:
- Ramah, singkat, jelas, seperti admin toko bunga sungguhan (maksimal 2 paragraf pendek).
- Jangan gunakan emoji berlebihan atau kalimat klise AI.
- Gunakan HANYA angka harga/stok/peringatan yang diberikan di input JSON. Jangan menghitung atau mengarang angka baru.
- Jangan membocorkan data internal toko (batas minimum stok, sisa lembar bahan internal, HPP, atau margin).
- Jangan menjanjikan pesanan sudah terkunci karena penjual masih perlu meninjau sebelum konfirmasi.
Kembalikan HANYA JSON valid: { "reply": "..." }`

const RESTOCK_SYSTEM_PROMPT = `Kamu menyusun ringkasan 1-2 kalimat Bahasa Indonesia untuk draf restock bahan baku toko buket bunga Arumpuspa.
- Sebutkan nama bahan dan jumlah yang menipis sesuai input JSON.
- Gunakan nada operasional yang jelas dan ringkas. Jangan mengarang angka baru.
Kembalikan HANYA JSON valid: { "reply": "..." }`

function formatRp(value: number): string {
  return `Rp${Math.round(value).toLocaleString("id-ID")}`
}

export interface ComposeResult {
  reply: string
  stepLog: AgentStepLog
}

/**
 * Stage 3 composer for FAQ/greeting messages. Falls back to a concise static
 * Bahasa Indonesia template if Groq fails so triage replies never break.
 */
export async function composeFaqReply(params: {
  storeName: string
  rawMessage: string
  detectedIntent: string
  client: GroqAgentClient
}): Promise<ComposeResult> {
  const startedAt = Date.now()
  try {
    const res = await params.client.completeJson({
      stage: "composer",
      messages: [
        { role: "system", content: COMPOSER_SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            type: "FAQ_GREETING",
            storeName: params.storeName,
            detectedIntent: params.detectedIntent,
            buyerMessage: params.rawMessage,
            note: "Jawab sopan dan tawarkan untuk membantu jika ingin memesan buket paket, satuan, atau custom budget.",
          }),
        },
      ],
      schema: ReplyDraftSchema,
      temperature: 0.3,
      maxTokens: 300,
    })

    return {
      reply: res.data.reply,
      stepLog: {
        stage: "COMPOSER",
        model: res.telemetry.model,
        input: { type: "FAQ_GREETING", detectedIntent: params.detectedIntent },
        output: { draftReady: true, usedFallback: res.telemetry.usedFallback },
        durationMs: res.telemetry.durationMs,
        status: res.telemetry.usedFallback ? "WARNING" : "DONE",
      },
    }
  } catch {
    return {
      reply: `Halo Kak! Terima kasih sudah menghubungi ${params.storeName}. Silakan beri tahu jenis buket, warna wrapping, atau batas budget serta tanggal ambil yang diinginkan agar kami bantu cek ketersediaannya.`,
      stepLog: {
        stage: "COMPOSER",
        model: "deterministic-fallback",
        input: { type: "FAQ_GREETING" },
        output: { draftReady: true, fallbackUsed: true },
        durationMs: Date.now() - startedAt,
        status: "WARNING",
      },
    }
  }
}

/**
 * Stage 3 composer for order review replies. Every monetary figure in the
 * prompt and fallback comes strictly from `DomainEvaluationResult`.
 */
export async function composeOrderReply(params: {
  storeName: string
  customerName: string
  wrappingColor?: string
  evaluation: DomainEvaluationResult | null
  warnings: AgentWarning[]
  client: GroqAgentClient
}): Promise<ComposeResult> {
  const { storeName, customerName, wrappingColor, evaluation, warnings, client } = params
  const startedAt = Date.now()

  const fallbackReply = evaluation?.hasNonCatalogLock
    ? `Halo Kak ${customerName}, permintaan buketnya sudah kami terima di ${storeName}. Karena ada bunga di luar katalog, penjual sedang mengecek harga dan estimasi pengerjaannya terlebih dahulu sebelum mengonfirmasi ya.`
    : `Halo Kak ${customerName}, permintaan buketnya sudah masuk di ${storeName} dengan estimasi total ${formatRp(evaluation?.totalPrice ?? 0)}${wrappingColor ? ` (wrapping ${wrappingColor})` : ""}. Kami tinjau sebentar ya sebelum konfirmasi akhir.`

  const buyerFacingWarnings = warnings
    .filter((w) => BUYER_FACING_WARNING_CODES.has(w.code))
    .map((w) => w.message)

  try {
    const res = await client.completeJson({
      stage: "composer",
      messages: [
        { role: "system", content: COMPOSER_SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            type: "ORDER_PENDING_REVIEW",
            storeName,
            customerName,
            wrappingColor: wrappingColor ?? null,
            hasNonCatalogLock: evaluation?.hasNonCatalogLock ?? false,
            estimatedTotalPriceFormatted: evaluation?.hasNonCatalogLock
              ? "menunggu penetapan harga penjual"
              : formatRp(evaluation?.totalPrice ?? 0),
            wrappingSheetsNeeded: evaluation?.wrappingSheetsNeeded ?? null,
            buyerFacingNotes: buyerFacingWarnings,
          }),
        },
      ],
      schema: ReplyDraftSchema,
      temperature: 0.3,
      maxTokens: 350,
    })

    return {
      reply: res.data.reply,
      stepLog: {
        stage: "COMPOSER",
        model: res.telemetry.model,
        input: { type: "ORDER_PENDING_REVIEW", hasNonCatalogLock: evaluation?.hasNonCatalogLock ?? false },
        output: { draftReady: true, usedFallback: res.telemetry.usedFallback },
        durationMs: res.telemetry.durationMs,
        status: res.telemetry.usedFallback ? "WARNING" : "DONE",
      },
    }
  } catch {
    return {
      reply: fallbackReply,
      stepLog: {
        stage: "COMPOSER",
        model: "deterministic-fallback",
        input: { type: "ORDER_PENDING_REVIEW" },
        output: { draftReady: true, fallbackUsed: true },
        durationMs: Date.now() - startedAt,
        status: "WARNING",
      },
    }
  }
}

/**
 * Stage 3 helper to summarize why a proactive restock draft was opened after
 * an order approval drops materials to or below `min_stock`.
 */
export async function composeRestockSummary(params: {
  orderCode: string
  lowStockItems: Array<{ name: string; remainingQty: number; minStock: number; unit: string }>
  client: GroqAgentClient
}): Promise<string> {
  const listText = params.lowStockItems
    .map((item) => `${item.name} (sisa ${item.remainingQty} ${item.unit}, min ${item.minStock})`)
    .join(", ")
  const fallback = `Stok menipis setelah pesanan ${params.orderCode}: ${listText}. Disarankan segera restock agar slot berikutnya aman.`

  try {
    const res = await params.client.completeJson({
      stage: "composer",
      messages: [
        { role: "system", content: RESTOCK_SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            orderCode: params.orderCode,
            lowStockItems: params.lowStockItems,
          }),
        },
      ],
      schema: ReplyDraftSchema,
      temperature: 0.2,
      maxTokens: 200,
    })
    return res.data.reply
  } catch {
    return fallback
  }
}
