import {
  Alert,
  Box,
  Button,
  Flex,
  Heading,
  Spinner,
  Stack,
  Text,
} from "@chakra-ui/react"
import { AlertTriangle, ArrowRight, Bot, Copy, Check } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"
import { formatDurationMs } from "../../utils/format"
import { ErrorBannerSoft } from "../ui/ErrorBannerSoft"
import { StatusBadge, type StatusBadgeVariant } from "../ui/StatusBadge"
import { LogStepItem } from "./LogStepItem"
import type { AgentReasoningLogPanelProps } from "./types"

const MotionBox = motion.create(Box)

function resolveRunBadge(status: AgentReasoningLogPanelProps["status"]): StatusBadgeVariant {
  if (!status || status === "IDLE") return "ANALYZING"
  if (status === "ERROR" || status === "FAILED") return "FAILED"
  if (status === "APPROVED" || status === "EDITED_APPROVED") return "APPROVED"
  return status
}

export function AgentReasoningLogPanel({
  steps,
  status = "IDLE",
  warnings = [],
  proposedReply,
  orderId,
  errorMessage,
  isRunning = false,
  onRetry,
  onReviewOrder,
  compact = false,
}: AgentReasoningLogPanelProps) {
  const [copied, setCopied] = useState(false)
  const totalMs = steps.reduce((sum, step) => sum + (step.durationMs || 0), 0)
  const hasLockedWarning = warnings.some((w) => w.severity === "CRITICAL")

  const handleCopyReply = async () => {
    if (!proposedReply) return
    try {
      await navigator.clipboard.writeText(proposedReply)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API may be blocked in insecure contexts.
    }
  }

  return (
    <Box
      className="glass-dash-pane"
      borderRadius="22px"
      p={{ base: 4, md: compact ? 4 : 5 }}
    >
      <Stack gap={4}>
        {/* Header */}
        <Flex align="center" justify="space-between" gap={3} wrap="wrap">
          <Flex align="center" gap={2.5} minW={0}>
            <Flex
              w="36px"
              h="36px"
              borderRadius="12px"
              align="center"
              justify="center"
              bg="status.safe.bg"
              color="status.safe.fg"
              flexShrink={0}
            >
              <Bot size={18} strokeWidth={1.75} aria-hidden="true" />
            </Flex>
            <Stack gap={0} minW={0}>
              <Heading as="h2" fontSize="15px" fontWeight="700" color="fg.default">
                Live Agent Reasoning Log
              </Heading>
              <Text fontSize="12px" color="fg.muted">
                Jejak Triage, Orkestrator, Tool Deterministik &amp; Balasan
              </Text>
            </Stack>
          </Flex>

          <Flex align="center" gap={2} wrap="wrap">
            {steps.length > 0 && (
              <Text
                fontFamily="mono"
                fontSize="11px"
                fontWeight="600"
                color="fg.muted"
                className="tabular-nums"
              >
                Total {formatDurationMs(totalMs)}
              </Text>
            )}
            {status !== "IDLE" && (
              <StatusBadge
                variant={isRunning ? "RUNNING" : resolveRunBadge(status)}
                size="sm"
              />
            )}
          </Flex>
        </Flex>

        {/* Error recovery banner */}
        {errorMessage && (
          <ErrorBannerSoft
            title="Analisis agen sempat terganggu"
            message={errorMessage}
            onRetry={onRetry}
            isRetrying={isRunning}
          />
        )}

        {/* Running state */}
        {isRunning && steps.length === 0 && (
          <Flex
            align="center"
            gap={3}
            p={4}
            borderRadius="14px"
            bg="bg.subtle"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <Spinner size="sm" color="brand.focusRing" />
            <Stack gap={0}>
              <Text fontSize="13px" fontWeight="600" color="fg.default">
                Agen sedang memeriksa katalog, stok, dan slot...
              </Text>
              <Text fontSize="12px" color="fg.muted">
                Seluruh angka harga &amp; HPP dihitung deterministik di backend.
              </Text>
            </Stack>
          </Flex>
        )}

        {/* Empty state */}
        {!isRunning && !errorMessage && steps.length === 0 && (
          <Flex
            direction="column"
            align="center"
            justify="center"
            gap={2}
            py={8}
            px={4}
            borderRadius="16px"
            bg="bg.subtle"
            borderWidth="1px"
            borderStyle="dashed"
            borderColor="border.subtle"
            textAlign="center"
          >
            <Bot size={24} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
            <Text fontSize="13px" fontWeight="600" color="fg.default">
              Belum ada jejak analisis aktif
            </Text>
            <Text fontSize="12px" color="fg.muted" maxW="340px">
              Tempel chat pembeli atau pilih salah satu skenario preset untuk melihat
              tahap penalaran agen secara langsung.
            </Text>
          </Flex>
        )}

        {/* Timeline steps */}
        <AnimatePresence mode="popLayout">
          {steps.length > 0 && (
            <Stack gap={0} pt={1}>
              {steps.map((step, index) => (
                <LogStepItem
                  key={`${step.stage}-${step.toolName ?? step.model ?? index}-${index}`}
                  step={step}
                  index={index}
                  isLast={index === steps.length - 1}
                />
              ))}
            </Stack>
          )}
        </AnimatePresence>

        {/* Warnings */}
        {warnings.length > 0 && (
          <Stack gap={2}>
            {warnings.map((warning, idx) => {
              const isDanger =
                warning.severity === "CRITICAL" || warning.severity === "HIGH"
              return (
                <Alert.Root
                  key={`${warning.code}-${idx}`}
                  status={isDanger ? "error" : "warning"}
                  bg={isDanger ? "status.danger.bg" : "status.warn.bg"}
                  color={isDanger ? "status.danger.fg" : "status.warn.fg"}
                  borderWidth="1px"
                  borderColor={
                    isDanger ? "status.danger.border" : "status.warn.border"
                  }
                  borderRadius="14px"
                  py={2.5}
                  px={3}
                >
                  <AlertTriangle size={16} strokeWidth={1.75} aria-hidden="true" />
                  <Alert.Content>
                    <Alert.Title fontSize="12px" fontWeight="700">
                      {warning.code}
                    </Alert.Title>
                    <Alert.Description fontSize="12px" lineHeight="1.45">
                      {warning.message}
                    </Alert.Description>
                  </Alert.Content>
                </Alert.Root>
              )
            })}
          </Stack>
        )}

        {/* Proposed reply draft */}
        {proposedReply && (
          <MotionBox
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            p={3.5}
            borderRadius="14px"
            bg="status.safe.bg"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <Flex align="center" justify="space-between" gap={2} mb={1.5}>
              <Text fontSize="12px" fontWeight="700" color="status.safe.fg">
                Draf Balasan {status === "FAQ_CLOSED" ? "Info / FAQ" : "Pembeli"}
              </Text>
              <Button
                type="button"
                size="xs"
                variant="plain"
                minH="32px"
                px={2.5}
                rounded="full"
                bg="bg.surface"
                color="fg.default"
                onClick={() => void handleCopyReply()}
              >
                <Flex align="center" gap={1.5}>
                  {copied ? (
                    <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <Text as="span" fontSize="11px" fontWeight="600">
                    {copied ? "Tersalin" : "Salin"}
                  </Text>
                </Flex>
              </Button>
            </Flex>
            <Text fontSize="13px" color="fg.default" lineHeight="1.55">
              {proposedReply}
            </Text>
          </MotionBox>
        )}

        {/* CTA to Approval Gate when an order was created */}
        {orderId && status === "PENDING_APPROVAL" && onReviewOrder && (
          <Button
            type="button"
            minH="46px"
            w="full"
            rounded="full"
            variant="plain"
            className="btn-botanical-cta"
            onClick={() => onReviewOrder(orderId)}
          >
            <Flex align="center" justify="center" gap={2}>
              <Text as="span" fontSize="14px" fontWeight="700">
                {hasLockedWarning
                  ? "Buka & Lengkapi Harga Non-Katalog"
                  : "Tinjau & Setujui"}
              </Text>
              <ArrowRight
                size={16}
                strokeWidth={2}
                className="cta-arrow"
                aria-hidden="true"
              />
            </Flex>
          </Button>
        )}
      </Stack>
    </Box>
  )
}
