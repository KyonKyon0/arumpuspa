import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiClient, type ApiClientError } from "../client"
import type {
  ConfirmPaymentResponse,
  PublicPaymentDetailResponse,
} from "../types"

export function buildSimulatedPaymentPath(orderCode: string, token?: string): string {
  const safeCode = encodeURIComponent(orderCode)
  const safeToken = encodeURIComponent(token ?? `demo-${orderCode}`)
  return `/bayar/${safeCode}?token=${safeToken}`
}

export function usePublicPaymentDetail(orderCode: string, token: string) {
  return useQuery<PublicPaymentDetailResponse, ApiClientError>({
    queryKey: ["public-payment", orderCode, token],
    queryFn: () =>
      apiClient.get<PublicPaymentDetailResponse>(
        `/public/orders/${encodeURIComponent(orderCode)}/payment?token=${encodeURIComponent(token)}`,
        { skipAuth: true }
      ),
    enabled: Boolean(orderCode.trim() && token.trim()),
    retry: false,
  })
}

export function useConfirmSimulatedPayment(orderCode: string) {
  const queryClient = useQueryClient()

  return useMutation<ConfirmPaymentResponse, ApiClientError, { token: string }>({
    mutationFn: ({ token }) =>
      apiClient.post<ConfirmPaymentResponse>(
        `/public/orders/${encodeURIComponent(orderCode)}/confirm-payment`,
        { token },
        { skipAuth: true }
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["public-payment", orderCode] })
      void queryClient.invalidateQueries({ queryKey: ["orders"] })
      void queryClient.invalidateQueries({ queryKey: ["ledger"] })
    },
  })
}
