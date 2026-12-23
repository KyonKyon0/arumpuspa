import { Box, SimpleGrid, Stack } from "@chakra-ui/react"
import { motion } from "motion/react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useChatIntake, useIncomingOrders } from "../../api/hooks/inbox"
import type { ChatIntakeRequest, ChatIntakeResponse } from "../../api/types"
import { AgentReasoningLogPanel } from "../../components/agent/AgentReasoningLogPanel"
import type { SimulatorPreset } from "../../components/agent/types"
import { PageHeader } from "../../components/ui/PageHeader"
import { toaster } from "../../components/ui/Toaster"
import { ChatPasteForm } from "./ChatPasteForm"
import { IncomingOrderList } from "./IncomingOrderList"
import { PresetSimulatorCards } from "./PresetSimulatorCards"

const MotionBox = motion.create(Box)

function buildPickupIso(offsetDays: number, time: string): string {
  const target = new Date()
  target.setDate(target.getDate() + offsetDays)
  const [hours, minutes] = time.split(":").map(Number)
  target.setHours(hours || 10, minutes || 0, 0, 0)
  return target.toISOString()
}

export function InboxPage() {
  const navigate = useNavigate()
  const ordersQuery = useIncomingOrders()
  const intakeMutation = useChatIntake()

  const [activePresetId, setActivePresetId] = useState<string | null>(null)
  const [lastRequest, setLastRequest] = useState<ChatIntakeRequest | null>(null)
  const [latestResult, setLatestResult] = useState<ChatIntakeResponse | null>(null)
  const [intakeError, setIntakeError] = useState<string | null>(null)

  const runIntake = async (payload: ChatIntakeRequest) => {
    setLastRequest(payload)
    setIntakeError(null)
    setLatestResult(null)
    try {
      const response = await intakeMutation.mutateAsync(payload)
      setLatestResult(response)
      if (response.classification === "FAQ_GREETING") {
        toaster.create({
          title: "Terdeteksi pertanyaan / FAQ",
          description: "Draf balasan info siap disalin tanpa membuat pesanan palsu.",
          type: "info",
        })
      } else {
        toaster.create({
          title: "Analisis agen selesai",
          description: "Pesanan berhenti di Approval Gate menunggu persetujuan Anda.",
          type: "success",
        })
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Layanan AI sedang sibuk (502). Silakan coba lagi."
      setIntakeError(message)
      toaster.create({
        title: "Analisis agen gagal",
        description: message,
        type: "error",
      })
    }
  }

  const handleSelectPreset = (preset: SimulatorPreset) => {
    setActivePresetId(preset.id)
    void runIntake({
      source: preset.source,
      customerName: preset.customerName,
      customerEmail: preset.customerEmail,
      customerContact: preset.customerContact,
      pickupDatetime: buildPickupIso(preset.pickupOffsetDays, preset.pickupTime),
      rawMessage: preset.rawMessage,
    })
  }

  const handleReviewOrder = (orderId: string) => {
    navigate(`/admin/approvals?orderId=${encodeURIComponent(orderId)}`)
  }

  return (
    <MotionBox
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
      maxW="1280px"
    >
      <Stack gap={5}>
        <PageHeader
          title="Inbox & Simulator"
          description="Tempel chat DM/WA, uji 3 skenario preset, dan pantau Live Agent Reasoning Log."
          mobileOnlyTitle
        />

        {/* Desktop 45% / 55% split; mobile stacked */}
        <SimpleGrid columns={{ base: 1, xl: 12 }} gap={5} alignItems="start">
          <Stack gridColumn={{ xl: "span 5" }} gap={4} minW={0}>
            <PresetSimulatorCards
              activePresetId={activePresetId}
              disabled={intakeMutation.isPending}
              onSelectPreset={handleSelectPreset}
            />
            <ChatPasteForm
              isSubmitting={intakeMutation.isPending}
              onSubmit={async (payload) => {
                setActivePresetId(null)
                await runIntake(payload)
              }}
            />
          </Stack>

          <Stack gridColumn={{ xl: "span 7" }} gap={4} minW={0}>
            <AgentReasoningLogPanel
              steps={latestResult?.steps ?? []}
              status={
                intakeError
                  ? "ERROR"
                  : intakeMutation.isPending
                    ? "ANALYZING"
                    : latestResult?.status ?? "IDLE"
              }
              warnings={latestResult?.warnings ?? []}
              proposedReply={latestResult?.proposedReply ?? null}
              orderId={latestResult?.orderId ?? null}
              errorMessage={intakeError}
              isRunning={intakeMutation.isPending}
              onRetry={() => {
                if (lastRequest) void runIntake(lastRequest)
              }}
              onReviewOrder={handleReviewOrder}
            />

            <IncomingOrderList
              orders={ordersQuery.data?.orders ?? []}
              isLoading={ordersQuery.isLoading}
              onReviewOrder={handleReviewOrder}
            />
          </Stack>
        </SimpleGrid>
      </Stack>
    </MotionBox>
  )
}
