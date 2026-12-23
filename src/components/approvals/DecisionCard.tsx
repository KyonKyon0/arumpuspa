import {
  Alert,
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import { AlertTriangle, Bot, CalendarClock, Sparkles } from "lucide-react"
import {
  formatDateTimeID,
  formatDecimal,
  formatOrderMode,
  formatPercent,
  formatRupiah,
} from "../../utils/format"
import { StatusBadge } from "../ui/StatusBadge"
import { NonCatalogPricingBox } from "./NonCatalogPricingBox"
import type { DecisionCardProps } from "./types"

export function DecisionCard({
  order,
  items,
  catalogById,
  agentRun,
  slotStatus,
  pricing,
  nonCatalogDrafts,
  isLocked,
  onNonCatalogChange,
  onOpenReasoningLog,
}: DecisionCardProps) {
  const warnings = (agentRun?.warnings ?? []).filter(
    (w) => w.code !== "LOW_STOCK_SCRAP_CHECK"
  )
  const wrappingMaterialCost = Math.round(pricing.serviceFee * 0.3)
  const craftLaborValue = Math.round(pricing.serviceFee * 0.7)
  const itemsSubtotal = items.reduce((sum, item) => {
    const draftPrice = Number(nonCatalogDrafts[item.id]?.unitPrice)
    const unit =
      item.isNonCatalog && Number.isFinite(draftPrice) && draftPrice > 0
        ? draftPrice
        : item.unitPrice
    return sum + unit * item.qtyPacks
  }, 0)

  return (
    <Box className="glass-dash-pane" borderRadius="22px" p={{ base: 4, md: 5 }}>
      <Stack gap={4}>
        {/* Order header */}
        <Flex align="flex-start" justify="space-between" gap={3} wrap="wrap">
          <Stack gap={1} minW={0}>
            <Flex align="center" gap={2} wrap="wrap">
              <Text fontFamily="mono" fontSize="13px" fontWeight="700" color="fg.default">
                {order.orderCode}
              </Text>
              <Badge
                rounded="full"
                px={2}
                py={0.5}
                bg="bg.subtle"
                color="fg.muted"
                fontSize="11px"
                textTransform="none"
              >
                {formatOrderMode(order.orderMode)}
              </Badge>
              <StatusBadge variant={order.status} size="sm" />
            </Flex>
            <Heading as="h2" fontSize="18px" fontWeight="700" color="fg.default">
              {order.customerName}
            </Heading>
            <Flex align="center" gap={2} fontSize="12px" color="fg.muted" wrap="wrap">
              <CalendarClock size={14} strokeWidth={1.75} aria-hidden="true" />
              <Text as="span">Ambil: {formatDateTimeID(order.pickupDatetime)}</Text>
              {order.customerContact && <Text as="span">· {order.customerContact}</Text>}
            </Flex>
          </Stack>

          {agentRun && onOpenReasoningLog && (
            <Button
              type="button"
              size="sm"
              minH="40px"
              px={3.5}
              rounded="full"
              variant="plain"
              className="glass-dash-chip"
              color="fg.default"
              onClick={onOpenReasoningLog}
            >
              <Flex align="center" gap={1.5}>
                <Bot size={15} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
                <Text as="span" fontSize="12px" fontWeight="600">
                  Jejak Agen ({agentRun.stepsLog.length})
                </Text>
              </Flex>
            </Button>
          )}
        </Flex>

        {/* Warnings */}
        {warnings.length > 0 && (
          <Stack gap={2}>
            {warnings.map((w, idx) => {
              const isDanger = w.severity === "CRITICAL" || w.severity === "HIGH"
              return (
                <Alert.Root
                  key={`${w.code}-${idx}`}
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
                      {w.code}
                    </Alert.Title>
                    <Alert.Description fontSize="12px" lineHeight="1.45">
                      {w.message}
                    </Alert.Description>
                  </Alert.Content>
                </Alert.Root>
              )
            })}
          </Stack>
        )}

        {/* Non-Catalog Lock Box */}
        <NonCatalogPricingBox
          items={items}
          drafts={nonCatalogDrafts}
          isLocked={isLocked}
          onChange={onNonCatalogChange}
        />

        {/* Buyer demand vs AI composition */}
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
          <Box
            p={3.5}
            borderRadius="16px"
            bg="bg.subtle"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <Text fontSize="11px" fontWeight="700" color="fg.muted" mb={1.5}>
              PERMINTAAN ASLI PEMBELI
            </Text>
            <Text fontSize="13px" color="fg.default" lineHeight="1.55">
              &ldquo;{order.rawChatText}&rdquo;
            </Text>
            {order.cardText && (
              <Text fontSize="12px" color="fg.muted" mt={2}>
                Kartu ucapan: &ldquo;{order.cardText}&rdquo; (Gratis Rp0)
              </Text>
            )}
          </Box>

          <Box
            p={3.5}
            borderRadius="16px"
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <Flex align="center" gap={1.5} mb={2}>
              <Sparkles size={13} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
              <Text fontSize="11px" fontWeight="700" color="status.safe.fg">
                RACIKAN &amp; MATERIAL (DETERMINISTIK)
              </Text>
            </Flex>
            <Stack gap={1.5}>
              {items.map((item) => {
                const catalog = item.catalogItemId
                  ? catalogById[item.catalogItemId]
                  : undefined
                const label = item.customItemName ?? catalog?.name ?? "Item Buket"
                return (
                  <Flex
                    key={item.id}
                    align="center"
                    justify="space-between"
                    gap={2}
                    fontSize="12px"
                  >
                    <Flex align="center" gap={1.5} minW={0}>
                      <Text fontWeight="600" color="fg.default" truncate>
                        {item.qtyPacks}× {label}
                      </Text>
                      {item.isNonCatalog && (
                        <StatusBadge variant="LOCKED" label="Non-Katalog" size="sm" />
                      )}
                    </Flex>
                    <Text fontWeight="600" className="tabular-nums" flexShrink={0}>
                      {item.unitPrice > 0
                        ? formatRupiah(item.unitPrice * item.qtyPacks)
                        : "Belum diisi"}
                    </Text>
                  </Flex>
                )
              })}
              <Box pt={2} mt={1} borderTopWidth="1px" borderColor="border.subtle" fontSize="12px" color="fg.muted">
                <Text>
                  Wrapping ({order.wrappingColor ?? "default"}):{" "}
                  <Text as="span" fontWeight="700" color="fg.default" className="tabular-nums">
                    {formatDecimal(pricing.wrappingLembar)} lembar
                  </Text>{" "}
                  (termasuk buffer 15%)
                </Text>
                <Text>
                  Pita satin:{" "}
                  <Text as="span" fontWeight="700" color="fg.default" className="tabular-nums">
                    {formatDecimal(pricing.ribbonMeters)} m
                  </Text>{" "}
                  · Estimasi kerja:{" "}
                  <Text as="span" fontWeight="700" color="fg.default" className="tabular-nums">
                    {pricing.craftMinutesTotal} mnt
                  </Text>
                </Text>
              </Box>
            </Stack>
          </Box>
        </SimpleGrid>

        {/* Financial breakdown (30% material / 70% craft labor + overhead Rp2.500) */}
        <Box
          p={4}
          borderRadius="16px"
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
        >
          <SimpleGrid columns={{ base: 2, md: 4 }} gap={3}>
            <Stack gap={0.5}>
              <Text fontSize="11px" color="fg.muted" fontWeight="600">
                Total Harga Jual
              </Text>
              <Text fontSize="16px" fontWeight="700" color="fg.default" className="tabular-nums">
                {formatRupiah(pricing.totalPrice)}
              </Text>
            </Stack>

            <Stack gap={0.5}>
              <Text fontSize="11px" color="fg.muted" fontWeight="600">
                Estimasi HPP
              </Text>
              <Text fontSize="16px" fontWeight="700" color="status.danger.fg" className="tabular-nums">
                {formatRupiah(pricing.estimatedHpp)}
              </Text>
            </Stack>

            <Stack gap={0.5}>
              <Text fontSize="11px" color="fg.muted" fontWeight="600">
                Estimasi Laba Bersih
              </Text>
              <Text
                fontSize="16px"
                fontWeight="700"
                color={pricing.estimatedProfit >= 0 ? "status.safe.fg" : "status.danger.fg"}
                className="tabular-nums"
              >
                {formatRupiah(pricing.estimatedProfit)} ({formatPercent(pricing.marginPct, 0)})
              </Text>
            </Stack>

            <Stack gap={0.5}>
              <Text fontSize="11px" color="fg.muted" fontWeight="600">
                Slot Tanggal Ambil
              </Text>
              <Text fontSize="14px" fontWeight="700" color="fg.default" className="tabular-nums">
                {slotStatus
                  ? `${slotStatus.bookedBouquets}/${slotStatus.maxBouquets} buket`
                  : "Tersedia"}
              </Text>
              {slotStatus && (
                <Text fontSize="11px" color="fg.muted" className="tabular-nums">
                  {slotStatus.bookedMinutes}/{slotStatus.maxCraftMinutes} menit
                </Text>
              )}
            </Stack>
          </SimpleGrid>

          <Stack
            gap={1.5}
            mt={3}
            pt={3}
            borderTopWidth="1px"
            borderColor="border.subtle"
            fontSize="12px"
          >
            <Text fontSize="11px" fontWeight="700" color="fg.muted" mb={0.5}>
              RINCIAN BIAYA
            </Text>
            <Flex justify="space-between" gap={2}>
              <Text color="fg.muted">Subtotal bunga &amp; filler</Text>
              <Text fontWeight="600" color="fg.default" className="tabular-nums">
                {formatRupiah(itemsSubtotal)}
              </Text>
            </Flex>
            <Flex justify="space-between" gap={2}>
              <Text color="fg.muted">
                Biaya jasa &amp; wrapping (30% bahan{" "}
                {formatRupiah(wrappingMaterialCost)} · 70% jasa{" "}
                {formatRupiah(craftLaborValue)})
              </Text>
              <Text fontWeight="600" color="fg.default" className="tabular-nums">
                {formatRupiah(pricing.serviceFee)}
              </Text>
            </Flex>
            {order.cardText && (
              <Flex justify="space-between" gap={2}>
                <Text color="fg.muted">Kartu ucapan</Text>
                <Text fontWeight="600" color="status.safe.fg" className="tabular-nums">
                  Gratis (Rp0)
                </Text>
              </Flex>
            )}
            <Flex justify="space-between" gap={2}>
              <Text color="fg.muted">Overhead tetap (masuk HPP)</Text>
              <Text fontWeight="600" color="fg.muted" className="tabular-nums">
                {formatRupiah(order.overheadFee)}
              </Text>
            </Flex>
            <Flex
              justify="space-between"
              gap={2}
              pt={2}
              mt={0.5}
              borderTopWidth="1px"
              borderStyle="dashed"
              borderColor="border.subtle"
            >
              <Text fontWeight="700" color="fg.default">
                Total Tagihan Pembeli
              </Text>
              <Text fontWeight="700" color="fg.default" className="tabular-nums">
                {formatRupiah(itemsSubtotal + pricing.serviceFee)}
              </Text>
            </Flex>
          </Stack>
        </Box>
      </Stack>
    </Box>
  )
}
