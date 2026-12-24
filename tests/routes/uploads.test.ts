import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { createUploadsRouter } from "../../server/routes/uploads"
import type { ImageKitService } from "../../server/services/imagekit"

function makeFakeImageKit(fail = false): ImageKitService {
  return {
    isConfigured: () => true,
    async uploadBuffer(input) {
      if (fail) {
        return {
          ok: false,
          status: "FAILED",
          errorCode: "IMAGEKIT_UPLOAD_FAILED",
          message: "Upload gagal.",
        }
      }
      return {
        ok: true,
        url: `https://ik.imagekit.io/demo${input.folder}/${input.fileName}`,
        fileId: "file_cat_1",
        filePath: `${input.folder}/${input.fileName}`,
        name: input.fileName,
        size: input.buffer.length,
      }
    },
    async uploadInvoicePdf() {
      throw new Error("not used")
    },
  }
}

describe("uploads routes — catalog image upload to ImageKit", () => {
  it("returns 401 when unauthenticated", async () => {
    const app = createUploadsRouter({
      imageKit: makeFakeImageKit(),
      verifySellerJwt: async () => null,
    })
    const form = new FormData()
    form.append("file", new File([new Uint8Array([1, 2, 3])], "lily.png", { type: "image/png" }))

    const res = await app.request("/catalog-image", { method: "POST", body: form })
    assert.equal(res.status, 401)
  })

  it("rejects non-image MIME types (400) and files > 5 MB (413)", async () => {
    const app = createUploadsRouter({
      imageKit: makeFakeImageKit(),
      verifySellerJwt: async () => ({ storeId: "store_demo_01" }),
    })

    const txtForm = new FormData()
    txtForm.append("file", new File(["not an image"], "notes.txt", { type: "text/plain" }))
    const badMime = await app.request("/catalog-image", { method: "POST", body: txtForm })
    assert.equal(badMime.status, 400)

    const bigForm = new FormData()
    bigForm.append(
      "file",
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], "huge.jpg", { type: "image/jpeg" })
    )
    const tooBig = await app.request("/catalog-image", { method: "POST", body: bigForm })
    assert.equal(tooBig.status, 413)
  })

  it("uploads a valid image into store-scoped ImageKit folder (201)", async () => {
    const app = createUploadsRouter({
      imageKit: makeFakeImageKit(),
      verifySellerJwt: async () => ({ storeId: "store_demo_01" }),
    })

    const form = new FormData()
    form.append(
      "file",
      new File([new Uint8Array([137, 80, 78, 71])], "Buket Lily Pink!.png", {
        type: "image/png",
      })
    )
    const res = await app.request("/catalog-image", { method: "POST", body: form })
    assert.equal(res.status, 201)
    const body = (await res.json()) as { ok: boolean; url: string; filePath: string }
    assert.equal(body.ok, true)
    assert.match(body.url, /^https:\/\/ik\.imagekit\.io\/demo\/arumpuspa-media\/catalog\/store_demo_01\//)
    assert.match(body.filePath, /buket-lily-pink\.png$/)
  })

  it("isolates ImageKit failures as 502 without crashing", async () => {
    const app = createUploadsRouter({
      imageKit: makeFakeImageKit(true),
      verifySellerJwt: async () => ({ storeId: "store_demo_01" }),
    })

    const form = new FormData()
    form.append("file", new File([new Uint8Array([1, 2, 3])], "a.webp", { type: "image/webp" }))
    const res = await app.request("/catalog-image", { method: "POST", body: form })
    assert.equal(res.status, 502)
    const body = (await res.json()) as { ok: boolean; error: { code: string } }
    assert.equal(body.ok, false)
    assert.equal(body.error.code, "IMAGEKIT_UPLOAD_FAILED")
  })
})
