import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react"
import { ArrowRight, Inbox } from "lucide-react"
import type { OrderDTO, OrderSource } from "../../api/types"
import { EmptyStateCard } from "../../components/ui/EmptyStateCard"
import { StatusBadge } from "../../components/ui/StatusBadge"
import { formatDateTimeID, formatRupiah } from "../../utils/format"

export interface IncomingOrderListProps {
  orders: OrderDTO[]
  isLoading: boolean
  onReviewOrder: (orderId: string) => void
}

const SOURCE_LABEL: Record<OrderSource, string> = {
  PUBLIC_LINK: "Link Bio",
  WEB_PASTE: "Paste Chat",
  SIMULATOR: "Simulator",
  WEBHOOK_N8N: "WhatsApp",
}

export function IncomingOrderList({
  orders,
  isLoading,
  onReviewOrder,
}: IncomingOrderListProps) {
  if (isLoading) {
    return (
      <Stack gap={2.5}>
        {[1, 2].map((i) => (
          <Skeleton key={i} height="92px" borderRadius="18px" />
        ))}
      </Stack>
    )
  }

  if (orders.length === 0) {
    return (
      <EmptyStateCard
        icon={Inbox}
        title="Belum ada pesanan masuk"
        description="Pesanan dari halaman publik /order/:slug, paste chat, atau preset simulator akan muncul di sini."
      />
    )
  }

  return (
    <Box className="glass-dash-pane" borderRadius="22px" p={{ base: 4, md: 5 }}>
      <Stack gap={3}>
        <Flex align="center" justify="space-between" gap={2}>
          <Heading as="h2" fontSize="15px" fontWeight="700" color="fg.default">
            Pesanan Masuk Terbaru
          </Heading>
          <Text fontSize="12px" color="fg.muted" className="tabular-nums">
            {orders.length} pesanan
          </Text>
        </Flex>

        <Stack gap={2.5}>
          {orders.map((order) => (
            <Flex
              key={order.id}
              direction={{ base: "column", sm: "row" }}
              align={{ base: "stretch", sm: "center" }}
              justify="space-between"
              gap={3}
              p={3.5}
              borderRadius="16px"
              bg="bg.surface"
              borderWidth="1px"
              borderColor="border.subtle"
            >
              <Stack gap={1} minW={0} flex="1">
                <Flex align="center" gap={2} wrap="wrap">
                  <Text
                    fontFamily="mono"
                    fontSize="12px"
                    fontWeight="700"
                    color="fg.default"
                  >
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
                    {SOURCE_LABEL[order.source]}
                  </Badge>
                  <StatusBadge variant={order.status} size="sm" />
                </Flex>

                <Text fontSize="13px" fontWeight="600" color="fg.default">
                  {order.customerName} ·{" "}
                  <Text as="span" className="tabular-nums" fontWeight="700">
                    {order.totalPrice > 0 ? formatRupiah(order.totalPrice) : "Perlu harga"}
                  </Text>
                </Text>

                <Text fontSize="12px" color="fg.muted" lineClamp={2}>
                  {order.rawChatText}
                </Text>

                <Text fontSize="11px" color="fg.muted">
                  Ambil: {formatDateTimeID(order.pickupDatetime)}
                </Text>
              </Stack>

              <Button
                type="button"
                size="sm"
                minH="44px"
                px={4}
                rounded="full"
                variant="plain"
                className="glass-dash-chip"
                color="fg.default"
                flexShrink={0}
                onClick={() => onReviewOrder(order.id)}
              >
                <Flex align="center" gap={1.5}>
                  <Text as="span" fontSize="12px" fontWeight="700">
                    {order.status === "PENDING_APPROVAL"
                      ? "Tinjau & Setujui"
                      : "Lihat Detail"}
                  </Text>
                  <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                </Flex>
              </Button>
            </Flex>
          ))}
        </Stack>
      </Stack>
    </Box>
  )
}
