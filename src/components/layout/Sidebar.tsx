import { Badge, Box, Button, Flex, Image, Separator, Stack, Text } from "@chakra-ui/react"
import {
  ClipboardCheck,
  Inbox,
  Link2,
  LogOut,
  Package,
  ReceiptText,
  type LucideIcon,
} from "lucide-react"
import { NavLink } from "react-router-dom"
import type { StoreDTO, UserDTO } from "../../api/types"
import { ResetDemoDialog } from "./ResetDemoDialog"

export interface NavItemConfig {
  to: string
  label: string
  mobileLabel: string
  Icon: LucideIcon
  badgeCount?: number
}

export const WORKSPACE_NAV_ITEMS: Omit<NavItemConfig, "badgeCount">[] = [
  { to: "/admin/inbox", label: "Inbox", mobileLabel: "Inbox", Icon: Inbox },
  { to: "/admin/approvals", label: "Approval", mobileLabel: "Approval", Icon: ClipboardCheck },
  { to: "/admin/inventory", label: "Inventory", mobileLabel: "Stok", Icon: Package },
  { to: "/admin/ledger", label: "Ledger", mobileLabel: "Ledger", Icon: ReceiptText },
]

export interface SidebarProps {
  store: StoreDTO
  user: UserDTO
  pendingApprovalCount: number
  onCopyOrderLink: () => void
  onLogout: () => void
}

export function Sidebar({
  store,
  user,
  pendingApprovalCount,
  onCopyOrderLink,
  onLogout,
}: SidebarProps) {
  return (
    <Box
      as="aside"
      display={{ base: "none", lg: "flex" }}
      flexDirection="column"
      w="240px"
      flexShrink={0}
      h="100dvh"
      position="sticky"
      top={0}
      bg="bg.surface"
      borderRightWidth="1px"
      borderColor="border.subtle"
      px={4}
      py={5}
    >
      <Flex align="center" gap={3} px={2} mb={5}>
        <Image src="/favicon.svg" alt="Arumpuspa" boxSize="36px" borderRadius="10px" />
        <Stack gap={0} minW={0}>
          <Text
            fontFamily="display"
            fontSize="19px"
            fontWeight="600"
            color="fg.default"
            lineHeight="1.1"
          >
            Arumpuspa
          </Text>
          <Text fontSize="12px" color="fg.muted" truncate>
            {store.name}
          </Text>
        </Stack>
      </Flex>

      <Button
        w="full"
        minH="44px"
        rounded="full"
        bg="status.safe.bg"
        color="status.safe.fg"
        borderWidth="1px"
        borderColor="border.subtle"
        px={4}
        mb={5}
        justifyContent="flex-start"
        onClick={onCopyOrderLink}
        _hover={{ bg: "garden.sage", color: "garden.ink" }}
        _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
      >
        <Flex align="center" gap={2}>
          <Link2 size={16} strokeWidth={1.75} aria-hidden="true" />
          <Text as="span" fontSize="13px" fontWeight="600">
            Salin Link Order Bio
          </Text>
        </Flex>
      </Button>

      <Stack as="nav" aria-label="Navigasi utama" gap={1.5} flex={1}>
        {WORKSPACE_NAV_ITEMS.map(({ to, label, Icon }) => {
          const showBadge = to === "/admin/approvals" && pendingApprovalCount > 0
          return (
            <NavLink
              key={to}
              to={to}
              aria-label={showBadge ? `${label}, ${pendingApprovalCount} menunggu persetujuan` : label}
              style={{ textDecoration: "none" }}
            >
              {({ isActive }) => (
                <Flex
                  align="center"
                  justify="space-between"
                  minH="44px"
                  px={3.5}
                  borderRadius="pill"
                  bg={isActive ? "brand.solid" : "transparent"}
                  color={isActive ? "white" : "fg.default"}
                  transition="background-color 150ms cubic-bezier(0.23, 1, 0.32, 1), color 150ms cubic-bezier(0.23, 1, 0.32, 1)"
                  css={{
                    "@media (hover: hover) and (pointer: fine)": {
                      "&:hover": {
                        backgroundColor: isActive ? "#1E241B" : "#F3F5EE",
                      },
                    },
                  }}
                >
                  <Flex align="center" gap={2.5}>
                    <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                    <Text fontSize="14px" fontWeight="600">
                      {label}
                    </Text>
                  </Flex>
                  {showBadge && (
                    <Badge
                      rounded="full"
                      px={2}
                      py={0.5}
                      bg={isActive ? "garden.cream" : "status.warn.bg"}
                      color="status.warn.fg"
                      borderWidth="1px"
                      borderColor="status.warn.border"
                      className="tabular-nums"
                      fontSize="12px"
                      fontWeight="700"
                    >
                      {pendingApprovalCount}
                    </Badge>
                  )}
                </Flex>
              )}
            </NavLink>
          )
        })}
      </Stack>

      <Separator borderColor="border.subtle" my={4} />

      <Stack gap={2.5}>
        <Box px={2}>
          <Text fontSize="13px" fontWeight="600" color="fg.default" truncate>
            {user.name}
          </Text>
          <Text fontSize="12px" color="fg.muted" truncate>
            {store.isDemo ? "Toko Demo Sintetis" : user.email}
          </Text>
        </Box>

        {store.isDemo && <ResetDemoDialog />}

        <Button
          variant="ghost"
          w="full"
          minH="44px"
          rounded="full"
          justifyContent="flex-start"
          px={4}
          color="fg.muted"
          onClick={onLogout}
          _hover={{ bg: "bg.subtle", color: "fg.default" }}
          _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
        >
          <Flex align="center" gap={2.5}>
            <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
            <Text as="span" fontSize="sm" fontWeight="600">
              Keluar
            </Text>
          </Flex>
        </Button>
      </Stack>
    </Box>
  )
}
