import {
  Box,
  Button,
  Card,
  Container,
  Flex,
  Heading,
  Image,
  Separator,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import { ArrowLeft, ArrowRight, Calculator, MessageSquareText, ShieldCheck } from "lucide-react"
import { motion } from "motion/react"
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { isMockMode } from "../../api/client"
import { useDemoLogin } from "../../api/hooks/auth"
import { StatusBadge } from "../../components/ui/StatusBadge"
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

const WORKFLOW_STEPS = [
  {
    Icon: MessageSquareText,
    title: "Chat pembeli jadi terstruktur",
    detail: "Pesanan dari link bio atau chat DM dipecah menjadi item, warna wrapping, dan jadwal ambil.",
  },
  {
    Icon: Calculator,
    title: "Hitungan modal & stok deterministik",
    detail: "Cek sisa bahan baku desimal (0,5 lembar), buffer potongan 15%, jasa 30/70, dan slot produksi.",
  },
  {
    Icon: ShieldCheck,
    title: "Kendali akhir tetap di tangan Anda",
    detail: "Stok, pembukuan, dan Nota PDF baru dijalankan setelah Anda menyetujui kartu keputusan.",
  },
] as const

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const demoLogin = useDemoLogin()
  const mockActive = isMockMode()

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

      <Container maxW="1040px" px={{ base: 4, md: 6 }} position="relative" zIndex={1}>
        <SimpleGrid columns={{ base: 1, lg: 12 }} gap={{ base: 6, lg: 8 }} alignItems="stretch">
          {/* Left Hero Column (below Auth Card on mobile so seller can log in immediately) */}
          <MotionBox
            gridColumn={{ lg: "span 7" }}
            order={{ base: 2, lg: 1 }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            display="flex"
          >
            <Card.Root
              w="full"
              bg="status.safe.bg"
              borderWidth="1px"
              borderColor="border.subtle"
              borderRadius="panel"
              p={{ base: 6, md: 9 }}
              display="flex"
              flexDirection="column"
              justifyContent="space-between"
            >
              <Stack gap={6}>
                <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
                  <Flex align="center" gap={3}>
                    <Image src="/favicon.svg" alt="Arumpuspa" boxSize="44px" borderRadius="12px" />
                    <Text
                      fontFamily="display"
                      fontSize="24px"
                      fontWeight="600"
                      color="fg.default"
                      lineHeight="1.1"
                    >
                      Arumpuspa
                    </Text>
                  </Flex>
                  {mockActive && <StatusBadge variant="WARNING" label="Mode Mock Aktif" />}
                </Flex>

                <Stack gap={3}>
                  <Heading
                    as="h1"
                    fontFamily="display"
                    fontSize={{ base: "28px", md: "38px" }}
                    lineHeight="1.18"
                    fontWeight="600"
                    color="fg.default"
                  >
                    Catat pesanan, jaga margin, tetap kendali penuh.
                  </Heading>
                  <Text fontSize={{ base: "15px", md: "16px" }} color="fg.muted" maxW="52ch">
                    Asisten operasional untuk penjual buket bunga dan kado custom berbasis
                    Instagram atau WhatsApp.
                  </Text>
                </Stack>

                <Stack gap={4} pt={2}>
                  {WORKFLOW_STEPS.map(({ Icon, title, detail }) => (
                    <Flex key={title} align="flex-start" gap={3.5}>
                      <Flex
                        w="38px"
                        h="38px"
                        flexShrink={0}
                        align="center"
                        justify="center"
                        borderRadius="pill"
                        bg="bg.surface"
                        color="status.safe.fg"
                        borderWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                      </Flex>
                      <Stack gap={0.5}>
                        <Text fontSize="14px" fontWeight="700" color="fg.default">
                          {title}
                        </Text>
                        <Text fontSize="13px" color="fg.muted" lineHeight="1.5">
                          {detail}
                        </Text>
                      </Stack>
                    </Flex>
                  ))}
                </Stack>
              </Stack>

              <Text fontSize="12px" color="status.safe.fg" mt={8}>
                Data demo menggunakan informasi pembeli dan stok sintetis.
              </Text>
            </Card.Root>
          </MotionBox>

          {/* Right Auth Card (first on mobile for instant access) */}
          <MotionBox
            gridColumn={{ lg: "span 5" }}
            order={{ base: 1, lg: 2 }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.06, ease: [0.23, 1, 0.32, 1] }}
            display="flex"
          >
            <Card.Root
              w="full"
              className="glass-dash-pane"
              borderRadius="panel"
              p={{ base: 5, md: 7 }}
            >
              <Stack gap={5}>
                {/* Compact brand bar on mobile (< lg) */}
                <Flex
                  display={{ base: "flex", lg: "none" }}
                  align="center"
                  justify="space-between"
                  gap={2}
                >
                  <Flex align="center" gap={2.5}>
                    <Image src="/favicon.svg" alt="Arumpuspa" boxSize="36px" borderRadius="10px" />
                    <Text fontFamily="display" fontSize="20px" fontWeight="600" color="fg.default">
                      Arumpuspa
                    </Text>
                  </Flex>
                  {mockActive && <StatusBadge variant="WARNING" label="Mode Mock" size="sm" />}
                </Flex>

                <Stack gap={1.5}>
                  <Heading as="h2" fontSize="20px" fontWeight="700" color="fg.default">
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
        </SimpleGrid>
      </Container>
    </Box>
  )
}
