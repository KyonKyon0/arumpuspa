import { Box, Button, Flex, Image, Stack, Text } from "@chakra-ui/react"
import { LogOut, Store } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Link as RouterLink, useLocation, useNavigate, useOutlet } from "react-router-dom"
import { useLogout } from "../../api/hooks/auth"
import type { StoreDTO, UserDTO } from "../../api/types"
import { BottomNav } from "./BottomNav"
import { DashboardTopbar } from "./DashboardTopbar"
import { ResetDemoDialog } from "./ResetDemoDialog"
import { Sidebar } from "./Sidebar"

const MotionBox = motion.create(Box)

export interface AppShellProps {
  store: StoreDTO
  user: UserDTO
  pendingApprovalCount?: number
}

export function AppShell({ store, user, pendingApprovalCount = 0 }: AppShellProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const prefersReducedMotion = useReducedMotion()
  const outlet = useOutlet({ store, user })
  const logout = useLogout()

  const handleLogout = () => {
    logout()
    navigate("/admin/login", { replace: true })
  }

  return (
    <Flex minH="100dvh" w="full" className="dash-wallpaper" color="fg.default">
      {/* Soft Garden ambient botanical orbs & subtle grain under frosted glass */}
      <Box className="dash-orb dash-orb-sage" aria-hidden="true" />
      <Box className="dash-orb dash-orb-blush" aria-hidden="true" />
      <Box className="dash-orb dash-orb-cream" aria-hidden="true" />
      <Box className="dash-grain" aria-hidden="true" />

      <Sidebar
        store={store}
        user={user}
        pendingApprovalCount={pendingApprovalCount}
        onLogout={handleLogout}
      />

      <Flex direction="column" flex={1} minW={0} position="relative" zIndex={1}>
        {/* Mobile Header (< 1024px) */}
        <Flex
          as="header"
          display={{ base: "flex", lg: "none" }}
          position="sticky"
          top={0}
          zIndex={20}
          align="center"
          justify="space-between"
          px={4}
          py={2.5}
          className="glass-light"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          pt="max(10px, env(safe-area-inset-top))"
        >
          <Flex align="center" gap={2.5} minW={0}>
            <Image src="/favicon.svg" alt="Arumpuspa" boxSize="32px" borderRadius="9px" flexShrink={0} />
            <Stack gap={0} minW={0}>
              <Text fontFamily="display" fontSize="17px" fontWeight="600" lineHeight="1.1">
                Arumpuspa
              </Text>
              <Text fontSize="11px" fontWeight="600" color="status.safe.fg" truncate maxW="140px">
                {store.name.trim().toLowerCase() === "arumpuspa" ? "Admin" : store.name}
              </Text>
            </Stack>
          </Flex>

          <Flex align="center" gap={1.5}>
            <Button
              asChild
              variant="outline"
              size="sm"
              minH="44px"
              minW="44px"
              p={0}
              rounded="full"
              borderColor="border.subtle"
              color="status.safe.fg"
            >
              <RouterLink to={`/order/${store.slug}`} aria-label="Lihat halaman toko">
                <Store size={17} strokeWidth={1.75} aria-hidden="true" />
              </RouterLink>
            </Button>
            {store.isDemo && <ResetDemoDialog compact />}
            <Button
              variant="outline"
              size="sm"
              minH="44px"
              minW="44px"
              p={0}
              rounded="full"
              borderColor="border.subtle"
              color="fg.muted"
              aria-label="Keluar"
              onClick={handleLogout}
            >
              <LogOut size={17} strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </Flex>
        </Flex>

        <Box
          as="main"
          flex={1}
          w="full"
          px={{ base: 4, md: 6, lg: 7 }}
          py={{ base: 5, md: 6, lg: 5 }}
          pb={{ base: "calc(84px + env(safe-area-inset-bottom))", lg: 8 }}
        >
          <DashboardTopbar
            store={store}
            user={user}
            pendingApprovalCount={pendingApprovalCount}
          />
          <AnimatePresence mode="wait" initial={false}>
            <MotionBox
              key={location.pathname}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{
                duration: prefersReducedMotion ? 0.12 : 0.2,
                ease: [0.23, 1, 0.32, 1],
              }}
              style={{ willChange: "transform, opacity" }}
            >
              {outlet}
            </MotionBox>
          </AnimatePresence>
        </Box>
      </Flex>

      <BottomNav pendingApprovalCount={pendingApprovalCount} />
    </Flex>
  )
}
