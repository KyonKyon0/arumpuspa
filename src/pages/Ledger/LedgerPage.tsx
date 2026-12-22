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
import {
  downloadOrderInvoicePdf,
  useLedgerOrders,
  useLedgerSummary,
  useResendOrderEmail,
} from "../../api/hooks/ledger"
import type { OrderDTO } from "../../api/types"
import { toaster } from "../../components/ui/Toaster"
import { LedgerEntriesTable } from "./LedgerEntriesTable"
import { ProductionSlotsPanel } from "./ProductionSlotsPanel"
import { SummaryMetricCards } from "./SummaryMetricCards"

const MotionBox = motion.create(Box)

export function LedgerPage() {
  const ledgerQuery = useLedgerSummary()
  const ordersQuery = useLedgerOrders()
  const resendMutation = useResendOrderEmail()
  const [resendingOrderId, setResendingOrderId] = useState<string | null>(null)

  const orderById = useMemo<Record<string, OrderDTO>>(() => {
    const map: Record<string, OrderDTO> = {}
    for (const order of ordersQuery.data?.orders ?? []) {
      map[order.id] = order
    }
    return map
  }, [ordersQuery.data])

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

  const isRefreshing = ledgerQuery.isFetching || ordersQuery.isFetching
  const summary = ledgerQuery.data

  return (
    <MotionBox
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
      maxW="1240px"
    >
      <Stack gap={6}>
        {/* Page header */}
        <Flex align={{ base: "flex-start", sm: "center" }} justify="space-between" gap={3} wrap="wrap">
          <Stack gap={1}>
            <Heading as="h1" fontSize={{ base: "22px", md: "28px" }} fontWeight="700" color="fg.default">
              Pembukuan &amp; Slot Produksi
            </Heading>
            <Text fontSize="14px" color="fg.muted">
              Ringkasan omzet, HPP bahan, belanja restock, Nota PDF, dan kapasitas harian toko.
            </Text>
          </Stack>

          <Button
            type="button"
            minH="44px"
            px={4}
            rounded="full"
            variant="outline"
            className="glass-btn-light"
            borderColor="border.subtle"
            color="fg.default"
            loading={isRefreshing && !ledgerQuery.isLoading}
            onClick={handleRefresh}
            _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
          >
            <Flex align="center" gap={2}>
              <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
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
              <Flex align={{ base: "flex-start", sm: "center" }} justify="space-between" gap={3} wrap="wrap">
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
                  minH="40px"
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
          revenue={summary?.revenue ?? 0}
          cogsHpp={summary?.cogsHpp ?? 0}
          restockExpense={summary?.restockExpense ?? 0}
          netProfit={summary?.netProfit ?? 0}
          isLoading={ledgerQuery.isLoading}
        />

        <SimpleGrid columns={{ base: 1, xl: 12 }} gap={5} alignItems="start">
          <Stack gridColumn={{ xl: "span 8" }} gap={3} minW={0}>
            <Flex align="center" justify="space-between" gap={2} wrap="wrap">
              <Heading as="h2" fontSize="17px" fontWeight="700" color="fg.default">
                Riwayat Transaksi
              </Heading>
              {summary && (
                <Text fontSize="12px" color="fg.muted" className="tabular-nums">
                  {summary.entries.length} entri tercatat
                </Text>
              )}
            </Flex>

            <LedgerEntriesTable
              entries={summary?.entries ?? []}
              orderById={orderById}
              isLoading={ledgerQuery.isLoading}
              onDownloadInvoice={handleDownloadInvoice}
              onResendEmail={handleResendEmail}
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
