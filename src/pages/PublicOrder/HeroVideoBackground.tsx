import { Box } from "@chakra-ui/react"
import { useEffect, useRef, useState } from "react"

/**
 * HeroVideoBackground
 *
 * Mirrors StrideTix's AuthVideoBackdrop pattern:
 * - Native HTML5 <video> with local MP4 (/videos/hero-tulips.mp4) so there are
 *   no YouTube player controls, play/pause bezel icons, watermarks, or delay.
 * - Supports optional override via VITE_HERO_VIDEO_URL (e.g. ImageKit CDN).
 */
export function HeroVideoBackground() {
  const videoSrc = (import.meta.env.VITE_HERO_VIDEO_URL ?? "/videos/hero-tulips.mp4").trim()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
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
  }, [videoSrc])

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
      <video
        ref={videoRef}
        src={videoSrc}
        poster="/videos/hero-poster.jpg"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        onCanPlay={() => setReady(true)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: ready ? 1 : 0.85,
          transition: "opacity 600ms cubic-bezier(0.23, 1, 0.32, 1)",
          pointerEvents: "none",
        }}
      />
    </Box>
  )
}
