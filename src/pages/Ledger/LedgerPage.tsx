import {
  Alert,
  Box,
  Button,
  Flex,
  Heading,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import { AlertCircle, RefreshCw } from "lucide-react"
import { motion } from "motion/react"
import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  downloadOrderInvoicePdf,
  useLedgerOrders,
  useLedgerSummary,
  useResendOrderEmail,
} from "../../api/hooks/ledger"
import { buildSimulatedPaymentPath } from "../../api/hooks/publicPayment"
import type { OrderDTO, PaymentStatus } from "../../api/types"
import { toaster } from "../../components/ui/Toaster"
import { formatPercent, formatRupiah } from "../../utils/format"
import { LedgerEntriesTable } from "./LedgerEntriesTable"
import { ProductionSlotsPanel } from "./ProductionSlotsPanel"
import { SummaryMetricCards } from "./SummaryMetricCards"

const MotionBox = motion.create(Box)

type PaymentFilter = "ALL" | PaymentStatus

const PAYMENT_FILTERS: { id: PaymentFilter; label: string }[] = [
  { id: "ALL", label: "Semua" },
  { id: "PAID", label: "Lunas" },
  { id: "DP", label: "DP" },
  { id: "UNPAID", label: "Belum Bayar" },
]

export function LedgerPage() {
  const navigate = useNavigate()
  const ledgerQuery = useLedgerSummary()
  const ordersQuery = useLedgerOrders()
  const resendMutation = useResendOrderEmail()
  const [resendingOrderId, setResendingOrderId] = useState<string | null>(null)
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("ALL")

  const orderById = useMemo<Record<string, OrderDTO>>(() => {
    const map: Record<string, OrderDTO> = {}
    for (const order of ordersQuery.data?.orders ?? []) {
      map[order.id] = order
    }
    return map
  }, [ordersQuery.data])

  const filteredEntries = useMemo(() => {
    const all = ledgerQuery.data?.entries ?? []
    if (paymentFilter === "ALL") return all
    return all.filter((entry) => {
      if (!entry.orderId) return false
      const order = orderById[entry.orderId]
      return order?.paymentStatus === paymentFilter
    })
  }, [ledgerQuery.data, orderById, paymentFilter])

  const handleRefresh = () => {
    void Promise.all([ledgerQuery.refetch(), ordersQuery.refetch()])
  }

  const handleDownloadInvoice = async (orderId: string) => {
    const orderCode = orderById[orderId]?.orderCode
    try {
      await downloadOrderInvoicePdf(orderId, orderCode)
      toaster.create({
        title: "Nota PDF diunduh",
        description: orderCode ? `Berkas Nota-${orderCode}.pdf siap dibuka.` : undefined,
        type: "success",
      })
    } catch (error) {
      toaster.create({
        title: "Belum bisa mengunduh Nota PDF",
        description:
          error instanceof Error ? error.message : "Periksa koneksi lalu coba lagi.",
        type: "info",
      })
    }
  }

  const handleResendEmail = async (orderId: string) => {
    setResendingOrderId(orderId)
    try {
      const result = await resendMutation.mutateAsync(orderId)
      if (result.emailStatus === "SENT") {
        toaster.create({
          title: "Email nota terkirim",
          description: "Salinan Nota PDF telah dikirim ulang ke pembeli.",
          type: "success",
        })
      } else {
        toaster.create({
          title: "Pengiriman email belum berhasil",
          description: "Status pesanan tetap terkonfirmasi. Anda dapat mencoba kirim ulang.",
          type: "warning",
        })
      }
    } catch (error) {
      toaster.create({
        title: "Gagal mengirim ulang email",
        description: error instanceof Error ? error.message : "Silakan coba lagi sebentar.",
        type: "error",
      })
    } finally {
      setResendingOrderId(null)
    }
  }

  const handleOpenPaymentLink = (order: OrderDTO) => {
    if (order.paymentUrl) {
      try {
        const parsed = new URL(order.paymentUrl, window.location.origin)
        navigate(`${parsed.pathname}${parsed.search}`)
        return
      } catch {
        // Fallback to relative helper below
      }
    }
    navigate(buildSimulatedPaymentPath(order.orderCode))
  }

  const handleCopyPaymentLink = async (order: OrderDTO) => {
    const url =
      order.paymentUrl ||
      `${window.location.origin}${buildSimulatedPaymentPath(order.orderCode)}`
    try {
      await navigator.clipboard.writeText(url)
      toaster.create({
        title: "Link pembayaran disalin",
        description: `Tautan simulasi QR untuk ${order.orderCode} siap dibagikan.`,
        type: "success",
      })
    } catch {
      toaster.create({
        title: "Gagal menyalin link",
        description: "Buka langsung tombol Link Bayar untuk melihat halaman pembayaran.",
        type: "warning",
      })
    }
  }

  const isRefreshing = ledgerQuery.isFetching || ordersQuery.isFetching
  const summary = ledgerQuery.data

  const revenue = summary?.revenue ?? 0
  const cogsHpp = summary?.cogsHpp ?? 0
  const restockExpense = summary?.restockExpense ?? 0
  const netProfit = summary?.netProfit ?? 0
  const barTotal = Math.max(1, cogsHpp + restockExpense + Math.max(0, netProfit))
  const cogsShare = Math.round((cogsHpp / barTotal) * 100)
  const restockShare = Math.round((restockExpense / barTotal) * 100)
  const profitShare = Math.max(0, 100 - cogsShare - restockShare)

  return (
    <MotionBox
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
      w="full"
    >
      <Stack gap={5}>
        {/* Mobile-only title (desktop uses DashboardTopbar) + Filter & Refresh bar */}
        <Flex
          align={{ base: "flex-start", md: "center" }}
          justify="space-between"
          gap={3}
          wrap="wrap"
        >
          <Stack display={{ base: "flex", lg: "none" }} gap={0.5}>
            <Heading as="h1" fontSize="22px" fontWeight="700" color="fg.default">
              Pembukuan &amp; Slot
            </Heading>
            <Text fontSize="13px" color="fg.muted">
              Omzet, HPP, restock, Nota PDF, dan kapasitas harian.
            </Text>
          </Stack>

          {/* Segmented Payment Status Filter (horizontal swipe rail on mobile) */}
          <Flex
            role="tablist"
            aria-label="Filter status pembayaran"
            p={1}
            borderRadius="13px"
            className="dash-well scroll-rail"
            gap={1}
            flexWrap="nowrap"
            maxW="full"
            w={{ base: "full", sm: "fit-content" }}
          >
            {PAYMENT_FILTERS.map((opt) => {
              const active = paymentFilter === opt.id
              return (
                <Button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  position="relative"
                  size="sm"
                  minH="38px"
                  px={3.5}
                  flexShrink={0}
                  rounded="10px"
                  variant="plain"
                  bg="transparent"
                  color={active ? "fg.default" : "fg.muted"}
                  fontSize="12px"
                  fontWeight={active ? "700" : "600"}
                  whiteSpace="nowrap"
                  onClick={() => setPaymentFilter(opt.id)}
                  css={{
                    transition:
                      "color 150ms cubic-bezier(0.23, 1, 0.32, 1), transform 140ms cubic-bezier(0.23, 1, 0.32, 1)",
                    "&:active": { transform: "scale(0.95)" },
                  }}
                  _focusVisible={{
                    outline: "2px solid",
                    outlineColor: "brand.focusRing",
                    outlineOffset: "2px",
                  }}
                >
                  {active && (
                    <MotionBox
                      layoutId="ledger-payment-filter-pill"
                      position="absolute"
                      inset={0}
                      rounded="10px"
                      bg="bg.surface"
                      boxShadow="soft"
                      transition={{ type: "spring", duration: 0.38, bounce: 0.16 }}
                      zIndex={0}
                    />
                  )}
                  <Box as="span" position="relative" zIndex={1}>
                    {opt.label}
                  </Box>
                </Button>
              )
            })}
          </Flex>

          <Button
            type="button"
            minH="44px"
            px={4}
            rounded="13px"
            variant="plain"
            className="glass-dash-chip"
            color="fg.default"
            loading={isRefreshing && !ledgerQuery.isLoading}
            onClick={handleRefresh}
            _focusVisible={{
              outline: "2px solid",
              outlineColor: "brand.focusRing",
              outlineOffset: "2px",
            }}
          >
            <Flex align="center" gap={2}>
              <RefreshCw size={15} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
              <Text as="span" fontSize="13px" fontWeight="600">
                Muat Ulang
              </Text>
            </Flex>
          </Button>
        </Flex>

        {ledgerQuery.isError && (
          <Alert.Root
            status="error"
            bg="status.danger.bg"
            color="status.danger.fg"
            borderWidth="1px"
            borderColor="status.danger.border"
            borderRadius="card"
            role="alert"
          >
            <AlertCircle size={18} strokeWidth={1.75} aria-hidden="true" />
            <Alert.Content>
              <Flex
                align={{ base: "flex-start", sm: "center" }}
                justify="space-between"
                gap={3}
                wrap="wrap"
              >
                <Stack gap={0.5}>
                  <Alert.Title fontSize="13px" fontWeight="700">
                    Gagal memuat ringkasan pembukuan
                  </Alert.Title>
                  <Alert.Description fontSize="12px">
                    {ledgerQuery.error?.message ?? "Periksa koneksi lalu coba lagi."}
                  </Alert.Description>
                </Stack>
                <Button
                  type="button"
                  size="sm"
                  minH="44px"
                  px={4}
                  rounded="full"
                  bg="brand.solid"
                  color="white"
                  onClick={handleRefresh}
                >
                  Coba Lagi
                </Button>
              </Flex>
            </Alert.Content>
          </Alert.Root>
        )}

        <SummaryMetricCards
          revenue={revenue}
          cogsHpp={cogsHpp}
          restockExpense={restockExpense}
          netProfit={netProfit}
          isLoading={ledgerQuery.isLoading}
        />

        <SimpleGrid columns={{ base: 1, xl: 12 }} gap={5} alignItems="start">
          <Stack gridColumn={{ xl: "span 8" }} gap={4} minW={0}>
            {!ledgerQuery.isLoading && revenue > 0 && (
              <Box className="glass-dash-pane" borderRadius="22px" p={{ base: 4, md: 5 }}>
                <Stack gap={3}>
                  <Flex align="center" justify="space-between" gap={2} wrap="wrap">
                    <Stack gap={0}>
                      <Heading as="h2" fontSize="15px" fontWeight="700" color="fg.default">
                        Komposisi Pendapatan
                      </Heading>
                      <Text fontSize="12px" color="fg.muted">
                        Perbandingan HPP bahan, belanja restock, dan laba bersih
                      </Text>
                    </Stack>
                    <Text fontSize="13px" fontWeight="700" color="status.safe.fg" className="tabular-nums">
                      Margin {formatPercent((netProfit / revenue) * 100)}
                    </Text>
                  </Flex>

                  <Flex gap={1} h="10px" w="full" borderRadius="pill" overflow="hidden" bg="bg.subtle">
                    {cogsShare > 0 && (
                      <Box flex={`${cogsShare} 0 0%`} bg="garden.rose" borderRadius="4px" />
                    )}
                    {restockShare > 0 && (
                      <Box flex={`${restockShare} 0 0%`} bg="garden.ochreDeep" borderRadius="4px" />
                    )}
                    {profitShare > 0 && (
                      <Box flex={`${profitShare} 0 0%`} bg="garden.sage" borderRadius="4px" />
                    )}
                  </Flex>

                  <Flex align="center" gap={{ base: 3, md: 5 }} wrap="wrap" fontSize="12px">
                    <Flex align="center" gap={1.5}>
                      <Box w="8px" h="8px" borderRadius="full" bg="garden.rose" />
                      <Text color="fg.muted">HPP Bahan</Text>
                      <Text fontWeight="700" className="tabular-nums">
                        {formatRupiah(cogsHpp)}
                      </Text>
                    </Flex>
                    <Flex align="center" gap={1.5}>
                      <Box w="8px" h="8px" borderRadius="full" bg="garden.ochreDeep" />
                      <Text color="fg.muted">Restock</Text>
                      <Text fontWeight="700" className="tabular-nums">
                        {formatRupiah(restockExpense)}
                      </Text>
                    </Flex>
                    <Flex align="center" gap={1.5}>
                      <Box w="8px" h="8px" borderRadius="full" bg="garden.sage" />
                      <Text color="fg.muted">Laba Bersih</Text>
                      <Text fontWeight="700" color="status.safe.fg" className="tabular-nums">
                        {formatRupiah(netProfit)}
                      </Text>
                    </Flex>
                  </Flex>
                </Stack>
              </Box>
            )}

            <Flex align="center" justify="space-between" gap={2} wrap="wrap">
              <Heading as="h2" fontSize="16px" fontWeight="700" color="fg.default">
                Riwayat Transaksi
              </Heading>
              {summary && (
                <Text fontSize="12px" color="fg.muted" className="tabular-nums">
                  {filteredEntries.length} dari {summary.entries.length} entri
                </Text>
              )}
            </Flex>

            <LedgerEntriesTable
              entries={filteredEntries}
              orderById={orderById}
              isLoading={ledgerQuery.isLoading}
              onDownloadInvoice={handleDownloadInvoice}
              onResendEmail={handleResendEmail}
              onOpenPaymentLink={handleOpenPaymentLink}
              onCopyPaymentLink={(order) => void handleCopyPaymentLink(order)}
              resendingOrderId={resendingOrderId}
            />
          </Stack>

          <Box gridColumn={{ xl: "span 4" }} minW={0}>
            <ProductionSlotsPanel
              slots={summary?.slots ?? []}
              isLoading={ledgerQuery.isLoading}
            />
          </Box>
        </SimpleGrid>
      </Stack>
    </MotionBox>
  )
}
