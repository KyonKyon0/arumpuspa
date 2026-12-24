import { useMutation } from "@tanstack/react-query"
import { ApiClientError, getAuthToken, isMockMode } from "../client"
import type { ApiErrorBody } from "../types"

export interface UploadCatalogImageResult {
  ok: true
  url: string
  fileId: string
  filePath: string
  name: string
  size: number
}

/**
 * Uploads a catalog photo (`JPG` / `PNG` / `WebP`, max 5 MB) to ImageKit via
 * `POST /api/uploads/catalog-image` using the verified seller Bearer JWT.
 * Falls back to a local object URL preview when `VITE_USE_MOCKS=true`.
 */
export function useUploadCatalogImage() {
  return useMutation<UploadCatalogImageResult, Error, File>({
    mutationFn: async (file: File) => {
      if (isMockMode()) {
        return {
          ok: true,
          url: URL.createObjectURL(file),
          fileId: `mock_${Date.now()}`,
          filePath: `/mock/${file.name}`,
          name: file.name,
          size: file.size,
        }
      }

      const token = getAuthToken()
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/uploads/catalog-image", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      })

      const data = (await response.json().catch(() => null)) as
        | UploadCatalogImageResult
        | ApiErrorBody
        | null

      if (!response.ok || !data || !data.ok) {
        const errBody = data as ApiErrorBody | null
        throw new ApiClientError(
          errBody?.error?.code ?? "UPLOAD_FAILED",
          errBody?.error?.message ?? "Gagal mengunggah foto ke cloud. Coba lagi.",
          response.status
        )
      }

      return data
    },
  })
}
