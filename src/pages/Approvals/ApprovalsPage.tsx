import {
  Box,
  Button,
  Dialog,
  Portal,
  SimpleGrid,
  Skeleton,
  Stack,
} from "@chakra-ui/react"
import { motion } from "motion/react"
import { useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import {
  useApprovalOrders,
  useApproveOrder,
  useOrderDetail,
  useRejectOrder,
} from "../../api/hooks/approvals"
import { useCatalog } from "../../api/hooks/inventory"
import { downloadOrderInvoicePdf, useResendOrderEmail } from "../../api/hooks/ledger"
import type { CatalogItemDTO, PaymentStatus } from "../../api/types"
import { AgentReasoningLogPanel } from "../../components/agent/AgentReasoningLogPanel"
import { DecisionCard } from "../../components/approvals/DecisionCard"
import { KpiRingsBar } from "../../components/approvals/KpiRingsBar"
import { PendingQueueList } from "../../components/approvals/PendingQueueList"
import { PostApprovalBanner } from "../../components/approvals/PostApprovalBanner"
import { RejectReasonDialog } from "../../components/approvals/RejectReasonDialog"
import { ReplyDraftEditor } from "../../components/approvals/ReplyDraftEditor"
import { StickyActionBar } from "../../components/approvals/StickyActionBar"
import type {
  ApprovalPricingSummary,
  NonCatalogDraftMap,
} from "../../components/approvals/types"
import { ErrorBannerSoft } from "../../components/ui/ErrorBannerSoft"
import { PageHeader } from "../../components/ui/PageHeader"
import { toaster } from "../../components/ui/Toaster"

const MotionBox = motion.create(Box)

export function ApprovalsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const ordersQuery = useApprovalOrders()
  const catalogQuery = useCatalog()
  const approveMutation = useApproveOrder()
  const rejectMutation = useRejectOrder()
  const resendMutation = useResendOrderEmail()
  const submitLockRef = useRef(false)

  const orders = ordersQuery.data?.orders ?? []
  const queryOrderId = searchParams.get("orderId")
  const selectedOrderId =
    queryOrderId ??
    orders.find((o) => o.status === "PENDING_APPROVAL")?.id ??
    orders[0]?.id ??
    null

  const detailQuery = useOrderDetail(selectedOrderId)
  const detail = detailQuery.data

  const [nonCatalogDrafts, setNonCatalogDrafts] = useState<NonCatalogDraftMap>({})
  const [replyDraft, setReplyDraft] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("UNPAID")
  const [serviceFee, setServiceFee] = useState(25000)
  const [totalPrice, setTotalPrice] = useState(0)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [logDialogOpen, setLogDialogOpen] = useState(false)

  useEffect(() => {
    if (!detail) return
    setReplyDraft(detail.agentRun?.proposedReply ?? "")
    setCustomerEmail(detail.order.customerEmail ?? "")
    setPaymentStatus(detail.order.paymentStatus)
    setServiceFee(detail.order.serviceFee)
    setTotalPrice(detail.order.totalPrice)

    const initialDrafts: NonCatalogDraftMap = {}
    for (const item of detail.items) {
      if (item.isNonCatalog) {
        initialDrafts[item.id] = {
          unitPrice: item.unitPrice > 0 ? String(item.unitPrice) : "",
          unitCostOverride:
            item.unitCostOverride && item.unitCostOverride > 0
              ? String(item.unitCostOverride)
              : "",
          craftMinutesOverride:
            item.craftMinutesOverride && item.craftMinutesOverride > 0
              ? String(item.craftMinutesOverride)
              : "",
          saveToCatalog: false,
        }
      }
    }
    setNonCatalogDrafts(initialDrafts)
  }, [detail])

  const catalogById = useMemo<Record<string, CatalogItemDTO>>(() => {
    const map: Record<string, CatalogItemDTO> = {}
    for (const c of catalogQuery.data?.items ?? []) map[c.id] = c
    return map
  }, [catalogQuery.data])

  const nonCatalogItems = useMemo(
    () => (detail?.items ?? []).filter((i) => i.isNonCatalog),
    [detail]
  )

  const isLocked = useMemo(() => {
    if (!detail || detail.order.status !== "PENDING_APPROVAL") return false
    return nonCatalogItems.some((item) => {
      const draft = nonCatalogDrafts[item.id]
      if (!draft) return true
      return !(
        Number(draft.unitPrice) > 0 &&
        Number(draft.unitCostOverride) > 0 &&
        Number(draft.craftMinutesOverride) > 0
      )
    })
  }, [detail, nonCatalogItems, nonCatalogDrafts])

  const pricing: ApprovalPricingSummary = useMemo(() => {
    const order = detail?.order
    const run = detail?.agentRun
    const slot = detail?.slotStatus
    const nonCatAddPrice = nonCatalogItems.reduce((sum, item) => {
      const val = Number(nonCatalogDrafts[item.id]?.unitPrice) || 0
      return sum + val * item.qtyPacks
    }, 0)
    const nonCatAddCost = nonCatalogItems.reduce((sum, item) => {
      const val = Number(nonCatalogDrafts[item.id]?.unitCostOverride) || 0
      return sum + val * item.qtyPacks
    }, 0)
    const nonCatMins = nonCatalogItems.reduce((sum, item) => {
      const val = Number(nonCatalogDrafts[item.id]?.craftMinutesOverride) || 0
      return sum + val * item.qtyPacks
    }, 0)

    const effectiveTotal =
      nonCatAddPrice > 0 && order && order.totalPrice === totalPrice
        ? order.totalPrice + nonCatAddPrice
        : totalPrice
    const baseHpp = order?.estimatedHpp ?? 0
    const effectiveHpp = baseHpp + nonCatAddCost
    const profit = effectiveTotal - effectiveHpp
    const marginPct = effectiveTotal > 0 ? (profit / effectiveTotal) * 100 : 0
    const wrappingLembar = Number(run?.proposedComposition.wrappingLembar) || 2.5
    const ribbonMeters = Number(run?.proposedComposition.ribbonMeters) || 1.2
    const craftMinutesTotal =
      (Number(run?.proposedComposition.craftMinutes) || 35) + nonCatMins
    const hasLowStockWarning = (run?.warnings ?? []).some((w) =>
      w.code.includes("STOCK")
    )
    const slotUsedPct = slot
      ? Math.min(100, Math.round((slot.bookedBouquets / Math.max(1, slot.maxBouquets)) * 100))
      : 40

    return {
      totalPrice: effectiveTotal,
      serviceFee,
      estimatedHpp: effectiveHpp,
      estimatedProfit: profit,
      marginPct,
      wrappingLembar,
      ribbonMeters,
      craftMinutesTotal,
      stockReadyPct: hasLowStockWarning ? 68 : 96,
      slotUsedPct,
      targetMarginPct: 40,
    }
  }, [detail, nonCatalogItems, nonCatalogDrafts, serviceFee, totalPrice])

  const handleSelectOrder = (id: string) => {
    setSearchParams({ orderId: id })
  }

  const handleDecision = async (decision: "APPROVED" | "EDITED_APPROVED") => {
    if (!detail || isLocked || submitLockRef.current) return
    submitLockRef.current = true
    try {
      const nonCatalogPricing = nonCatalogItems.map((item) => {
        const draft = nonCatalogDrafts[item.id]
        return {
          orderItemId: item.id,
          unitPrice: Number(draft.unitPrice),
          unitCostOverride: Number(draft.unitCostOverride),
          craftMinutesOverride: Number(draft.craftMinutesOverride),
          saveToCatalog: draft.saveToCatalog,
        }
      })

      const result = await approveMutation.mutateAsync({
        id: detail.order.id,
        payload: {
          decision,
          finalServiceFee: serviceFee,
          finalTotalPrice: pricing.totalPrice,
          customerEmail: customerEmail.trim() || undefined,
          nonCatalogPricing:
            nonCatalogPricing.length > 0 ? nonCatalogPricing : undefined,
          finalReply: replyDraft.trim(),
          paymentStatus,
        },
      })

      toaster.create({
        title: "Pesanan disetujui & terkunci",
        description: result.restockDraft
          ? "Stok dipotong, Pembukuan dicatat, & Draf Restock AI baru dibuat."
          : "Stok dipotong, slot dikunci, & Pembukuan diperbarui.",
        type: "success",
      })
    } catch (err) {
      toaster.create({
        title: "Persetujuan belum berhasil",
        description: err instanceof Error ? err.message : "Coba lagi sebentar.",
        type: "error",
      })
    } finally {
      submitLockRef.current = false
    }
  }

  const handleRejectConfirm = async (reason: string) => {
    if (!detail) return
    try {
      await rejectMutation.mutateAsync({
        id: detail.order.id,
        payload: { reason, finalReply: replyDraft.trim() || undefined },
      })
      setRejectOpen(false)
      toaster.create({
        title: "Pesanan ditolak",
        description: "Tidak ada stok, slot, atau pembukuan yang berubah.",
        type: "info",
      })
    } catch (err) {
      toaster.create({
        title: "Gagal menolak pesanan",
        description: err instanceof Error ? err.message : "Coba lagi sebentar.",
        type: "error",
      })
    }
  }

  const handleDownloadPdf = async () => {
    if (!detail) return
    try {
      await downloadOrderInvoicePdf(detail.order.id, detail.order.orderCode)
      toaster.create({
        title: "Nota PDF diunduh",
        description: `Nota-${detail.order.orderCode}.pdf siap dibuka.`,
        type: "success",
      })
    } catch (err) {
      toaster.create({
        title: "Belum bisa mengunduh Nota PDF",
        description: err instanceof Error ? err.message : "Coba lagi sebentar.",
        type: "info",
      })
    }
  }

  const handleResendEmail = async () => {
    if (!detail) return
    try {
      await resendMutation.mutateAsync(detail.order.id)
      toaster.create({
        title: "Email nota dikirim ulang",
        type: "success",
      })
    } catch (err) {
      toaster.create({
        title: "Gagal mengirim ulang email",
        description: err instanceof Error ? err.message : "Coba lagi sebentar.",
        type: "error",
      })
    }
  }

  const isPendingOrder = detail?.order.status === "PENDING_APPROVAL"
  const isConfirmedOrder = detail?.order.status === "CONFIRMED"

  return (
    <MotionBox
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
      maxW="1280px"
      pb={{ base: isPendingOrder ? "116px" : 0, lg: 0 }}
    >
      <Stack gap={5}>
        <PageHeader
          title="Approval Gate"
          description="Tinjau racikan AI, peringatan margin/stok, dan kunci harga non-katalog sebelum eksekusi permanen."
          mobileOnlyTitle
        />

        {ordersQuery.isError && (
          <ErrorBannerSoft
            title="Gagal memuat antrean pesanan"
            message={ordersQuery.error?.message ?? "Periksa koneksi lalu coba lagi."}
            onRetry={() => void ordersQuery.refetch()}
          />
        )}

        <SimpleGrid columns={{ base: 1, xl: 12 }} gap={5} alignItems="start" w="full" minW={0}>
          <Stack
            gridColumn={{ xl: "span 8" }}
            order={{ base: 2, xl: 1 }}
            gap={4}
            minW={0}
          >
            {detailQuery.isLoading && (
              <Stack gap={4}>
                <Skeleton height="92px" borderRadius="22px" />
                <Skeleton height="320px" borderRadius="22px" />
              </Stack>
            )}

            {detail && (
              <>
                <KpiRingsBar pricing={pricing} />

                <DecisionCard
                  order={detail.order}
                  items={detail.items}
                  catalogById={catalogById}
                  agentRun={detail.agentRun}
                  slotStatus={detail.slotStatus}
                  pricing={pricing}
                  nonCatalogDrafts={nonCatalogDrafts}
                  isLocked={isLocked}
                  onNonCatalogChange={(itemId, patch) =>
                    setNonCatalogDrafts((prev) => {
                      const current = prev[itemId] ?? {
                        unitPrice: "",
                        unitCostOverride: "",
                        craftMinutesOverride: "",
                        saveToCatalog: false,
                      }
                      return {
                        ...prev,
                        [itemId]: { ...current, ...patch },
                      }
                    })
                  }
                  onOpenReasoningLog={() => setLogDialogOpen(true)}
                />

                {/* Post-approval feedback bar for CONFIRMED orders */}
                {isConfirmedOrder && (
                  <PostApprovalBanner
                    emailStatus={detail.order.emailStatus}
                    isResending={resendMutation.isPending}
                    onDownloadPdf={() => void handleDownloadPdf()}
                    onResendEmail={() => void handleResendEmail()}
                  />
                )}

                <ReplyDraftEditor
                  value={replyDraft}
                  customerEmail={customerEmail}
                  paymentStatus={paymentStatus}
                  serviceFee={serviceFee}
                  totalPrice={pricing.totalPrice}
                  onChangeReply={setReplyDraft}
                  onChangeEmail={setCustomerEmail}
                  onChangePaymentStatus={setPaymentStatus}
                  onChangeServiceFee={setServiceFee}
                  onChangeTotalPrice={setTotalPrice}
                  disabled={!isPendingOrder}
                />

                <StickyActionBar
                  isLocked={isLocked}
                  isPending={isPendingOrder}
                  isSubmitting={approveMutation.isPending}
                  onApprove={() => void handleDecision("APPROVED")}
                  onEditApprove={() => void handleDecision("EDITED_APPROVED")}
                  onReject={() => setRejectOpen(true)}
                />
              </>
            )}
          </Stack>

          <Box
            gridColumn={{ xl: "span 4" }}
            order={{ base: 1, xl: 2 }}
            minW={0}
          >
            <PendingQueueList
              orders={orders}
              selectedOrderId={selectedOrderId}
              isLoading={ordersQuery.isLoading}
              onSelect={handleSelectOrder}
            />
          </Box>
        </SimpleGrid>
      </Stack>

      {detail && (
        <>
          <RejectReasonDialog
            open={rejectOpen}
            orderCode={detail.order.orderCode}
            isSubmitting={rejectMutation.isPending}
            onClose={() => setRejectOpen(false)}
            onConfirm={handleRejectConfirm}
          />

          <Dialog.Root
            open={logDialogOpen}
            onOpenChange={(details) => setLogDialogOpen(details.open)}
            size="lg"
          >
            <Portal>
              <Dialog.Backdrop className="glass-backdrop" />
              <Dialog.Positioner p={{ base: 3, md: 4 }}>
                <Dialog.Content
                  borderRadius="panel"
                  bg="bg.canvas"
                  maxW="680px"
                  w="full"
                  maxH="88dvh"
                  overflowY="auto"
                  className="sheet-scroll"
                  p={{ base: 3.5, md: 4 }}
                >
                  <Dialog.Body p={0}>
                    <AgentReasoningLogPanel
                      steps={detail.agentRun?.stepsLog ?? []}
                      status={detail.agentRun?.status ?? "IDLE"}
                      warnings={detail.agentRun?.warnings ?? []}
                      proposedReply={detail.agentRun?.proposedReply ?? null}
                      compact
                    />
                  </Dialog.Body>
                  <Dialog.Footer pt={3} px={0}>
                    <Button
                      type="button"
                      minH="44px"
                      px={5}
                      rounded="full"
                      variant="plain"
                      className="glass-dash-chip"
                      onClick={() => setLogDialogOpen(false)}
                    >
                      Tutup
                    </Button>
                  </Dialog.Footer>
                </Dialog.Content>
              </Dialog.Positioner>
            </Portal>
          </Dialog.Root>
        </>
      )}
    </MotionBox>
  )
}
