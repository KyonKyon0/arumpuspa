import { Box, Button, Flex, Heading, Skeleton, Stack, Text } from "@chakra-ui/react"
import { Inbox } from "lucide-react"
import type { OrderDTO } from "../../api/types"
import { formatOrderMode, formatRupiah } from "../../utils/format"
import { EmptyStateCard } from "../ui/EmptyStateCard"
import { StatusBadge } from "../ui/StatusBadge"

export interface PendingQueueListProps {
  orders: OrderDTO[]
  selectedOrderId: string | null
  isLoading: boolean
  onSelect: (orderId: string) => void
}

export function PendingQueueList({
  orders,
  selectedOrderId,
  isLoading,
  onSelect,
}: PendingQueueListProps) {
  if (isLoading) {
    return (
      <Stack gap={2.5}>
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} height="86px" borderRadius="18px" />
        ))}
      </Stack>
    )
  }

  if (orders.length === 0) {
    return (
      <EmptyStateCard
        icon={Inbox}
        title="Antrean bersih"
        description="Belum ada pesanan untuk ditinjau. Buka Inbox & Simulator untuk mencoba skenario pesanan baru."
      />
    )
  }

  return (
    <Box className="glass-dash-pane" borderRadius="22px" p={4}>
      <Stack gap={2.5}>
        <Flex align="center" justify="space-between" gap={2} px={1}>
          <Heading as="h2" fontSize="14px" fontWeight="700" color="fg.default">
            Antrean Pesanan
          </Heading>
          <Text fontSize="12px" color="fg.muted" className="tabular-nums">
            {orders.length} total
          </Text>
        </Flex>

        <Flex
          direction={{ base: "row", xl: "column" }}
          gap={2.5}
          className="scroll-rail"
          pb={{ base: 0.5, xl: 0 }}
        >
          {orders.map((order) => {
            const isSelected = order.id === selectedOrderId
            const isPending = order.status === "PENDING_APPROVAL"
            return (
              <Button
                key={order.id}
                type="button"
                variant="plain"
                h="auto"
                p={3}
                minW={{ base: orders.length > 1 ? "236px" : "full", xl: "auto" }}
                w={{ base: orders.length > 1 ? "236px" : "full", xl: "full" }}
                flexShrink={{ base: 0, xl: 1 }}
                textAlign="left"
                justifyContent="flex-start"
                borderRadius="16px"
                bg={
                  isSelected
                    ? "status.safe.bg"
                    : isPending
                      ? "bg.surface"
                      : "bg.subtle"
                }
                borderWidth="1.5px"
                borderColor={
                  isSelected ? "brand.focusRing" : "border.subtle"
                }
                onClick={() => onSelect(order.id)}
                transition="background 150ms ease, border-color 150ms ease"
              >
                <Stack gap={1.5} w="full" whiteSpace="normal">
                  <Flex align="center" justify="space-between" gap={2} wrap="wrap">
                    <Text
                      fontFamily="mono"
                      fontSize="11px"
                      fontWeight="700"
                      color="fg.default"
                    >
                      {order.orderCode}
                    </Text>
                    <StatusBadge variant={order.status} size="sm" />
                  </Flex>

                  <Flex align="center" justify="space-between" gap={2}>
                    <Text fontSize="13px" fontWeight="700" color="fg.default" truncate>
                      {order.customerName}
                    </Text>
                    <Text
                      fontSize="12px"
                      fontWeight="700"
                      color="status.safe.fg"
                      className="tabular-nums"
                      flexShrink={0}
                    >
                      {order.totalPrice > 0 ? formatRupiah(order.totalPrice) : "Terkunci"}
                    </Text>
                  </Flex>

                  <Text fontSize="11px" color="fg.muted" lineClamp={1}>
                    {formatOrderMode(order.orderMode)} · {order.wrappingColor ?? "tanpa wrapping"}
                  </Text>
                </Stack>
              </Button>
            )
          })}
        </Flex>
      </Stack>
    </Box>
  )
}
