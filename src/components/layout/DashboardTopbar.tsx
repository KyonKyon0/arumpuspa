import { Box, Button, Flex, Heading, Text } from "@chakra-ui/react"
import { Calendar, Clock, Store } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Link as RouterLink, useLocation } from "react-router-dom"
import type { StoreDTO, UserDTO } from "../../api/types"
import { DefaultAvatar } from "../ui/DefaultAvatar"

const MotionBox = motion.create(Box)

const ROUTE_META: Record<string, { title: string }> = {
  "/admin/inbox": { title: "Inbox & Simulator" },
  "/admin/approvals": { title: "Approval Gate" },
  "/admin/inventory": { title: "Stok & Katalog" },
  "/admin/ledger": { title: "Pembukuan & Slot" },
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
  const prefersReducedMotion = useReducedMotion()
  const meta = ROUTE_META[location.pathname] ?? { title: store.name }
  const todayLabel = getTodayLabelID()

  return (
    <Flex
      as="header"
      display={{ base: "none", lg: "flex" }}
      align="center"
      justify="space-between"
      gap={4}
      mb={6}
    >
      <Box minW={0} flex={1}>
        <AnimatePresence mode="wait" initial={false}>
          <MotionBox
            key={location.pathname}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{
              duration: prefersReducedMotion ? 0.1 : 0.18,
              ease: [0.23, 1, 0.32, 1],
            }}
          >
            <Flex align="center" gap={3} minW={0} wrap="wrap">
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

              {pendingApprovalCount > 0 && (
                <Flex
                  align="center"
                  gap={1.5}
                  px={3}
                  py={1.5}
                  borderRadius="pill"
                  bg="status.warn.bg"
                  color="status.warn.fg"
                  borderWidth="1px"
                  borderColor="status.warn.border"
                  flexShrink={0}
                >
                  <Clock size={14} strokeWidth={2} aria-hidden="true" />
                  <Text
                    fontSize="12px"
                    fontWeight="700"
                    whiteSpace="nowrap"
                    className="tabular-nums"
                  >
                    {pendingApprovalCount} pesanan menunggu persetujuan
                  </Text>
                </Flex>
              )}
            </Flex>
          </MotionBox>
        </AnimatePresence>
      </Box>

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

        <DefaultAvatar size="40px" borderRadius="full" title={user.name} />
      </Flex>
    </Flex>
  )
}
