import { Box, Button, Flex, Heading, Stack, Text } from "@chakra-ui/react"
import { Bell, Calendar, Store } from "lucide-react"
import { Link as RouterLink, useLocation } from "react-router-dom"
import type { StoreDTO, UserDTO } from "../../api/types"
import { DefaultAvatar } from "../ui/DefaultAvatar"

const ROUTE_META: Record<string, { title: string; subtitle: string }> = {
  "/admin/inbox": {
    title: "Inbox & Simulator",
    subtitle: "Pesan masuk WhatsApp, link bio, dan jejak penalaran agen",
  },
  "/admin/approvals": {
    title: "Approval Gate",
    subtitle: "Tinjau racikan, cek margin & stok sebelum kunci pesanan",
  },
  "/admin/inventory": {
    title: "Stok & Katalog",
    subtitle: "Bahan baku desimal, resep BOM, dan draf restock AI",
  },
  "/admin/ledger": {
    title: "Pembukuan & Slot",
    subtitle: "Omzet, HPP, belanja restock, Nota PDF, dan kapasitas harian",
  },
}

function getTodayLabelID(): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date())
}

export interface DashboardTopbarProps {
  store: StoreDTO
  user: UserDTO
  pendingApprovalCount: number
}

export function DashboardTopbar({
  store,
  user,
  pendingApprovalCount,
}: DashboardTopbarProps) {
  const location = useLocation()
  const meta = ROUTE_META[location.pathname] ?? {
    title: store.name,
    subtitle: "Ruang kerja operasional penjual",
  }
  const todayLabel = getTodayLabelID()
  const queueHint =
    pendingApprovalCount > 0
      ? `${pendingApprovalCount} pesanan menunggu persetujuan`
      : "Semua antrean terkendali"

  return (
    <Flex
      as="header"
      display={{ base: "none", lg: "flex" }}
      align="center"
      justify="space-between"
      gap={4}
      mb={6}
    >
      <Stack gap={0.5} minW={0}>
        <Heading
          as="h1"
          fontSize="26px"
          fontWeight="700"
          letterSpacing="-0.02em"
          lineHeight="1.2"
          color="fg.default"
        >
          {meta.title}
        </Heading>
        <Text fontSize="13px" color="fg.muted" truncate>
          {meta.subtitle} · {queueHint}
        </Text>
      </Stack>

      <Flex align="center" gap={2.5} flexShrink={0}>
        <Flex
          align="center"
          gap={2}
          h="40px"
          px={3.5}
          borderRadius="13px"
          className="glass-dash-chip"
          color="fg.default"
        >
          <Calendar size={15} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
          <Text fontSize="13px" fontWeight="600" whiteSpace="nowrap">
            {todayLabel}
          </Text>
        </Flex>

        <Button
          asChild
          variant="plain"
          size="sm"
          minH="40px"
          px={3.5}
          rounded="13px"
          className="glass-dash-chip"
          color="fg.default"
          fontWeight="600"
          _focusVisible={{
            outline: "2px solid",
            outlineColor: "brand.focusRing",
            outlineOffset: "2px",
          }}
        >
          <RouterLink to={`/order/${store.slug}`}>
            <Flex align="center" gap={2}>
              <Store size={15} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
              <Text as="span" fontSize="13px">
                Lihat Toko
              </Text>
            </Flex>
          </RouterLink>
        </Button>

        <Button
          asChild
          variant="plain"
          size="sm"
          minW="44px"
          w="44px"
          minH="44px"
          h="44px"
          p={0}
          rounded="13px"
          position="relative"
          className="glass-dash-chip"
          color="fg.default"
          aria-label={
            pendingApprovalCount > 0
              ? `Buka Approval Gate, ${pendingApprovalCount} menunggu persetujuan`
              : "Buka Approval Gate"
          }
          _focusVisible={{
            outline: "2px solid",
            outlineColor: "brand.focusRing",
            outlineOffset: "2px",
          }}
        >
          <RouterLink to="/admin/approvals">
            <Bell size={17} strokeWidth={1.75} aria-hidden="true" />
            {pendingApprovalCount > 0 && (
              <Box
                position="absolute"
                top="9px"
                right="10px"
                w="8px"
                h="8px"
                borderRadius="full"
                bg="garden.roseDeep"
                boxShadow="0 0 0 2px #FFFFFF"
              />
            )}
          </RouterLink>
        </Button>

        <DefaultAvatar size="40px" borderRadius="full" title={user.name} />
      </Flex>
    </Flex>
  )
}
