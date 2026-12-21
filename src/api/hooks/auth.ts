import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiClient, ApiClientError, getAuthToken, setAuthToken } from "../client"
import type { AuthMeResponse, AuthSessionResponse } from "../types"

export const AUTH_QUERY_KEY = ["auth", "me"] as const

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterStoreInput {
  storeName: string
  slug: string
  ownerName: string
  email: string
  password: string
}

export function useAuthSession() {
  const hasToken = Boolean(getAuthToken())

  return useQuery<AuthMeResponse, ApiClientError>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: () => apiClient.get<AuthMeResponse>("/auth/me"),
    enabled: hasToken,
    retry: false,
    staleTime: 60_000,
  })
}

export function useDemoLogin() {
  const queryClient = useQueryClient()

  return useMutation<AuthSessionResponse, ApiClientError, void>({
    mutationFn: () => apiClient.post<AuthSessionResponse>("/auth/demo", undefined, { skipAuth: true }),
    onSuccess: (data) => {
      setAuthToken(data.token)
      queryClient.setQueryData<AuthMeResponse>(AUTH_QUERY_KEY, {
        user: data.user,
        store: data.store,
      })
    },
  })
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation<AuthSessionResponse, ApiClientError, LoginInput>({
    mutationFn: (input) => apiClient.post<AuthSessionResponse>("/auth/login", input, { skipAuth: true }),
    onSuccess: (data) => {
      setAuthToken(data.token)
      queryClient.setQueryData<AuthMeResponse>(AUTH_QUERY_KEY, {
        user: data.user,
        store: data.store,
      })
    },
  })
}

export function useRegisterStore() {
  const queryClient = useQueryClient()

  return useMutation<AuthSessionResponse, ApiClientError, RegisterStoreInput>({
    mutationFn: (input) =>
      apiClient.post<AuthSessionResponse>("/auth/register", input, { skipAuth: true }),
    onSuccess: (data) => {
      setAuthToken(data.token)
      queryClient.setQueryData<AuthMeResponse>(AUTH_QUERY_KEY, {
        user: data.user,
        store: data.store,
      })
    },
  })
}

export function useResetDemo() {
  const queryClient = useQueryClient()

  return useMutation<{ ok: true; resetAt: string }, ApiClientError, void>({
    mutationFn: () => apiClient.post<{ ok: true; resetAt: string }>("/demo/reset"),
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()

  return () => {
    setAuthToken(null)
    queryClient.clear()
  }
}
