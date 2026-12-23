import { Box, Flex } from "@chakra-ui/react"
import { formatPercent } from "../../utils/format"
import { KpiRing } from "../ui/KpiRing"
import type { ApprovalPricingSummary } from "./types"

export interface KpiRingsBarProps {
  pricing: ApprovalPricingSummary
}

export function KpiRingsBar({ pricing }: KpiRingsBarProps) {
  const marginTone =
    pricing.marginPct >= pricing.targetMarginPct
      ? "safe"
      : pricing.marginPct >= pricing.targetMarginPct - 10
        ? "warn"
        : "danger"

  const stockTone =
    pricing.stockReadyPct >= 90
      ? "safe"
      : pricing.stockReadyPct >= 60
        ? "warn"
        : "danger"

  const slotTone =
    pricing.slotUsedPct <= 75
      ? "safe"
      : pricing.slotUsedPct < 100
        ? "warn"
        : "danger"

  return (
    <Box className="glass-dash-pane" borderRadius="22px" p={{ base: 4, md: 5 }}>
      <Flex gap={{ base: 4, md: 8 }} wrap="wrap" align="center" justify="space-between">
        <KpiRing
          label="Estimasi Margin"
          value={Math.max(0, Math.min(100, pricing.marginPct))}
          valueText={formatPercent(pricing.marginPct, 0)}
          caption={`Target toko ${pricing.targetMarginPct}%`}
          tone={marginTone}
        />
        <KpiRing
          label="Kesiapan Stok"
          value={pricing.stockReadyPct}
          caption="Termasuk buffer 15%"
          tone={stockTone}
        />
        <KpiRing
          label="Beban Slot Hari Ambil"
          value={pricing.slotUsedPct}
          caption={
            pricing.slotUsedPct >= 100
              ? "Kapasitas hampir/penuh"
              : "Slot masih tersedia"
          }
          tone={slotTone}
        />
      </Flex>
    </Box>
  )
}
