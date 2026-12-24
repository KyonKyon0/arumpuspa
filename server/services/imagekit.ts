import ImageKit, { toFile } from "@imagekit/nodejs"
import type { FileUploadParams, FileUploadResponse } from "@imagekit/nodejs/resources/files/files"
import { getEnv } from "../env"

const DEFAULT_TIMEOUT_MS = 15_000
const DEFAULT_INVOICE_FOLDER = "/arumpuspa-media/invoices"

export interface ImageKitUploadTransport {
  upload(params: FileUploadParams, timeoutMs: number): Promise<FileUploadResponse>
}

export interface ImageKitServiceConfig {
  privateKey?: string
  urlEndpoint?: string
  timeoutMs?: number
  transport?: ImageKitUploadTransport
}

export interface UploadBufferInput {
  buffer: Buffer
  fileName: string
  folder?: string
  contentType?: string
  tags?: string[]
  useUniqueFileName?: boolean
}

export type ImageKitUploadErrorStatus = "MISSING_CONFIG" | "FAILED"

export type ImageKitUploadResult =
  | {
      ok: true
      url: string
      fileId: string
      filePath: string
      name: string
      size: number
    }
  | {
      ok: false
      status: ImageKitUploadErrorStatus
      errorCode: string
      message: string
    }

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
  return cleaned || "file.bin"
}

function sanitizeFolder(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  const trimmed = raw.trim().replace(/[^a-zA-Z0-9/_-]/g, "")
  if (!trimmed) return undefined
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`
}

function sanitizeTags(tags: string[] | undefined): string[] | undefined {
  if (!tags || tags.length === 0) return undefined
  const cleaned = tags.map((t) => t.replace(/%/g, "").trim()).filter(Boolean)
  return cleaned.length > 0 ? cleaned : undefined
}

function createDefaultTransport(privateKey: string): ImageKitUploadTransport {
  const client = new ImageKit({ privateKey })
  return {
    upload(params, timeoutMs) {
      return client.files.upload(params, { timeout: timeoutMs })
    },
  }
}

function classifyUploadError(error: unknown): { errorCode: string; message: string } {
  const errObj = error as { status?: unknown; name?: unknown; message?: unknown } | null
  const status = typeof errObj?.status === "number" ? errObj.status : undefined
  const name = typeof errObj?.name === "string" ? errObj.name : ""
  const message = typeof errObj?.message === "string" ? errObj.message : ""

  if (status === 401 || status === 403) {
    return {
      errorCode: "IMAGEKIT_AUTH_FAILED",
      message: "Autentikasi ImageKit gagal. Periksa IMAGEKIT_PRIVATE_KEY di .env.",
    }
  }
  if (name === "APIConnectionTimeoutError" || name === "AbortError" || /timeout/i.test(message)) {
    return {
      errorCode: "IMAGEKIT_TIMEOUT",
      message: "Unggah berkas ke ImageKit melewati batas waktu.",
    }
  }
  return {
    errorCode: "IMAGEKIT_UPLOAD_FAILED",
    message: "Gagal mengunggah berkas ke ImageKit. Gunakan unduhan fallback server.",
  }
}

export interface ImageKitService {
  /**
   * Checks whether ImageKit credentials are present without making a network call.
   */
  isConfigured(): boolean
  /**
   * Uploads an arbitrary binary Buffer to ImageKit with isolated error handling.
   * Never throws on missing credentials, timeouts, or remote API failures.
   */
  uploadBuffer(input: UploadBufferInput): Promise<ImageKitUploadResult>
  /**
   * Uploads a generated Nota PDF Buffer to `/arumpuspa-media/invoices/<storeSlug>/`
   * (avoids collision with custom `/arumpuspa` URL endpoint prefixes)
   * with stable order-scoped naming so re-uploads do not litter orphaned files.
   */
  uploadInvoicePdf(params: {
    storeSlug: string
    orderCode: string
    pdfBuffer: Buffer
  }): Promise<ImageKitUploadResult>
}

/**
 * Creates an ImageKit v7 upload service backed by `@imagekit/nodejs`.
 * Follows `AGENTS.md` §3.3: upload errors are isolated and returned as
 * structured results so callers can fall back to streaming the PDF directly.
 */
export function createImageKitService(
  overrides?: ImageKitServiceConfig
): ImageKitService {
  const env = getEnv()
  const privateKey = overrides?.privateKey ?? env.IMAGEKIT_PRIVATE_KEY
  const timeoutMs = overrides?.timeoutMs ?? DEFAULT_TIMEOUT_MS
  let transport: ImageKitUploadTransport | null = overrides?.transport ?? null

  function hasKey(): boolean {
    return Boolean(
      privateKey &&
        privateKey.trim().length > 0 &&
        !privateKey.includes("private_...")
    )
  }

  function getTransport(): ImageKitUploadTransport | null {
    if (transport) return transport
    if (!hasKey() || !privateKey) return null
    transport = createDefaultTransport(privateKey)
    return transport
  }

  async function uploadBuffer(input: UploadBufferInput): Promise<ImageKitUploadResult> {
    if (!Buffer.isBuffer(input.buffer) || input.buffer.length === 0) {
      return {
        ok: false,
        status: "FAILED",
        errorCode: "EMPTY_BUFFER",
        message: "Berkas kosong dan tidak dapat diunggah ke ImageKit.",
      }
    }

    const activeTransport = getTransport()
    if (!activeTransport) {
      return {
        ok: false,
        status: "MISSING_CONFIG",
        errorCode: "IMAGEKIT_MISSING_KEY",
        message: "IMAGEKIT_PRIVATE_KEY belum dikonfigurasi di environment server.",
      }
    }

    const fileName = sanitizeFileName(input.fileName)
    const folder = sanitizeFolder(input.folder)
    const tags = sanitizeTags(input.tags)

    try {
      const uploadable = await toFile(input.buffer, fileName, {
        type: input.contentType ?? "application/octet-stream",
      })
      const response = await activeTransport.upload(
        {
          file: uploadable,
          fileName,
          ...(folder ? { folder } : {}),
          ...(tags ? { tags } : {}),
          useUniqueFileName: input.useUniqueFileName ?? false,
        },
        timeoutMs
      )

      if (!response.url) {
        return {
          ok: false,
          status: "FAILED",
          errorCode: "IMAGEKIT_MISSING_URL",
          message: "ImageKit tidak mengembalikan URL publik setelah unggahan.",
        }
      }

      return {
        ok: true,
        url: response.url,
        fileId: response.fileId ?? "",
        filePath: response.filePath ?? "",
        name: response.name ?? fileName,
        size: response.size ?? input.buffer.length,
      }
    } catch (error) {
      const classified = classifyUploadError(error)
      return {
        ok: false,
        status: "FAILED",
        errorCode: classified.errorCode,
        message: classified.message,
      }
    }
  }

  return {
    isConfigured() {
      return Boolean(transport) || hasKey()
    },
    uploadBuffer,
    uploadInvoicePdf({ storeSlug, orderCode, pdfBuffer }) {
      const safeSlug = sanitizeFileName(storeSlug.toLowerCase())
      const safeOrderCode = sanitizeFileName(orderCode)
      return uploadBuffer({
        buffer: pdfBuffer,
        fileName: `nota-${safeOrderCode}.pdf`,
        folder: `${DEFAULT_INVOICE_FOLDER}/${safeSlug}`,
        contentType: "application/pdf",
        tags: ["arumpuspa", "invoice", safeSlug],
        useUniqueFileName: false,
      })
    },
  }
}
