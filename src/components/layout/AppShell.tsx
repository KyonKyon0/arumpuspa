import { Box, Button, Flex, Image, Stack, Text } from "@chakra-ui/react"
import { Link2, LogOut } from "lucide-react"
import { Outlet, useNavigate } from "react-router-dom"
import { useLogout } from "../../api/hooks/auth"
import type { StoreDTO, UserDTO } from "../../api/types"
import { toaster } from "../ui/Toaster"
import { BottomNav } from "./BottomNav"
import { ResetDemoDialog } from "./ResetDemoDialog"
import { Sidebar } from "./Sidebar"

export interface AppShellProps {
  store: StoreDTO
  user: UserDTO
  pendingApprovalCount?: number
}

export function AppShell({ store, user, pendingApprovalCount = 0 }: AppShellProps) {
  const navigate = useNavigate()
  const logout = useLogout()

  const handleCopyOrderLink = async () => {
    const url = `${window.location.origin}/order/${store.slug}`
    try {
      await navigator.clipboard.writeText(url)
      toaster.create({
        title: "Link order bio disalin",
        description: url,
        type: "success",
      })
    } catch {
      toaster.create({
        title: "Salin link secara manual",
        description: url,
        type: "info",
      })
    }
  }

  const handleLogout = () => {
    logout()
    navigate("/admin/login", { replace: true })
  }

  return (
    <Flex minH="100dvh" w="full" bg="bg.canvas" color="fg.default">
      <Sidebar
        store={store}
        user={user}
        pendingApprovalCount={pendingApprovalCount}
        onCopyOrderLink={handleCopyOrderLink}
        onLogout={handleLogout}
      />

      <Flex direction="column" flex={1} minW={0}>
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
            <Image src="/favicon.svg" alt="Arumpuspa" boxSize="32px" borderRadius="9px" />
            <Stack gap={0} minW={0}>
              <Text fontFamily="display" fontSize="17px" fontWeight="600" lineHeight="1.1">
                Arumpuspa
              </Text>
              <Text fontSize="11px" color="fg.muted" truncate maxW="140px">
                {store.name}
              </Text>
            </Stack>
          </Flex>

          <Flex align="center" gap={1.5}>
            <Button
              variant="outline"
              size="sm"
              minH="44px"
              minW="44px"
              p={0}
              rounded="full"
              borderColor="border.subtle"
              bg="status.safe.bg"
              color="status.safe.fg"
              aria-label="Salin link order bio"
              onClick={handleCopyOrderLink}
            >
              <Link2 size={17} strokeWidth={1.75} aria-hidden="true" />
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
          px={{ base: 4, md: 6, lg: 8 }}
          py={{ base: 5, md: 7 }}
          pb={{ base: "calc(84px + env(safe-area-inset-bottom))", lg: 8 }}
        >
          <Outlet context={{ store, user }} />
        </Box>
      </Flex>

      <BottomNav pendingApprovalCount={pendingApprovalCount} />
    </Flex>
  )
}
