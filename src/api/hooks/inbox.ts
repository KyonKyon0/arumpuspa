import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiClient } from "../client"
import type { ChatIntakeRequest, ChatIntakeResponse, OrderDTO } from "../types"

export function useIncomingOrders() {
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

export function useChatIntake() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ChatIntakeRequest) =>
      apiClient.post<ChatIntakeResponse>("/webhooks/chat-intake", payload, {
        timeoutMs: 30_000,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["orders"] })
    },
  })
}
