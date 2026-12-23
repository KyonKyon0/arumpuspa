import { Badge, Box, Flex, SimpleGrid, Skeleton, Stack, Text } from "@chakra-ui/react"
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
  chipText?: string
  Icon: LucideIcon
  tone: "neutral" | "safe" | "warn" | "danger"
}

const TONE_STYLES = {
  neutral: {
    iconBg: "rgba(30, 36, 27, 0.06)",
    iconColor: "#1E241B",
    chipBg: "bg.subtle",
    chipFg: "fg.muted",
    valueColor: "fg.default",
  },
  safe: {
    iconBg: "status.safe.bg",
    iconColor: "#4A5A35",
    chipBg: "status.safe.bg",
    chipFg: "status.safe.fg",
    valueColor: "fg.default",
  },
  warn: {
    iconBg: "status.warn.bg",
    iconColor: "#7D5A1F",
    chipBg: "status.warn.bg",
    chipFg: "status.warn.fg",
    valueColor: "fg.default",
  },
  danger: {
    iconBg: "status.danger.bg",
    iconColor: "#8E5252",
    chipBg: "status.danger.bg",
    chipFg: "status.danger.fg",
    valueColor: "status.danger.fg",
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
          <Skeleton key={idx} h="132px" borderRadius="22px" />
        ))}
      </SimpleGrid>
    )
  }

  const hasRevenue = revenue > 0
  const netMarginPct = hasRevenue ? (netProfit / revenue) * 100 : 0
  const cogsPct = hasRevenue ? (cogsHpp / revenue) * 100 : 0
  const isNegativeProfit = netProfit < 0
  const isThinMargin = hasRevenue && netProfit >= 0 && netMarginPct < 20

  const metrics: MetricCardConfig[] = [
    {
      key: "revenue",
      label: "Omzet",
      value: formatRupiah(revenue),
      helper: hasRevenue ? "Total penjualan terkonfirmasi" : "Belum ada penjualan tercatat",
      chipText: hasRevenue ? "Terkonfirmasi" : undefined,
      Icon: TrendingUp,
      tone: "safe",
    },
    {
      key: "cogs",
      label: "Total HPP",
      value: formatRupiah(cogsHpp),
      helper: "Modal bahan 30% + overhead Rp2.500",
      chipText: hasRevenue ? `${formatPercent(cogsPct, 0)} omzet` : undefined,
      Icon: PackageMinus,
      tone: "neutral",
    },
    {
      key: "restock",
      label: "Belanja Restock",
      value: formatRupiah(restockExpense),
      helper: restockExpense > 0 ? "Pengeluaran bahan disetujui" : "Belum ada restock disetujui",
      chipText: restockExpense > 0 ? "Disetujui" : "Rp0",
      Icon: ShoppingBag,
      tone: restockExpense > 0 ? "warn" : "neutral",
    },
    {
      key: "profit",
      label: "Laba Bersih",
      value: formatRupiah(netProfit),
      helper: isNegativeProfit
        ? "Pengeluaran melebihi omzet"
        : hasRevenue
          ? "Setelah HPP & belanja restock"
          : "Menunggu transaksi masuk",
      chipText: hasRevenue
        ? `${isNegativeProfit ? "Defisit" : "Margin"} ${formatPercent(netMarginPct)}`
        : undefined,
      Icon: isNegativeProfit ? TrendingDown : Wallet,
      tone: isNegativeProfit ? "danger" : isThinMargin ? "warn" : "safe",
    },
  ]

  return (
    <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} gap={4}>
      {metrics.map(({ key, label, value, helper, chipText, Icon, tone }) => {
        const style = TONE_STYLES[tone]
        return (
          <Box
            key={key}
            className="glass-dash-pane"
            borderRadius="22px"
            p={5}
            display="flex"
            flexDirection="column"
            justifyContent="space-between"
            minH="134px"
          >
            <Flex align="center" justify="space-between" gap={2} mb={4}>
              <Flex align="center" gap={2.5} minW={0}>
                <Flex
                  w="32px"
                  h="32px"
                  align="center"
                  justify="center"
                  borderRadius="10px"
                  bg={style.iconBg}
                  color={style.iconColor}
                  flexShrink={0}
                >
                  <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                </Flex>
                <Text fontSize="13px" fontWeight="600" color="fg.muted" truncate>
                  {label}
                </Text>
              </Flex>

              {chipText && (
                <Badge
                  rounded="8px"
                  px={2}
                  py={0.5}
                  bg={style.chipBg}
                  color={style.chipFg}
                  fontSize="11px"
                  fontWeight="700"
                  textTransform="none"
                  className="tabular-nums"
                  flexShrink={0}
                >
                  {chipText}
                </Badge>
              )}
            </Flex>

            <Stack gap={1}>
              <Text
                fontSize={{ base: "22px", md: "25px" }}
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={style.valueColor}
                className="tabular-nums"
              >
                {value}
              </Text>
              <Text fontSize="12px" color="fg.muted" lineHeight="1.35">
                {helper}
              </Text>
            </Stack>
          </Box>
        )
      })}
    </SimpleGrid>
  )
}
