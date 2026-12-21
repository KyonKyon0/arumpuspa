import { Flex, ProgressCircle, Stack, Text } from "@chakra-ui/react"

export type KpiTone = "safe" | "warn" | "danger"

const TONE_COLOR: Record<KpiTone, { range: string; text: string }> = {
  safe: { range: "garden.sage", text: "status.safe.fg" },
  warn: { range: "garden.ochreDeep", text: "status.warn.fg" },
  danger: { range: "garden.roseDeep", text: "status.danger.fg" },
}

export interface KpiRingProps {
  label: string
  value: number
  valueText?: string
  caption?: string
  tone?: KpiTone
  size?: "sm" | "md" | "lg"
}

export function KpiRing({
  label,
  value,
  valueText,
  caption,
  tone = "safe",
  size = "md",
}: KpiRingProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))
  const palette = TONE_COLOR[tone]
  const displayValue = valueText ?? `${Math.round(clamped)}%`

  return (
    <Flex align="center" gap={3}>
      <ProgressCircle.Root value={clamped} size={size} aria-label={`${label}: ${displayValue}`}>
        <ProgressCircle.Circle>
          <ProgressCircle.Track stroke="garden.sageSoft" />
          <ProgressCircle.Range stroke={palette.range} strokeLinecap="round" />
        </ProgressCircle.Circle>
        <ProgressCircle.ValueText
          className="tabular-nums"
          fontSize={size === "sm" ? "11px" : "12px"}
          fontWeight="700"
          color="fg.default"
        >
          {displayValue}
        </ProgressCircle.ValueText>
      </ProgressCircle.Root>

      <Stack gap={0} minW={0}>
        <Text fontSize="13px" fontWeight="600" color="fg.default" lineHeight="1.3">
          {label}
        </Text>
        {caption && (
          <Text fontSize="12px" color={palette.text} lineHeight="1.3">
            {caption}
          </Text>
        )}
      </Stack>
    </Flex>
  )
}
