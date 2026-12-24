import { Box } from "@chakra-ui/react"
import { useEffect, useRef, useState } from "react"

interface NavigatorWithConnection extends Navigator {
  connection?: {
    saveData?: boolean
    effectiveType?: string
  }
}

/**
 * HeroVideoBackground
 *
 * - Paints lightweight WebP poster immediately with `fetchPriority="high"` so LCP is never blocked.
 * - Defers fetching the 5.3 MB background MP4 until after initial paint/idle (and skips video
 *   download when the device requests Data Saver or prefers-reduced-motion).
 */
export function HeroVideoBackground() {
  const videoSrc = (import.meta.env.VITE_HERO_VIDEO_URL ?? "/videos/hero-tulips.mp4").trim()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false)
  const [videoReady, setVideoReady] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    const conn = (navigator as NavigatorWithConnection).connection
    const saveData = Boolean(conn?.saveData)
    if (reducedMotion || saveData) return

    let cancelled = false
    const startVideo = () => {
      if (!cancelled) setShouldLoadVideo(true)
    }

    const win = window as Window & {
      requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === "function") {
      const idleId = win.requestIdleCallback(startVideo, { timeout: 1400 })
      return () => {
        cancelled = true
        win.cancelIdleCallback?.(idleId)
      }
    }

    const timer = globalThis.setTimeout(startVideo, 900)
    return () => {
      cancelled = true
      globalThis.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (!shouldLoadVideo) return
    const videoEl = videoRef.current
    if (!videoEl) return
    const attemptPlay = async () => {
      try {
        await videoEl.play()
      } catch {
        // Browser autoplay policy graceful fallback (poster remains visible).
      }
    }
    void attemptPlay()
  }, [shouldLoadVideo, videoSrc])

  return (
    <Box
      position="absolute"
      inset={0}
      overflow="hidden"
      bg="garden.ink"
      pointerEvents="none"
      userSelect="none"
      aria-hidden="true"
    >
      <img
        src="/videos/hero-poster.webp"
        srcSet="/videos/hero-poster-sm.webp 760w, /videos/hero-poster.webp 1280w"
        sizes="100vw"
        alt=""
        width={1280}
        height={720}
        fetchPriority="high"
        decoding="async"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          pointerEvents: "none",
        }}
      />

      {shouldLoadVideo && (
        <video
          ref={videoRef}
          src={videoSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          disableRemotePlayback
          onCanPlay={() => setVideoReady(true)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: videoReady ? 1 : 0,
            transition: "opacity 600ms cubic-bezier(0.23, 1, 0.32, 1)",
            pointerEvents: "none",
          }}
        />
      )}
    </Box>
  )
}
