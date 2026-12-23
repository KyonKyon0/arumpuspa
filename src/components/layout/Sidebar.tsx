import { Badge, Box, Button, Flex, Image, Separator, Stack, Text } from "@chakra-ui/react"
import {
  ClipboardCheck,
  Inbox,
  LogOut,
  Package,
  ReceiptText,
  type LucideIcon,
} from "lucide-react"
import { motion } from "motion/react"
import { NavLink } from "react-router-dom"
import type { StoreDTO, UserDTO } from "../../api/types"
import { DefaultAvatar } from "../ui/DefaultAvatar"
import { ResetDemoDialog } from "./ResetDemoDialog"

const MotionBox = motion.create(Box)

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
  onLogout: () => void
}

export function Sidebar({
  store,
  user,
  pendingApprovalCount,
  onLogout,
}: SidebarProps) {
  return (
    <Box
      display={{ base: "none", lg: "block" }}
      w="264px"
      flexShrink={0}
      p={4}
      pr={0}
      position="sticky"
      top={0}
      h="100dvh"
      zIndex={10}
    >
      <Flex
        as="aside"
        direction="column"
        h="full"
        borderRadius="26px"
        className="glass-dash-side"
        px={3.5}
        py={4}
      >
        {/* Brand Row — Admin subtitle stacked beneath Arumpuspa so full name never truncates */}
        <Flex align="center" gap={2.5} px={2} mb={6}>
          <Image src="/favicon.svg" alt="Arumpuspa" boxSize="36px" borderRadius="10px" flexShrink={0} />
          <Stack gap={0.5} minW={0}>
            <Text
              fontFamily="display"
              fontSize="19px"
              fontWeight="600"
              color="fg.default"
              lineHeight="1.1"
            >
              Arumpuspa
            </Text>
            <Text
              fontSize="11px"
              fontWeight="700"
              color="status.safe.fg"
              letterSpacing="0.04em"
              lineHeight="1.1"
            >
              Admin
            </Text>
          </Stack>
        </Flex>

        {/* Nav Group */}
        <Text
          fontSize="11px"
          fontWeight="700"
          letterSpacing="0.06em"
          textTransform="uppercase"
          color="fg.muted"
          px={2.5}
          mb={2}
        >
          Operasional
        </Text>

        <Stack as="nav" aria-label="Navigasi utama" gap={1} flex={1}>
          {WORKSPACE_NAV_ITEMS.map(({ to, label, Icon }) => {
            const showBadge = to === "/admin/approvals" && pendingApprovalCount > 0
            return (
              <NavLink
                key={to}
                to={to}
                aria-label={
                  showBadge ? `${label}, ${pendingApprovalCount} menunggu persetujuan` : label
                }
                style={{ textDecoration: "none", position: "relative" }}
              >
                {({ isActive }) => (
                  <Flex
                    position="relative"
                    align="center"
                    justify="space-between"
                    minH="44px"
                    px={3.5}
                    borderRadius="13px"
                    color={isActive ? "fg.default" : "fg.muted"}
                    transition="color 180ms ease"
                    css={{
                      "@media (hover: hover) and (pointer: fine)": {
                        "&:hover": {
                          color: "#1E241B",
                        },
                      },
                    }}
                  >
                    {isActive && (
                      <MotionBox
                        layoutId="admin-sidebar-active-pill"
                        position="absolute"
                        inset={0}
                        borderRadius="13px"
                        bg="status.safe.bg"
                        boxShadow="inset 0 1px 0 rgba(255,255,255,0.9), inset 0 0 0 1px rgba(74, 90, 53, 0.22), 0 8px 18px -12px rgba(74, 90, 53, 0.35)"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        zIndex={0}
                      />
                    )}
                    <Flex position="relative" zIndex={1} align="center" gap={2.5}>
                      <Icon
                        size={18}
                        strokeWidth={1.75}
                        color={isActive ? "#4A5A35" : "currentColor"}
                        aria-hidden="true"
                      />
                      <Text fontSize="14px" fontWeight={isActive ? "700" : "500"}>
                        {label}
                      </Text>
                    </Flex>
                    {showBadge && (
                      <Badge
                        position="relative"
                        zIndex={1}
                        rounded="full"
                        minW="22px"
                        px={2}
                        py={0.5}
                        bg="status.danger.bg"
                        color="status.danger.fg"
                        borderWidth="1px"
                        borderColor="status.danger.border"
                        className="tabular-nums"
                        fontSize="11px"
                        fontWeight="700"
                        textAlign="center"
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

        <Separator borderColor="rgba(30, 36, 27, 0.08)" my={3.5} />

        {/* Profile Card (inspired by .wa-me) + Actions */}
        <Stack gap={2}>
          <Flex
            align="center"
            gap={2.5}
            p={2.5}
            borderRadius="16px"
            className="dash-well"
          >
            <DefaultAvatar size="36px" borderRadius="full" title={user.name} />
            <Stack gap={0} minW={0} flex={1}>
              <Text fontSize="13px" fontWeight="700" color="fg.default" truncate>
                {user.name}
              </Text>
              <Text fontSize="11px" color="fg.muted" truncate>
                {store.isDemo ? "Toko Demo Sintetis" : user.email}
              </Text>
            </Stack>
            <Box
              w="8px"
              h="8px"
              borderRadius="full"
              bg="garden.sage"
              boxShadow="0 0 0 3px rgba(142, 166, 107, 0.25)"
              flexShrink={0}
              title="Aktif"
            />
          </Flex>

          {store.isDemo && <ResetDemoDialog />}

          <Button
            type="button"
            variant="ghost"
            w="full"
            minH="44px"
            rounded="13px"
            justifyContent="flex-start"
            px={3.5}
            color="fg.muted"
            onClick={onLogout}
            _hover={{ bg: "rgba(30, 36, 27, 0.05)", color: "fg.default" }}
            _focusVisible={{
              outline: "2px solid",
              outlineColor: "brand.focusRing",
              outlineOffset: "2px",
            }}
          >
            <Flex align="center" gap={2.5}>
              <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
              <Text as="span" fontSize="13px" fontWeight="600">
                Keluar
              </Text>
            </Flex>
          </Button>
        </Stack>
      </Flex>
    </Box>
  )
}
