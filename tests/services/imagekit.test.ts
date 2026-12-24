import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { FileUploadParams, FileUploadResponse } from "@imagekit/nodejs/resources/files/files"
import {
  createImageKitService,
  type ImageKitUploadTransport,
} from "../../server/services/imagekit"

describe("createImageKitService", () => {
  it("uploads an invoice PDF buffer with sanitized path and returns CDN metadata", async () => {
    const captured: FileUploadParams[] = []
    const transport: ImageKitUploadTransport = {
      async upload(params): Promise<FileUploadResponse> {
        captured.push(params)
        return {
          url: "https://ik.imagekit.io/demo/arumpuspa-media/invoices/arumpuspa-demo/nota-ARP-20261223-01.pdf",
          fileId: "file_123",
          filePath: "/arumpuspa-media/invoices/arumpuspa-demo/nota-ARP-20261223-01.pdf",
          name: "nota-ARP-20261223-01.pdf",
          size: 42,
        }
      },
    }

    const service = createImageKitService({ transport })
    const result = await service.uploadInvoicePdf({
      storeSlug: "Arumpuspa Demo",
      orderCode: "ARP 20261223/01",
      pdfBuffer: Buffer.from("%PDF-1.4 sample"),
    })

    assert.equal(result.ok, true)
    if (result.ok) {
      assert.equal(result.fileId, "file_123")
      assert.match(result.url, /^https:\/\/ik\.imagekit\.io\//)
    }
    assert.equal(captured.length, 1)
    assert.equal(captured[0]?.fileName, "nota-ARP_20261223_01.pdf")
    assert.equal(captured[0]?.folder, "/arumpuspa-media/invoices/arumpuspa_demo")
    assert.equal(captured[0]?.useUniqueFileName, false)
    assert.deepEqual(captured[0]?.tags, ["arumpuspa", "invoice", "arumpuspa_demo"])
  })

  it("returns MISSING_CONFIG without throwing when private key is missing", async () => {
    const prev = process.env.IMAGEKIT_PRIVATE_KEY
    delete process.env.IMAGEKIT_PRIVATE_KEY
    try {
      const service = createImageKitService({ privateKey: "" })
      assert.equal(service.isConfigured(), false)
      const result = await service.uploadBuffer({
        buffer: Buffer.from("hello"),
        fileName: "test.txt",
      })
      assert.equal(result.ok, false)
      if (!result.ok) {
        assert.equal(result.status, "MISSING_CONFIG")
        assert.equal(result.errorCode, "IMAGEKIT_MISSING_KEY")
      }
    } finally {
      if (prev !== undefined) process.env.IMAGEKIT_PRIVATE_KEY = prev
    }
  })

  it("isolates upload failures and never leaks privateKey in error output", async () => {
    const secret = "private_super_secret_value_123"
    const transport: ImageKitUploadTransport = {
      async upload() {
        throw Object.assign(new Error(`Rejected key ${secret}`), { status: 401 })
      },
    }

    const service = createImageKitService({ privateKey: secret, transport })
    const result = await service.uploadBuffer({
      buffer: Buffer.from("%PDF-1.4"),
      fileName: "nota.pdf",
    })

    assert.equal(result.ok, false)
    if (!result.ok) {
      assert.equal(result.status, "FAILED")
      assert.equal(result.errorCode, "IMAGEKIT_AUTH_FAILED")
      assert.equal(result.message.includes(secret), false)
    }
  })

  it("returns EMPTY_BUFFER for zero-byte uploads", async () => {
    const service = createImageKitService({
      transport: {
        async upload() {
          throw new Error("Should not be called")
        },
      },
    })

    const result = await service.uploadBuffer({
      buffer: Buffer.alloc(0),
      fileName: "empty.pdf",
    })

    assert.equal(result.ok, false)
    if (!result.ok) {
      assert.equal(result.errorCode, "EMPTY_BUFFER")
    }
  })

  it("returns IMAGEKIT_MISSING_URL when remote response omits url", async () => {
    const service = createImageKitService({
      transport: {
        async upload() {
          return { fileId: "file_no_url" }
        },
      },
    })

    const result = await service.uploadBuffer({
      buffer: Buffer.from("data"),
      fileName: "nota.pdf",
    })

    assert.equal(result.ok, false)
    if (!result.ok) {
      assert.equal(result.errorCode, "IMAGEKIT_MISSING_URL")
    }
  })
})
