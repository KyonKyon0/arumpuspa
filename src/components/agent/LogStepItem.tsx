import { Box, Button, Collapsible, Flex, Stack, Text } from "@chakra-ui/react"
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Lock,
  Sparkles,
  Wrench,
  XCircle,
} from "lucide-react"
import { motion } from "motion/react"
import { useState } from "react"
import { formatDurationMs } from "../../utils/format"
import { StatusBadge } from "../ui/StatusBadge"
import type { LogStepItemProps } from "./types"

const MotionBox = motion.create(Box)

const STAGE_LABEL: Record<LogStepItemProps["step"]["stage"], string> = {
  TRIAGE: "Tahap 1 · Triage",
  ORCHESTRATOR: "Tahap 2 · Orkestrator",
  TOOL: "Panggilan Tool",
  COMPOSER: "Tahap 3 · Balasan",
}

function getStageIcon(stage: LogStepItemProps["step"]["stage"]) {
  if (stage === "TRIAGE") return Sparkles
  if (stage === "ORCHESTRATOR") return Cpu
  if (stage === "TOOL") return Wrench
  return CheckCircle2
}

function getDotStyle(status: LogStepItemProps["step"]["status"]) {
  switch (status) {
    case "DONE":
      return { bg: "status.safe.bg", color: "status.safe.fg", Icon: CheckCircle2 }
    case "WARNING":
      return { bg: "status.warn.bg", color: "status.warn.fg", Icon: AlertTriangle }
    case "LOCKED":
      return { bg: "status.danger.bg", color: "status.danger.fg", Icon: Lock }
    case "FAILED":
      return { bg: "status.danger.bg", color: "status.danger.fg", Icon: XCircle }
    default:
      return { bg: "bg.subtle", color: "fg.default", Icon: Cpu }
  }
}

export function LogStepItem({ step, index, isLast }: LogStepItemProps) {
  const [open, setOpen] = useState(false)
  const StageIcon = getStageIcon(step.stage)
  const dot = getDotStyle(step.status)
  const hasPayload = step.input !== undefined || step.output !== undefined

  return (
    <MotionBox
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.22,
        delay: Math.min(index * 0.06, 0.36),
        ease: [0.23, 1, 0.32, 1],
      }}
      display="flex"
      gap={3}
      position="relative"
    >
      {/* Timeline rail */}
      <Flex direction="column" align="center" flexShrink={0} w="30px">
        <Flex
          w="30px"
          h="30px"
          borderRadius="full"
          align="center"
          justify="center"
          bg={dot.bg}
          color={dot.color}
          borderWidth="1px"
          borderColor="border.subtle"
          zIndex={1}
        >
          <StageIcon size={14} strokeWidth={1.75} aria-hidden="true" />
        </Flex>
        {!isLast && (
          <Box w="1.5px" flex="1" minH="14px" bg="border.subtle" my={1} />
        )}
      </Flex>

      {/* Step card */}
      <Box
        flex="1"
        minW={0}
        mb={isLast ? 0 : 2.5}
        p={3}
        borderRadius="14px"
        bg="bg.surface"
        borderWidth="1px"
        borderColor={
          step.status === "LOCKED" || step.status === "FAILED"
            ? "status.danger.border"
            : step.status === "WARNING"
              ? "status.warn.border"
              : "border.subtle"
        }
      >
        <Flex align="flex-start" justify="space-between" gap={2} wrap="wrap">
          <Stack gap={0.5} minW={0}>
            <Flex align="center" gap={2} wrap="wrap">
              <Text fontSize="13px" fontWeight="700" color="fg.default">
                {STAGE_LABEL[step.stage]}
              </Text>
              <StatusBadge variant={step.status} size="sm" />
            </Flex>

            {(step.toolName || step.model) && (
              <Text
                fontFamily="mono"
                fontSize="12px"
                color="fg.muted"
                wordBreak="break-word"
              >
                {step.toolName ?? step.model}
              </Text>
            )}
          </Stack>

          <Flex align="center" gap={2} flexShrink={0}>
            <Text
              fontFamily="mono"
              fontSize="11px"
              color="fg.muted"
              className="tabular-nums"
            >
              {formatDurationMs(step.durationMs)}
            </Text>
            {hasPayload && (
              <Button
                type="button"
                size="xs"
                variant="plain"
                minH="32px"
                px={2}
                rounded="full"
                bg="bg.subtle"
                color="fg.default"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-label={open ? "Sembunyikan detail langkah" : "Lihat detail langkah"}
              >
                <Flex align="center" gap={1}>
                  {open ? (
                    <ChevronDown size={13} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <ChevronRight size={13} strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <Text as="span" fontSize="11px" fontWeight="600">
                    Detail
                  </Text>
                </Flex>
              </Button>
            )}
          </Flex>
        </Flex>

        {hasPayload && (
          <Collapsible.Root open={open}>
            <Collapsible.Content>
              <Stack gap={2} mt={2.5} pt={2.5} borderTopWidth="1px" borderColor="border.subtle">
                {step.input !== undefined && (
                  <Box>
                    <Text fontSize="11px" fontWeight="600" color="fg.muted" mb={1}>
                      Input
                    </Text>
                    <Box
                      as="pre"
                      fontFamily="mono"
                      fontSize="11px"
                      bg="bg.subtle"
                      color="fg.default"
                      p={2.5}
                      borderRadius="10px"
                      overflowX="auto"
                      whiteSpace="pre-wrap"
                      wordBreak="break-word"
                    >
                      {JSON.stringify(step.input, null, 2)}
                    </Box>
                  </Box>
                )}
                {step.output !== undefined && (
                  <Box>
                    <Text fontSize="11px" fontWeight="600" color="fg.muted" mb={1}>
                      Output
                    </Text>
                    <Box
                      as="pre"
                      fontFamily="mono"
                      fontSize="11px"
                      bg="bg.subtle"
                      color="fg.default"
                      p={2.5}
                      borderRadius="10px"
                      overflowX="auto"
                      whiteSpace="pre-wrap"
                      wordBreak="break-word"
                    >
                      {JSON.stringify(step.output, null, 2)}
                    </Box>
                  </Box>
                )}
              </Stack>
            </Collapsible.Content>
          </Collapsible.Root>
        )}
      </Box>
    </MotionBox>
  )
}
