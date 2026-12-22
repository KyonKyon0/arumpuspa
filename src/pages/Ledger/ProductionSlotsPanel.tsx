import {
  Card,
  Flex,
  Heading,
  Progress,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react"
import { CalendarCheck, Clock3, StickyNote } from "lucide-react"
import type { ProductionSlotDTO } from "../../api/types"
import { StatusBadge } from "../../components/ui/StatusBadge"
import { formatDateID, formatPercent } from "../../utils/format"

function getUsageTone(used: number, max: number): {
  pct: number
  clampedPct: number
  rangeBg: string
  badgeVariant: "SAFE" | "WARNING" | "FAILED"
  badgeLabel: string
} {
  const safeMax = max > 0 ? max : 1
  const pct = (used / safeMax) * 100
  const clampedPct = Math.min(100, Math.max(0, Math.round(pct)))

  if (used >= max && max > 0) {
    return {
      pct,
      clampedPct,
      rangeBg: "garden.roseDeep",
      badgeVariant: "FAILED",
      badgeLabel: "Penuh",
    }
  }
  if (pct >= 75) {
    return {
      pct,
      clampedPct,
      rangeBg: "garden.ochreDeep",
      badgeVariant: "WARNING",
      badgeLabel: "Hampir Penuh",
    }
  }
  return {
    pct,
    clampedPct,
    rangeBg: "garden.sage",
    badgeVariant: "SAFE",
    badgeLabel: "Tersedia",
  }
}

export interface ProductionSlotsPanelProps {
  slots: ProductionSlotDTO[]
  isLoading?: boolean
}

export function ProductionSlotsPanel({
  slots,
  isLoading = false,
}: ProductionSlotsPanelProps) {
  if (isLoading) {
    return <Skeleton h="180px" borderRadius="card" />
  }

  return (
    <Card.Root
      bg="bg.surface"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="card"
      boxShadow="soft"
      p={{ base: 4, md: 5 }}
    >
      <Stack gap={4}>
        <Flex align="center" justify="space-between" gap={2} wrap="wrap">
          <Flex align="center" gap={2}>
            <CalendarCheck size={18} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
            <Heading as="h2" fontSize="16px" fontWeight="700" color="fg.default">
              Kapasitas Produksi Harian
            </Heading>
          </Flex>
          <Text fontSize="12px" color="fg.muted">
            Batas buket &amp; menit kerja per tanggal
          </Text>
        </Flex>

        {slots.length === 0 ? (
          <Text fontSize="13px" color="fg.muted">
            Belum ada slot harian terjadwal. Kapasitas default toko akan digunakan saat pesanan
            masuk.
          </Text>
        ) : (
          <Stack gap={4}>
            {slots.map((slot) => {
              const bouquet = getUsageTone(slot.bookedBouquets, slot.maxBouquets)
              const minutes = getUsageTone(slot.bookedMinutes, slot.maxCraftMinutes)
              const overallBadge =
                bouquet.badgeVariant === "FAILED" || minutes.badgeVariant === "FAILED"
                  ? { variant: "FAILED" as const, label: "Penuh" }
                  : bouquet.badgeVariant === "WARNING" || minutes.badgeVariant === "WARNING"
                    ? { variant: "WARNING" as const, label: "Hampir Penuh" }
                    : { variant: "SAFE" as const, label: "Tersedia" }

              return (
                <Stack
                  key={slot.id}
                  gap={3}
                  p={4}
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  borderRadius="16px"
                >
                  <Flex align="center" justify="space-between" gap={2} wrap="wrap">
                    <Text fontSize="14px" fontWeight="700" color="fg.default" className="tabular-nums">
                      {formatDateID(slot.slotDate)}
                    </Text>
                    <StatusBadge variant={overallBadge.variant} label={overallBadge.label} />
                  </Flex>

                  <Stack gap={2.5}>
                    <Stack gap={1}>
                      <Flex align="center" justify="space-between" gap={2}>
                        <Text fontSize="12px" fontWeight="600" color="fg.muted">
                          Kuota Buket
                        </Text>
                        <Text fontSize="12px" fontWeight="700" color="fg.default" className="tabular-nums">
                          {slot.bookedBouquets} / {slot.maxBouquets} buket ({formatPercent(bouquet.pct, 0)})
                        </Text>
                      </Flex>
                      <Progress.Root
                        value={bouquet.clampedPct}
                        size="sm"
                        aria-label={`Kuota buket ${formatDateID(slot.slotDate)}`}
                      >
                        <Progress.Track bg="garden.sageSoft" borderRadius="pill" h="8px">
                          <Progress.Range bg={bouquet.rangeBg} borderRadius="pill" />
                        </Progress.Track>
                      </Progress.Root>
                    </Stack>

                    <Stack gap={1}>
                      <Flex align="center" justify="space-between" gap={2}>
                        <Flex align="center" gap={1.5}>
                          <Clock3 size={13} strokeWidth={1.75} color="#4E5649" aria-hidden="true" />
                          <Text fontSize="12px" fontWeight="600" color="fg.muted">
                            Menit Merangkai
                          </Text>
                        </Flex>
                        <Text fontSize="12px" fontWeight="700" color="fg.default" className="tabular-nums">
                          {slot.bookedMinutes} / {slot.maxCraftMinutes} menit ({formatPercent(minutes.pct, 0)})
                        </Text>
                      </Flex>
                      <Progress.Root
                        value={minutes.clampedPct}
                        size="sm"
                        aria-label={`Menit merangkai ${formatDateID(slot.slotDate)}`}
                      >
                        <Progress.Track bg="garden.sageSoft" borderRadius="pill" h="8px">
                          <Progress.Range bg={minutes.rangeBg} borderRadius="pill" />
                        </Progress.Track>
                      </Progress.Root>
                    </Stack>
                  </Stack>

                  {slot.notes && (
                    <Flex align="center" gap={1.5} color="fg.muted">
                      <StickyNote size={13} strokeWidth={1.75} aria-hidden="true" />
                      <Text fontSize="12px">{slot.notes}</Text>
                    </Flex>
                  )}
                </Stack>
              )
            })}
          </Stack>
        )}
      </Stack>
    </Card.Root>
  )
}
