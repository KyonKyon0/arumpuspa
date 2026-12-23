import { Box, Flex, Stack, Text } from "@chakra-ui/react"
import { animate, motion, useReducedMotion } from "motion/react"
import { useEffect, useRef, useState } from "react"

export type KpiTone = "safe" | "warn" | "danger"

const TONE_COLOR: Record<KpiTone, { stroke: string; track: string; text: string }> = {
  safe: { stroke: "#8EA66B", track: "#EDF2E4", text: "status.safe.fg" },
  warn: { stroke: "#7D5A1F", track: "#FFF9D6", text: "status.warn.fg" },
  danger: { stroke: "#8E5252", track: "#FFDCDC", text: "status.danger.fg" },
}

const SIZE_SPEC = {
  sm: { box: 46, stroke: 4.5, fontSize: "11px" },
  md: { box: 54, stroke: 5, fontSize: "12px" },
  lg: { box: 66, stroke: 6, fontSize: "14px" },
} as const

const MotionFlex = motion.create(Flex)

export interface KpiRingProps {
  label: string
  value: number
  valueText?: string
  caption?: string
  tone?: KpiTone
  size?: "sm" | "md" | "lg"
  delay?: number
}

export function KpiRing({
  label,
  value,
  valueText,
  caption,
  tone = "safe",
  size = "lg",
  delay = 0,
}: KpiRingProps) {
  const prefersReducedMotion = useReducedMotion()
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))
  const palette = TONE_COLOR[tone]
  const spec = SIZE_SPEC[size]

  const [animatedNum, setAnimatedNum] = useState(prefersReducedMotion ? clamped : 0)
  const prevValueRef = useRef(prefersReducedMotion ? clamped : 0)

  useEffect(() => {
    if (prefersReducedMotion) {
      setAnimatedNum(clamped)
      prevValueRef.current = clamped
      return
    }
    const from = prevValueRef.current
    const controls = animate(from, clamped, {
      duration: 0.75,
      delay,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (latest) => setAnimatedNum(latest),
    })
    prevValueRef.current = clamped
    return () => controls.stop()
  }, [clamped, delay, prefersReducedMotion])

  const finalLabel = valueText ?? `${Math.round(clamped)}%`
  const liveDisplay =
    valueText && !valueText.trim().endsWith("%")
      ? valueText
      : `${Math.round(animatedNum)}%`

  const center = spec.box / 2
  const radius = (spec.box - spec.stroke) / 2

  return (
    <MotionFlex
      align="center"
      gap={3.5}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.32,
        delay,
        ease: [0.23, 1, 0.32, 1],
      }}
    >
      <Box
        position="relative"
        w={`${spec.box}px`}
        h={`${spec.box}px`}
        flexShrink={0}
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label}: ${finalLabel}`}
      >
        <svg
          width={spec.box}
          height={spec.box}
          viewBox={`0 0 ${spec.box} ${spec.box}`}
          style={{ transform: "rotate(-90deg)", display: "block" }}
          aria-hidden="true"
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={palette.track}
            strokeWidth={spec.stroke}
          />
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={spec.stroke}
            strokeLinecap="round"
            initial={prefersReducedMotion ? false : { pathLength: 0 }}
            animate={{ pathLength: clamped / 100 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    type: "spring",
                    duration: 0.85,
                    bounce: 0.14,
                    delay,
                  }
            }
          />
        </svg>

        <Flex
          position="absolute"
          inset={0}
          align="center"
          justify="center"
          pointerEvents="none"
        >
          <Text
            className="tabular-nums"
            fontSize={spec.fontSize}
            fontWeight="700"
            color="fg.default"
            lineHeight="1"
          >
            {liveDisplay}
          </Text>
        </Flex>
      </Box>

      <Stack gap={0.5} minW={0}>
        <Text fontSize="13px" fontWeight="700" color="fg.default" lineHeight="1.25">
          {label}
        </Text>
        {caption && (
          <Text fontSize="12px" color={palette.text} lineHeight="1.3">
            {caption}
          </Text>
        )}
      </Stack>
    </MotionFlex>
  )
}
