import type { ApiErrorBody } from "./types"

const TOKEN_STORAGE_KEY = "arumpuspa_session_token"
const DEFAULT_TIMEOUT_MS = 15_000

export class ApiClientError extends Error {
  readonly code: string
  readonly status: number
  readonly details?: unknown

  constructor(code: string, message: string, status: number, details?: unknown) {
    super(message)
    this.name = "ApiClientError"
    this.code = code
    this.status = status
    this.details = details
  }
}

export function isMockMode(): boolean {
  return import.meta.env.VITE_USE_MOCKS === "true"
}

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage access errors in restricted browsers.
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null) return false
  const record = value as Record<string, unknown>
  if (record.ok !== false || typeof record.error !== "object" || record.error === null) {
    return false
  }
  const err = record.error as Record<string, unknown>
  return typeof err.code === "string" && typeof err.message === "string"
}

const HTTP_FALLBACK_MESSAGES: Record<number, string> = {
  400: "Permintaan tidak valid. Periksa kembali isian Anda.",
  401: "Sesi Anda berakhir. Silakan masuk kembali.",
  403: "Anda tidak memiliki akses untuk tindakan ini.",
  404: "Data tidak ditemukan atau tidak tersedia untuk toko ini.",
  409: "Tindakan belum dapat diproses karena konflik status atau harga item belum lengkap.",
  429: "Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.",
  502: "Layanan AI sedang sibuk atau tidak merespons. Silakan coba lagi.",
  503: "Layanan sedang tidak tersedia sementara. Silakan coba lagi sebentar.",
  504: "Waktu tunggu server habis. Silakan coba lagi.",
}

function resolveHttpFallbackMessage(status: number): string {
  return (
    HTTP_FALLBACK_MESSAGES[status] ??
    "Terjadi kendala saat menghubungi server. Silakan coba lagi."
  )
}

function handleUnauthorizedRedirect(path: string, skipAuth?: boolean): void {
  if (skipAuth) return
  const cleanPath = path.split("?")[0]
  if (cleanPath.startsWith("/auth/") || cleanPath.startsWith("/public/")) return

  setAuthToken(null)
  const { pathname, search } = window.location
  // Redirect only from protected admin routes so public buyers are never kicked to login.
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const next = encodeURIComponent(`${pathname}${search}`)
    window.location.replace(`/admin/login?next=${next}`)
  }
}

function buildUrl(path: string): string {
  const base = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(/\/$/, "")
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  return `${base}${normalizedPath}`
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"
  body?: unknown
  timeoutMs?: number
  skipAuth?: boolean
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const method = options.method ?? "GET"

  if (isMockMode()) {
    const { handleMockRequest, MockNotFoundError } = await import("./mocks")
    try {
      return await handleMockRequest<T>(method, path, options.body)
    } catch (error) {
      if (error instanceof MockNotFoundError) {
        throw new ApiClientError(error.code, error.message, error.status)
      }
      throw new ApiClientError("MOCK_ERROR", "Gagal memproses data simulasi.", 500)
    }
  }

  const controller = new AbortController()
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  )

  const headers: Record<string, string> = {
    Accept: "application/json",
  }
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json"
  }
  if (!options.skipAuth) {
    const token = getAuthToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  try {
    const response = await fetch(buildUrl(path), {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    })

    const rawText = await response.text()
    let parsed: unknown = null
    if (rawText) {
      try {
        parsed = JSON.parse(rawText)
      } catch {
        parsed = null
      }
    }

    if (!response.ok) {
      if (response.status === 401) {
        handleUnauthorizedRedirect(path, options.skipAuth)
      }
      if (isApiErrorBody(parsed)) {
        throw new ApiClientError(
          parsed.error.code,
          parsed.error.message,
          response.status,
          parsed.error.details
        )
      }
      throw new ApiClientError(
        `HTTP_${response.status}`,
        resolveHttpFallbackMessage(response.status),
        response.status
      )
    }

    return parsed as T
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiClientError(
        "REQUEST_TIMEOUT",
        "Permintaan terlalu lama. Periksa koneksi Anda lalu coba lagi.",
        408
      )
    }
    throw new ApiClientError(
      "NETWORK_ERROR",
      "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.",
      0
    )
  } finally {
    window.clearTimeout(timeoutId)
  }
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
}
