import { Hono, type Context } from "hono"
import {
  createImageKitService,
  type ImageKitService,
} from "../services/imagekit"

const MAX_CATALOG_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
])

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
}

export interface UploadsRouterOptions {
  imageKit?: ImageKitService
  verifySellerJwt: (c: Context) => Promise<{ storeId: string } | null>
}

/**
 * Standalone Hono sub-router for `/api/uploads/*`.
 * Uploads seller catalog images directly to ImageKit under a store-scoped folder
 * (`/arumpuspa-media/catalog/<storeId>/`) with strict MIME and size checks.
 * Uses `arumpuspa-media` to avoid colliding with a custom `/arumpuspa` URL endpoint prefix.
 */
export function createUploadsRouter(options: UploadsRouterOptions): Hono {
  const router = new Hono()

  router.post("/catalog-image", async (c) => {
    const session = await options.verifySellerJwt(c)
    if (!session?.storeId) {
      return c.json(
        {
          ok: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Diperlukan sesi penjual yang valid.",
          },
        },
        401
      )
    }

    let formData: FormData
    try {
      formData = await c.req.formData()
    } catch {
      return c.json(
        {
          ok: false,
          error: {
            code: "INVALID_MULTIPART",
            message: "Permintaan harus berupa form-data dengan file gambar.",
          },
        },
        400
      )
    }

    const fileEntry = formData.get("file")
    if (!(fileEntry instanceof File)) {
      return c.json(
        {
          ok: false,
          error: {
            code: "MISSING_FILE",
            message: "Pilih file gambar terlebih dahulu.",
          },
        },
        400
      )
    }

    if (fileEntry.size === 0) {
      return c.json(
        {
          ok: false,
          error: {
            code: "EMPTY_FILE",
            message: "File gambar kosong.",
          },
        },
        400
      )
    }

    if (fileEntry.size > MAX_CATALOG_IMAGE_BYTES) {
      return c.json(
        {
          ok: false,
          error: {
            code: "FILE_TOO_LARGE",
            message: "Ukuran gambar maksimal 5 MB.",
          },
        },
        413
      )
    }

    const contentType = fileEntry.type.toLowerCase()
    if (!ALLOWED_MIME_TYPES.has(contentType)) {
      return c.json(
        {
          ok: false,
          error: {
            code: "INVALID_FILE_TYPE",
            message: "Format gambar harus JPG, PNG, atau WebP.",
          },
        },
        400
      )
    }

    const ext = EXT_BY_MIME[contentType] ?? "jpg"
    const baseName = fileEntry.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60)
    const fileName = `${baseName || "catalog-item"}.${ext}`
    const safeStoreId = session.storeId.replace(/[^a-zA-Z0-9_-]/g, "")
    const buffer = Buffer.from(await fileEntry.arrayBuffer())

    const imageKit = options.imageKit ?? createImageKitService()
    const upload = await imageKit.uploadBuffer({
      buffer,
      fileName,
      folder: `/arumpuspa-media/catalog/${safeStoreId}`,
      contentType,
      tags: ["arumpuspa", "catalog", safeStoreId],
      useUniqueFileName: true,
    })

    if (!upload.ok) {
      return c.json(
        {
          ok: false,
          error: {
            code: upload.errorCode,
            message: upload.message,
          },
        },
        upload.status === "MISSING_CONFIG" ? 503 : 502
      )
    }

    return c.json(
      {
        ok: true,
        url: upload.url,
        fileId: upload.fileId,
        filePath: upload.filePath,
        name: upload.name,
        size: upload.size,
      },
      201
    )
  })

  return router
}
