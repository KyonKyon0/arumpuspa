import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiClient, ApiClientError, getAuthToken, isMockMode } from "../client"
import type { EmailStatus, LedgerSummaryResponse, OrderDTO } from "../types"

export interface LedgerDateRange {
  from?: string
  to?: string
}

export interface ResendEmailResponse {
  orderId: string
  emailStatus: EmailStatus
}

function buildLedgerPath(range?: LedgerDateRange): string {
  const params = new URLSearchParams()
  if (range?.from) params.set("from", range.from)
  if (range?.to) params.set("to", range.to)
  const qs = params.toString()
  return qs ? `/ledger/summary?${qs}` : "/ledger/summary"
}

/**
 * Fetch deterministic ledger totals, entries, and production slot usage for the active store.
 */
export function useLedgerSummary(range?: LedgerDateRange) {
  return useQuery<LedgerSummaryResponse, ApiClientError>({
    queryKey: ["ledger", "summary", range?.from ?? "", range?.to ?? ""],
    queryFn: () => apiClient.get<LedgerSummaryResponse>(buildLedgerPath(range)),
    staleTime: 15_000,
  })
}

/**
 * Fetch orders so ledger revenue entries can display order codes, payment status, and email actions.
 */
export function useLedgerOrders() {
  return useQuery<{ orders: OrderDTO[] }, ApiClientError>({
    queryKey: ["orders", "ledger-map"],
    queryFn: () => apiClient.get<{ orders: OrderDTO[] }>("/orders"),
    staleTime: 15_000,
  })
}

/**
 * Trigger an email retry for a confirmed order whose prior Nota PDF delivery failed.
 * Invalidates both ledger and orders queries so status badges stay synchronized.
 */
export function useResendOrderEmail() {
  const queryClient = useQueryClient()
  return useMutation<ResendEmailResponse, ApiClientError, string>({
    mutationFn: (orderId) =>
      apiClient.post<ResendEmailResponse>(`/orders/${encodeURIComponent(orderId)}/resend-email`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["ledger"] }),
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
      ])
    },
  })
}

/**
 * Download an order's Nota PDF via same-origin Bearer auth without leaking JWTs in query strings.
 * Uses `?stream=1` so the server streams PDF bytes directly without cross-origin CDN redirect/CORS issues.
 * Throws a friendly ApiClientError in mock mode or when the PDF stream fails.
 */
export async function downloadOrderInvoicePdf(
  orderId: string,
  fileLabel?: string
): Promise<void> {
  if (isMockMode()) {
    throw new ApiClientError(
      "MOCK_PDF_UNAVAILABLE",
      "Unduh Nota PDF asli akan aktif setelah backend produksi terhubung.",
      501
    )
  }

  const base = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(/\/$/, "")
  const token = getAuthToken()
  const headers: Record<string, string> = {}
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(
    `${base}/orders/${encodeURIComponent(orderId)}/invoice.pdf?stream=1`,
    {
      method: "GET",
      headers,
    }
  )
  if (!response.ok) {
    throw new ApiClientError(
      `PDF_${response.status}`,
      "Nota PDF belum tersedia atau gagal diunduh. Silakan coba lagi.",
      response.status
    )
  }

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `Nota-${fileLabel ?? orderId}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000)
}
