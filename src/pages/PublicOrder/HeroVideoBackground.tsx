import { Box } from "@chakra-ui/react"
import { useEffect, useRef, useState } from "react"

const YOUTUBE_VIDEO_ID = "_jnHMwVumLk"
const CLIP_START_SECONDS = 3600 // 1:00:00
const CLIP_END_SECONDS = 3630 // 1:00:30

interface YTPlayerLike {
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void
  playVideo: () => void
  pauseVideo: () => void
  mute: () => void
  getCurrentTime: () => number
  destroy: () => void
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string
      playerVars?: Record<string, string | number>
      events?: {
        onReady?: (event: { target: YTPlayerLike }) => void
        onStateChange?: (event: { data: number; target: YTPlayerLike }) => void
      }
    }
  ) => YTPlayerLike
  PlayerState?: { ENDED: number; PLAYING: number }
}

declare global {
  interface Window {
    YT?: YTGlobal
    onYouTubeIframeAPIReady?: () => void
  }
}

export interface HeroVideoBackgroundProps {
  isPlaying: boolean
  prefersReducedMotion: boolean
  onReadyChange: (ready: boolean) => void
}

const IFRAME_COVER_STYLE = {
  position: "absolute" as const,
  top: "50%",
  left: "50%",
  width: "max(120%, 177.78vh)",
  height: "max(120%, 56.25vw)",
  transform: "translate(-50%, -50%)",
  border: 0,
  pointerEvents: "none" as const,
}

export function HeroVideoBackground({
  isPlaying,
  prefersReducedMotion,
  onReadyChange,
}: HeroVideoBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YTPlayerLike | null>(null)
  const [apiReady, setApiReady] = useState(false)

  useEffect(() => {
    if (prefersReducedMotion) return
    let mounted = true
    let intervalId: number | undefined

    const mountPlayer = () => {
      if (!mounted || !containerRef.current || !window.YT?.Player || playerRef.current) return

      const player = new window.YT.Player(containerRef.current, {
        videoId: YOUTUBE_VIDEO_ID,
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          start: CLIP_START_SECONDS,
          end: CLIP_END_SECONDS,
        },
        events: {
          onReady: (event) => {
            if (!mounted) return
            event.target.mute()
            event.target.seekTo(CLIP_START_SECONDS, true)
            event.target.playVideo()
            setApiReady(true)
            onReadyChange(true)
          },
          onStateChange: (event) => {
            const endedState = window.YT?.PlayerState?.ENDED ?? 0
            if (event.data === endedState) {
              event.target.seekTo(CLIP_START_SECONDS, true)
              event.target.playVideo()
            }
          },
        },
      })

      playerRef.current = player

      // Loop strictly within 1:00:00 -> 1:00:30 even if YouTube omits the end event.
      intervalId = window.setInterval(() => {
        try {
          const current = player.getCurrentTime?.()
          if (
            typeof current === "number" &&
            (current >= CLIP_END_SECONDS - 0.25 || current < CLIP_START_SECONDS - 1)
          ) {
            player.seekTo(CLIP_START_SECONDS, true)
          }
        } catch {
          // Player may not be initialized yet.
        }
      }, 400)
    }

    if (window.YT?.Player) {
      mountPlayer()
    } else {
      const prevReady = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.()
        mountPlayer()
      }
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement("script")
        script.src = "https://www.youtube.com/iframe_api"
        script.async = true
        document.head.appendChild(script)
      }
    }

    return () => {
      mounted = false
      if (intervalId !== undefined) window.clearInterval(intervalId)
      try {
        playerRef.current?.destroy()
      } catch {
        // Ignore teardown issues.
      }
      playerRef.current = null
    }
  }, [prefersReducedMotion, onReadyChange])

  useEffect(() => {
    const player = playerRef.current
    if (!player || !apiReady) return
    try {
      if (isPlaying) {
        const current = player.getCurrentTime?.()
        if (typeof current !== "number" || current >= CLIP_END_SECONDS - 0.25) {
          player.seekTo(CLIP_START_SECONDS, true)
        }
        player.playVideo()
      } else {
        player.pauseVideo()
      }
    } catch {
      // Ignore transient player state issues.
    }
  }, [isPlaying, apiReady])

  const fallbackSrc = `https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?start=${CLIP_START_SECONDS}&end=${CLIP_END_SECONDS}&autoplay=${prefersReducedMotion ? 0 : 1}&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3`

  return (
    <Box position="absolute" inset={0} overflow="hidden" pointerEvents="none" aria-hidden="true">
      {!prefersReducedMotion && (
        <Box
          ref={containerRef}
          position="absolute"
          top="50%"
          left="50%"
          w="max(120%, 177.78vh)"
          h="max(120%, 56.25vw)"
          transform="translate(-50%, -50%)"
          css={{
            "& iframe": {
              width: "100%",
              height: "100%",
              border: 0,
              pointerEvents: "none",
            },
          }}
        />
      )}

      {(prefersReducedMotion || !apiReady) && (
        <iframe
          title="Video latar Arumpuspa"
          src={fallbackSrc}
          allow="autoplay; encrypted-media; picture-in-picture"
          style={IFRAME_COVER_STYLE}
        />
      )}
    </Box>
  )
}
