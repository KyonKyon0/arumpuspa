import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiClient } from "../client"
import type {
  ApproveOrderRequest,
  ApproveOrderResponse,
  OrderDetailResponse,
  OrderDTO,
  RejectOrderRequest,
} from "../types"

export function useApprovalOrders() {
  return useQuery<{ orders: OrderDTO[] }>({
    queryKey: ["orders", "all"],
    queryFn: () => apiClient.get<{ orders: OrderDTO[] }>("/orders"),
    staleTime: 10_000,
    refetchInterval: (query) => {
      const list = query.state.data?.orders ?? []
      return list.some((o) => o.status === "ANALYZING") ? 3_000 : false
    },
  })
}

export function useOrderDetail(orderId: string | null) {
  return useQuery<OrderDetailResponse>({
    queryKey: ["orders", "detail", orderId],
    queryFn: () => apiClient.get<OrderDetailResponse>(`/orders/${orderId}`),
    enabled: Boolean(orderId),
    staleTime: 10_000,
    refetchInterval: (query) =>
      query.state.data?.order.status === "ANALYZING" ? 3_000 : false,
  })
}

export function useApproveOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ApproveOrderRequest }) =>
      apiClient.post<ApproveOrderResponse>(`/orders/${id}/approve`, payload, {
        timeoutMs: 30_000,
      }),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["orders"] })
      void queryClient.invalidateQueries({ queryKey: ["orders", "detail", variables.id] })
      void queryClient.invalidateQueries({ queryKey: ["materials"] })
      void queryClient.invalidateQueries({ queryKey: ["ledger"] })
      void queryClient.invalidateQueries({ queryKey: ["restock-drafts"] })
    },
  })
}

export function useRejectOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: RejectOrderRequest }) =>
      apiClient.post<{ order: OrderDTO }>(`/orders/${id}/reject`, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["orders"] })
      void queryClient.invalidateQueries({ queryKey: ["orders", "detail", variables.id] })
    },
  })
}
