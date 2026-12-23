import { Badge, Box, Flex, Text } from "@chakra-ui/react"
import { motion } from "motion/react"
import { NavLink } from "react-router-dom"
import { WORKSPACE_NAV_ITEMS } from "./Sidebar"

const MotionBox = motion.create(Box)

export interface BottomNavProps {
  pendingApprovalCount: number
}

export function BottomNav({ pendingApprovalCount }: BottomNavProps) {
  return (
    <Box
      as="nav"
      aria-label="Navigasi bawah"
      display={{ base: "block", lg: "none" }}
      position="fixed"
      bottom={0}
      left={0}
      right={0}
      zIndex={30}
      className="glass-light"
      borderTopWidth="1px"
      borderColor="border.subtle"
      boxShadow="0 -4px 18px rgba(30, 36, 27, 0.06)"
      pb="env(safe-area-inset-bottom)"
    >
      <Flex h="64px" align="center" justify="space-around" px={2}>
        {WORKSPACE_NAV_ITEMS.map(({ to, mobileLabel, Icon }) => {
          const showBadge = to === "/admin/approvals" && pendingApprovalCount > 0
          return (
            <NavLink
              key={to}
              to={to}
              aria-label={showBadge ? `${mobileLabel}, ${pendingApprovalCount} menunggu persetujuan` : mobileLabel}
              style={{ textDecoration: "none", flex: 1, display: "flex", justifyContent: "center" }}
            >
              {({ isActive }) => (
                <Flex
                  position="relative"
                  direction="column"
                  align="center"
                  justify="center"
                  gap={0.5}
                  minW="56px"
                  minH="48px"
                  px={{ base: 2.5, sm: 3.5 }}
                  borderRadius="pill"
                  color={isActive ? "status.safe.fg" : "fg.muted"}
                  css={{
                    transition:
                      "color 150ms cubic-bezier(0.23, 1, 0.32, 1), transform 140ms cubic-bezier(0.23, 1, 0.32, 1)",
                    "&:active": { transform: "scale(0.95)" },
                  }}
                >
                  {isActive && (
                    <MotionBox
                      layoutId="admin-bottom-nav-pill"
                      position="absolute"
                      inset={0}
                      borderRadius="pill"
                      bg="status.safe.bg"
                      transition={{ type: "spring", duration: 0.38, bounce: 0.16 }}
                      zIndex={0}
                    />
                  )}
                  <Box position="relative" zIndex={1}>
                    <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                  </Box>
                  <Text
                    position="relative"
                    zIndex={1}
                    fontSize="11px"
                    fontWeight={isActive ? "700" : "500"}
                    lineHeight="1.2"
                  >
                    {mobileLabel}
                  </Text>
                  {showBadge && (
                    <Badge
                      position="absolute"
                      top="4px"
                      right="10px"
                      minW="18px"
                      h="18px"
                      px={1}
                      rounded="full"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      bg="status.warn.bg"
                      color="status.warn.fg"
                      borderWidth="1px"
                      borderColor="status.warn.border"
                      fontSize="10px"
                      fontWeight="700"
                      className="tabular-nums"
                    >
                      {pendingApprovalCount}
                    </Badge>
                  )}
                </Flex>
              )}
            </NavLink>
          )
        })}
      </Flex>
    </Box>
  )
}
