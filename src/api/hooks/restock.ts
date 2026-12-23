import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiClient } from "../client"
import type { RestockDraftDTO } from "../types"

export interface ApproveRestockPayload {
  items: Array<{
    materialId: string
    qtyToBuy: number
    unitCost: number
  }>
}

export function useRestockDrafts() {
  return useQuery<{ drafts: RestockDraftDTO[] }>({
    queryKey: ["restock-drafts"],
    queryFn: () => apiClient.get<{ drafts: RestockDraftDTO[] }>("/restock-drafts"),
    staleTime: 15_000,
  })
}

export function useApproveRestockDraft() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ApproveRestockPayload }) =>
      apiClient.post<{ draft: RestockDraftDTO }>(
        `/restock-drafts/${id}/approve`,
        payload
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["restock-drafts"] })
      void queryClient.invalidateQueries({ queryKey: ["materials"] })
      void queryClient.invalidateQueries({ queryKey: ["ledger"] })
    },
  })
}

export function useRejectRestockDraft() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<{ draft: RestockDraftDTO }>(`/restock-drafts/${id}/reject`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["restock-drafts"] })
    },
  })
}
