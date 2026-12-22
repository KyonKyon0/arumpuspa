import { Card, Flex, SimpleGrid, Skeleton, Stack, Text } from "@chakra-ui/react"
import {
  PackageMinus,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react"
import { formatPercent, formatRupiah } from "../../utils/format"

export interface SummaryMetricCardsProps {
  revenue: number
  cogsHpp: number
  restockExpense: number
  netProfit: number
  isLoading?: boolean
}

interface MetricCardConfig {
  key: string
  label: string
  value: string
  helper: string
  Icon: LucideIcon
  tone: "neutral" | "safe" | "warn" | "danger"
}

const TONE_STYLES = {
  neutral: {
    cardBg: "bg.surface",
    borderColor: "border.subtle",
    iconBg: "bg.subtle",
    iconColor: "fg.default",
    valueColor: "fg.default",
    helperColor: "fg.muted",
  },
  safe: {
    cardBg: "status.safe.bg",
    borderColor: "border.subtle",
    iconBg: "bg.surface",
    iconColor: "status.safe.fg",
    valueColor: "fg.default",
    helperColor: "status.safe.fg",
  },
  warn: {
    cardBg: "status.warn.bg",
    borderColor: "status.warn.border",
    iconBg: "bg.surface",
    iconColor: "status.warn.fg",
    valueColor: "fg.default",
    helperColor: "status.warn.fg",
  },
  danger: {
    cardBg: "status.danger.bg",
    borderColor: "status.danger.border",
    iconBg: "bg.surface",
    iconColor: "status.danger.fg",
    valueColor: "status.danger.fg",
    helperColor: "status.danger.fg",
  },
} as const

export function SummaryMetricCards({
  revenue,
  cogsHpp,
  restockExpense,
  netProfit,
  isLoading = false,
}: SummaryMetricCardsProps) {
  if (isLoading) {
    return (
      <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} gap={4}>
        {[0, 1, 2, 3].map((idx) => (
          <Skeleton key={idx} h="124px" borderRadius="card" />
        ))}
      </SimpleGrid>
    )
  }

  const hasRevenue = revenue > 0
  const netMarginPct = hasRevenue ? (netProfit / revenue) * 100 : 0
  const isNegativeProfit = netProfit < 0
  const isThinMargin = hasRevenue && netProfit >= 0 && netMarginPct < 20

  const metrics: MetricCardConfig[] = [
    {
      key: "revenue",
      label: "Omzet",
      value: formatRupiah(revenue),
      helper: hasRevenue ? "Total penjualan terkonfirmasi" : "Belum ada penjualan tercatat",
      Icon: TrendingUp,
      tone: "neutral",
    },
    {
      key: "cogs",
      label: "Total HPP",
      value: formatRupiah(cogsHpp),
      helper: "Modal bahan 30% + overhead Rp2.500",
      Icon: PackageMinus,
      tone: "neutral",
    },
    {
      key: "restock",
      label: "Belanja Restock",
      value: formatRupiah(restockExpense),
      helper: restockExpense > 0 ? "Pengeluaran bahan disetujui" : "Belum ada restock disetujui",
      Icon: ShoppingBag,
      tone: restockExpense > 0 ? "warn" : "neutral",
    },
    {
      key: "profit",
      label: "Laba Bersih",
      value: formatRupiah(netProfit),
      helper: isNegativeProfit
        ? `Defisit (${formatPercent(netMarginPct)})`
        : hasRevenue
          ? `Margin bersih ${formatPercent(netMarginPct)}`
          : "Menunggu transaksi masuk",
      Icon: isNegativeProfit ? TrendingDown : Wallet,
      tone: isNegativeProfit ? "danger" : isThinMargin ? "warn" : "safe",
    },
  ]

  return (
    <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} gap={4}>
      {metrics.map(({ key, label, value, helper, Icon, tone }) => {
        const style = TONE_STYLES[tone]
        return (
          <Card.Root
            key={key}
            bg={style.cardBg}
            borderWidth="1px"
            borderColor={style.borderColor}
            borderRadius="card"
            boxShadow="soft"
            p={5}
          >
            <Stack gap={3}>
              <Flex align="center" justify="space-between" gap={2}>
                <Text fontSize="13px" fontWeight="600" color="fg.muted">
                  {label}
                </Text>
                <Flex
                  w="34px"
                  h="34px"
                  align="center"
                  justify="center"
                  borderRadius="pill"
                  bg={style.iconBg}
                  color={style.iconColor}
                  borderWidth="1px"
                  borderColor="border.subtle"
                  flexShrink={0}
                >
                  <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                </Flex>
              </Flex>

              <Stack gap={1}>
                <Text
                  fontSize={{ base: "22px", md: "24px" }}
                  fontWeight="700"
                  lineHeight="1.15"
                  color={style.valueColor}
                  className="tabular-nums"
                >
                  {value}
                </Text>
                <Text fontSize="12px" color={style.helperColor} lineHeight="1.35">
                  {helper}
                </Text>
              </Stack>
            </Stack>
          </Card.Root>
        )
      })}
    </SimpleGrid>
  )
}
