import { Badge, Box, Flex, SimpleGrid, Skeleton, Stack, Text } from "@chakra-ui/react"
import { motion } from "motion/react"
import {
  PackageMinus,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react"
import { formatPercent, formatRupiah } from "../../utils/format"

const MotionBox = motion.create(Box)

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
      <SimpleGrid columns={{ base: 2, xl: 4 }} gap={{ base: 3, md: 4 }}>
        {[0, 1, 2, 3].map((idx) => (
          <Skeleton key={idx} h={{ base: "118px", md: "132px" }} borderRadius="20px" />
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
    <SimpleGrid columns={{ base: 2, xl: 4 }} gap={{ base: 3, md: 4 }}>
      {metrics.map(({ key, label, value, helper, chipText, Icon, tone }, idx) => {
        const style = TONE_STYLES[tone]
        return (
          <MotionBox
            key={key}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: 0.28,
              delay: idx * 0.05,
              ease: [0.23, 1, 0.32, 1],
            }}
            className="glass-dash-pane"
            borderRadius={{ base: "18px", md: "22px" }}
            p={{ base: 3.5, md: 5 }}
            display="flex"
            flexDirection="column"
            justifyContent="space-between"
            minH={{ base: "116px", md: "134px" }}
            minW={0}
          >
            <Flex
              align="center"
              justify="space-between"
              gap={1.5}
              mb={{ base: 2.5, md: 4 }}
              wrap="wrap"
            >
              <Flex align="center" gap={2} minW={0}>
                <Flex
                  w={{ base: "28px", md: "32px" }}
                  h={{ base: "28px", md: "32px" }}
                  align="center"
                  justify="center"
                  borderRadius="10px"
                  bg={style.iconBg}
                  color={style.iconColor}
                  flexShrink={0}
                >
                  <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                </Flex>
                <Text fontSize={{ base: "12px", md: "13px" }} fontWeight="600" color="fg.muted" truncate>
                  {label}
                </Text>
              </Flex>

              {chipText && (
                <Badge
                  display={{ base: "none", sm: "inline-flex" }}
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

            <Stack gap={1} minW={0}>
              <Text
                fontSize={{ base: "17px", sm: "21px", md: "25px" }}
                fontWeight="700"
                letterSpacing="-0.025em"
                lineHeight="1.15"
                color={style.valueColor}
                className="tabular-nums"
                truncate
              >
                {value}
              </Text>
              <Text fontSize={{ base: "11px", md: "12px" }} color="fg.muted" lineHeight="1.35" lineClamp={2}>
                {helper}
              </Text>
            </Stack>
          </MotionBox>
        )
      })}
    </SimpleGrid>
  )
}
