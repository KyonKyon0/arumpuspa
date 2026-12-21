import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiClient, ApiClientError } from "../client"
import type {
  PublicOrderRequest,
  PublicOrderResponse,
  PublicStoreResponse,
} from "../types"

export function publicStoreQueryKey(slug: string) {
  return ["public-store", slug] as const
}

export function usePublicStore(slug: string | undefined) {
  const safeSlug = (slug ?? "").trim().toLowerCase()

  return useQuery<PublicStoreResponse, ApiClientError>({
    queryKey: publicStoreQueryKey(safeSlug),
    queryFn: () =>
      apiClient.get<PublicStoreResponse>(`/public/stores/${encodeURIComponent(safeSlug)}`, {
        skipAuth: true,
      }),
    enabled: Boolean(safeSlug),
    retry: (failureCount, error) => error.status !== 404 && failureCount < 1,
    staleTime: 60_000,
  })
}

export function useCreatePublicOrder(slug: string) {
  const queryClient = useQueryClient()
  const safeSlug = slug.trim().toLowerCase()

  return useMutation<PublicOrderResponse, ApiClientError, PublicOrderRequest>({
    mutationFn: (input) =>
      apiClient.post<PublicOrderResponse>(
        `/public/stores/${encodeURIComponent(safeSlug)}/orders`,
        input,
        { skipAuth: true }
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["orders"] })
    },
  })
}
