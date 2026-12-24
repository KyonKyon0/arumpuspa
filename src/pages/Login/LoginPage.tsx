import {
  Box,
  Button,
  Card,
  Container,
  Flex,
  Heading,
  Image,
  Separator,
  Stack,
  Text,
} from "@chakra-ui/react"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { motion } from "motion/react"
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { useDemoLogin } from "../../api/hooks/auth"
import { toaster } from "../../components/ui/Toaster"
import { AuthTabs } from "./AuthTabs"

const MotionBox = motion.create(Box)
const MotionButton = motion.create(Button)

function resolveSafeAdminRedirect(nextParam: string | null, fromState?: string): string {
  const candidate = nextParam ?? fromState ?? ""
  if (candidate.startsWith("/admin/") && !candidate.startsWith("//")) {
    return candidate
  }
  return "/admin/inbox"
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const demoLogin = useDemoLogin()

  const fromState =
    typeof location.state === "object" &&
    location.state !== null &&
    "from" in location.state &&
    typeof location.state.from === "string"
      ? location.state.from
      : undefined
  const redirectTo = resolveSafeAdminRedirect(searchParams.get("next"), fromState)

  const handleDemoLogin = async () => {
    try {
      await demoLogin.mutateAsync()
      toaster.create({
        title: "Masuk ke toko demo",
        description: "Seluruh data di toko ini sintetis dan dapat direset kapan saja.",
        type: "success",
      })
      navigate(redirectTo, { replace: true })
    } catch (error) {
      toaster.create({
        title: "Gagal masuk ke demo",
        description: error instanceof Error ? error.message : "Silakan coba lagi.",
        type: "error",
      })
    }
  }

  return (
    <Box
      minH="100svh"
      className="dash-wallpaper"
      color="fg.default"
      py={{ base: 6, md: 10, lg: 12 }}
      display="flex"
      alignItems="center"
    >
      <Box className="dash-orb dash-orb-sage" aria-hidden="true" />
      <Box className="dash-orb dash-orb-blush" aria-hidden="true" />
      <Box className="dash-orb dash-orb-cream" aria-hidden="true" />
      <Box className="dash-grain" aria-hidden="true" />

      <Container maxW="460px" px={{ base: 4, md: 6 }} position="relative" zIndex={1}>
        <MotionBox
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        >
          <Card.Root
            w="full"
            className="glass-dash-pane"
            borderRadius="panel"
            p={{ base: 5, md: 7 }}
          >
            <Stack gap={5}>
              <Flex align="center" gap={2.5}>
                <Image src="/favicon.svg" alt="Arumpuspa" boxSize="38px" borderRadius="11px" />
                <Text fontFamily="display" fontSize="21px" fontWeight="600" color="fg.default">
                  Arumpuspa
                </Text>
              </Flex>

              <Stack gap={1.5}>
                <Heading as="h1" fontSize="20px" fontWeight="700" color="fg.default">
                  Masuk Admin Penjual
                </Heading>
                <Text fontSize="13px" color="fg.muted">
                  Gunakan akun penjual untuk meninjau pesanan WA dan form pembeli, atau coba
                  toko demo sintetis.
                </Text>
              </Stack>

                <MotionButton
                  whileTap={{ scale: 0.97 }}
                  w="full"
                  minH="52px"
                  rounded="full"
                  bg="brand.solid"
                  color="white"
                  px={5}
                  pr={2}
                  justifyContent="space-between"
                  loading={demoLogin.isPending}
                  onClick={handleDemoLogin}
                  _hover={{ opacity: 0.94 }}
                  _focusVisible={{
                    outline: "2px solid",
                    outlineColor: "brand.focusRing",
                    outlineOffset: "2px",
                  }}
                >
                  <Text as="span" fontSize="14px" fontWeight="700">
                    1-Click Demo Login
                  </Text>
                  <Flex
                    w="36px"
                    h="36px"
                    align="center"
                    justify="center"
                    borderRadius="pill"
                    bg="garden.sage"
                    color="garden.ink"
                  >
                    <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
                  </Flex>
                </MotionButton>

                <Flex align="center" gap={3}>
                  <Separator flex={1} borderColor="border.subtle" />
                  <Text fontSize="12px" color="fg.muted" whiteSpace="nowrap">
                    atau akun toko
                  </Text>
                  <Separator flex={1} borderColor="border.subtle" />
                </Flex>

                <AuthTabs redirectTo={redirectTo} />

                <Flex justify="center" pt={1}>
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    minH="44px"
                    px={4}
                    rounded="full"
                    color="fg.muted"
                    _hover={{ bg: "bg.subtle", color: "fg.default" }}
                  >
                    <RouterLink to="/">
                      <Flex align="center" gap={1.5}>
                        <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" />
                        <Text as="span" fontSize="12px" fontWeight="600">
                          Kembali ke halaman pesan pembeli
                        </Text>
                      </Flex>
                    </RouterLink>
                  </Button>
                </Flex>
              </Stack>
            </Card.Root>
          </MotionBox>
      </Container>
    </Box>
  )
}
