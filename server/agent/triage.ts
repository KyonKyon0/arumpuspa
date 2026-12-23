import { z } from "zod"
import type { AgentStepLog, AgentTelemetry, TriageResult } from "./contracts"
import type { GroqAgentClient } from "./groqClient"

export const TriageOutputSchema = z.object({
  classification: z.enum(["ORDER_REQUEST", "FAQ_GREETING"]),
  confidence: z.number().finite().min(0).max(1),
  detectedIntent: z.string().trim().min(1).max(80),
  reason: z.string().trim().min(1).max(300),
  isUrgent: z.boolean().optional(),
})

const TRIAGE_SYSTEM_PROMPT = `Kamu adalah Stage 1 Triage untuk asisten operasional toko buket bunga Arumpuspa.
Tugasmu hanya mengklasifikasikan pesan pembeli ke salah satu kategori:
- "ORDER_REQUEST": pembeli ingin memesan, menanyakan harga untuk pesanan spesifik, menyebut bunga/budget/warna wrapping/tanggal ambil, atau meminta buket custom.
- "FAQ_GREETING": hanya sapaan, terima kasih, atau pertanyaan umum toko (jam buka, lokasi, cara bayar umum, daftar layanan) tanpa permintaan pesanan spesifik.

Aturan keras:
- Jangan pernah menghitung harga, stok, HPP, atau estimasi modal.
- Kembalikan HANYA objek JSON valid dengan field:
  {
    "classification": "ORDER_REQUEST" | "FAQ_GREETING",
    "confidence": number (0 sampai 1),
    "detectedIntent": string singkat Bahasa Indonesia (mis. "pesan_custom_budget", "pesan_non_katalog", "tanya_jam_buka", "sapaan"),
    "reason": string 1 kalimat singkat Bahasa Indonesia,
    "isUrgent": boolean
  }`

export interface TriageRunResult {
  result: TriageResult
  stepLog: AgentStepLog
  telemetry: AgentTelemetry
}

/**
 * Runs Stage 1 intent classification (`ORDER_REQUEST` vs `FAQ_GREETING`) via the
 * fast triage model (`GROQ_MODEL_TRIAGE`) with Zod validation and step logging.
 *
 * @param rawMessage - Buyer message (DM/WA paste, simulator preset, or public form text)
 * @param client - Configured Groq agent client (injectable for unit tests)
 * @returns Validated triage classification, UI reasoning log step, and telemetry
 */
export async function runTriage(
  rawMessage: string,
  client: GroqAgentClient
): Promise<TriageRunResult> {
  const { data, telemetry } = await client.completeJson({
    stage: "triage",
    messages: [
      { role: "system", content: TRIAGE_SYSTEM_PROMPT },
      { role: "user", content: rawMessage.trim() },
    ],
    schema: TriageOutputSchema,
    temperature: 0,
    maxTokens: 250,
  })

  const stepLog: AgentStepLog = {
    id: `triage-${Date.now()}`,
    stage: "triage",
    title:
      data.classification === "ORDER_REQUEST"
        ? "Triage: Permintaan pesanan terdeteksi"
        : "Triage: Sapaan / pertanyaan umum (FAQ)",
    status: telemetry.usedFallback ? "WARNING" : "DONE",
    model: telemetry.model,
    usedFallback: telemetry.usedFallback,
    durationMs: telemetry.durationMs,
    summary: `${data.classification} (${Math.round(data.confidence * 100)}%) · ${data.reason}`,
    details: {
      detectedIntent: data.detectedIntent,
      confidence: data.confidence,
      isUrgent: data.isUrgent ?? false,
      ...(telemetry.primaryErrorCode ? { primaryErrorCode: telemetry.primaryErrorCode } : {}),
    },
    timestamp: new Date().toISOString(),
  }

  return { result: data, stepLog, telemetry }
}
