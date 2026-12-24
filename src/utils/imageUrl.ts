/**
 * Appends ImageKit on-the-fly resize & auto-format (WebP/AVIF) transform params
 * (`?tr=f-auto,q-<q>,w-<w>`) for `ik.imagekit.io` URLs while leaving local/other
 * URLs untouched.
 */
export function optimizeImageKitUrl(
  url: string,
  width: number,
  quality = 76
): string {
  if (!url || !url.includes("ik.imagekit.io/")) return url
  try {
    const parsed = new URL(url)
    parsed.searchParams.set("tr", `f-auto,q-${quality},w-${width}`)
    return parsed.toString()
  } catch {
    return url
  }
}

export function buildImageKitSrcSet(
  url: string,
  widths: readonly number[],
  quality = 76
): string | undefined {
  if (!url || !url.includes("ik.imagekit.io/")) return undefined
  return widths
    .map((w) => `${optimizeImageKitUrl(url, w, quality)} ${w}w`)
    .join(", ")
}
