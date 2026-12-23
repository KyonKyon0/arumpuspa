import {
  Badge,
  Box,
  Button,
  Card,
  Container,
  Flex,
  Heading,
  Image,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react"
import { AlertCircle, ArrowLeft, ArrowRight, RefreshCw, ShoppingBag, Store } from "lucide-react"
import { motion } from "motion/react"
import { useEffect } from "react"
import { Link as RouterLink, useLocation, useParams } from "react-router-dom"
import { usePublicStore } from "../../api/hooks/publicOrder"
import { toaster } from "../../components/ui/Toaster"
import { BudgetRequestSection } from "./BudgetRequestSection"
import type { CatalogSummaryItem } from "./CatalogDetailDialog"
import { CatalogHintCards } from "./CatalogHintCards"
import { PublicFaqSection } from "./PublicFaqSection"
import { PublicFloatingNavbar } from "./PublicFloatingNavbar"
import { PublicFooter } from "./PublicFooter"
import { PublicOrderHero } from "./PublicOrderHero"
import { useCart } from "./cartContext"

const MotionBox = motion.create(Box)

export function PublicOrderPage() {
  const { storeSlug } = useParams<{ storeSlug: string }>()
  const location = useLocation()
  const defaultSlug = (import.meta.env.VITE_DEFAULT_STORE_SLUG ?? "arumpuspa-demo").trim()
  const safeSlug = (storeSlug ?? defaultSlug).trim()
  const catalogPath = storeSlug ? `/order/${safeSlug}` : "/"
  const cartPath = storeSlug ? `/order/${safeSlug}/keranjang` : "/keranjang"

  const { data, isLoading, isError, error, refetch } = usePublicStore(safeSlug)
  const {
    customDraft,
    customWrappingColor,
    customCardText,
    cartCount,
    addPackageToCart,
    addBudgetRequestToCart,
    saveCustomFlower,
    updateCustomDraftQty,
    removeCustomDraftItem,
    clearCustomDraft,
    setCustomWrappingColor,
    setCustomCardText,
    commitCustomBouquetToCart,
  } = useCart()

  const handleAddPackageToCart = (
    item: CatalogSummaryItem,
    wrappingColor: string,
    qty: number
  ) => {
    addPackageToCart(item, wrappingColor, qty)
    toaster.create({
      title: "Ditambahkan ke keranjang",
      description: `${qty}x ${item.name} · wrapping ${wrappingColor.toLowerCase()}`,
      type: "success",
    })
  }

  const handleAddBudgetRequest = (requestText: string, budgetAmount: number) => {
    addBudgetRequestToCart(requestText, budgetAmount)
    toaster.create({
      title: "Request budget masuk ke keranjang",
      description: `Budget Rp${budgetAmount.toLocaleString("id-ID")} · "${requestText.slice(0, 64)}${requestText.length > 64 ? "..." : ""}"`,
      type: "success",
    })
  }

  const handleSaveCustomFlower = (item: CatalogSummaryItem, color: string, qty: number) => {
    saveCustomFlower(item, color, qty)
    toaster.create({
      title: "Disimpan di rakitan custom",
      description: `${qty} ${item.stemsPerPack > 1 ? "pack" : "tangkai"} ${item.name} (${color}). Lanjut pilih bunga lain atau wrapping.`,
      type: "success",
    })
  }

  const handleCommitCustomBouquet = () => {
    const ok = commitCustomBouquetToCart()
    if (!ok) return
    toaster.create({
      title: "Custom bouquet masuk ke keranjang",
      description: "Anda masih bisa menambah buket lain sebelum membuka halaman keranjang.",
      type: "success",
    })
  }

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  useEffect(() => {
    if (!data || !location.hash) return
    const targetId = location.hash.replace(/^#/, "")
    if (!targetId) return
    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 80)
    return () => window.clearTimeout(timer)
  }, [data, location.hash])

  const isNotFound = isError && error?.status === 404

  return (
    <Box
      minH="100dvh"
      display="flex"
      flexDirection="column"
      bg="bg.canvas"
      color="fg.default"
      pt={{ base: 3, md: 4 }}
      pb={{
        base: cartCount > 0 ? "calc(76px + env(safe-area-inset-bottom))" : 0,
        md: 0,
      }}
    >
      {data && !isError && (
        <PublicFloatingNavbar
          storeName={data.store.name}
          catalogPath={catalogPath}
          cartPath={cartPath}
          activeTab="catalog"
          cartCount={cartCount}
          hasStagedCustom={customDraft.length > 0}
          mode="scroll-popup"
        />
      )}

      <Container maxW="1360px" px={{ base: 3, md: 6, lg: 8 }} flex={1} w="full">
        <MotionBox
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        >
          <Stack gap={{ base: 6, md: 9 }}>
            {isLoading && (
              <Stack gap={5}>
                <Skeleton h={{ base: "480px", md: "580px" }} borderRadius="30px" />
                <SimpleGrid columns={{ base: 2, md: 4 }} gap={6}>
                  {[0, 1, 2, 3].map((idx) => (
                    <Skeleton key={idx} h="320px" borderRadius="20px" />
                  ))}
                </SimpleGrid>
              </Stack>
            )}

            {(isNotFound || (isError && !isNotFound)) && (
              <Stack gap={5} maxW="640px" mx="auto" py={10} w="full">
                <Flex align="center" gap={2.5}>
                  <Image src="/favicon.svg" alt="Arumpuspa" boxSize="34px" borderRadius="10px" />
                  <Text fontFamily="display" fontSize="18px" fontWeight="600" color="fg.default">
                    Arumpuspa
                  </Text>
                </Flex>

                {isNotFound ? (
                  <Card.Root
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    borderRadius="panel"
                    boxShadow="soft"
                    p={{ base: 6, md: 8 }}
                  >
                    <Stack gap={4} align="flex-start">
                      <Flex
                        w="48px"
                        h="48px"
                        align="center"
                        justify="center"
                        borderRadius="pill"
                        bg="status.danger.bg"
                        color="status.danger.fg"
                      >
                        <Store size={22} strokeWidth={1.75} aria-hidden="true" />
                      </Flex>
                      <Stack gap={1.5}>
                        <Heading as="h1" fontFamily="display" fontSize="24px" fontWeight="600">
                          Toko tidak ditemukan
                        </Heading>
                        <Text fontSize="14px" color="fg.muted" lineHeight="1.6">
                          Tautan{" "}
                          <Text as="span" fontFamily="mono" color="fg.default">
                            /order/{safeSlug}
                          </Text>{" "}
                          tidak terdaftar. Pastikan Anda menyalin alamat langsung dari bio
                          Instagram atau kontak resmi penjual.
                        </Text>
                      </Stack>
                      <Button
                        asChild
                        variant="outline"
                        minH="44px"
                        px={5}
                        rounded="full"
                        borderColor="border.subtle"
                        color="fg.default"
                      >
                        <RouterLink to="/admin/login">
                          <Flex align="center" gap={2}>
                            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
                            <Text as="span" fontSize="14px" fontWeight="600">
                              Masuk Admin Penjual
                            </Text>
                          </Flex>
                        </RouterLink>
                      </Button>
                    </Stack>
                  </Card.Root>
                ) : (
                  <Card.Root
                    bg="status.danger.bg"
                    borderWidth="1px"
                    borderColor="status.danger.border"
                    borderRadius="panel"
                    p={6}
                  >
                    <Stack gap={3}>
                      <Flex align="center" gap={2} color="status.danger.fg">
                        <AlertCircle size={20} strokeWidth={1.75} aria-hidden="true" />
                        <Heading as="h1" fontSize="17px" fontWeight="700">
                          Gagal memuat data toko
                        </Heading>
                      </Flex>
                      <Text fontSize="13px" color="status.danger.fg">
                        {error?.message ?? "Periksa koneksi internet Anda lalu coba lagi."}
                      </Text>
                      <Box>
                        <Button
                          type="button"
                          minH="44px"
                          px={5}
                          rounded="full"
                          bg="brand.solid"
                          color="white"
                          onClick={() => void refetch()}
                        >
                          <Flex align="center" gap={2}>
                            <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
                            <Text as="span" fontSize="13px" fontWeight="600">
                              Coba Lagi
                            </Text>
                          </Flex>
                        </Button>
                      </Box>
                    </Stack>
                  </Card.Root>
                )}
              </Stack>
            )}

            {data && !isLoading && !isError && (
              <Stack gap={{ base: 7, md: 10 }}>
                <PublicOrderHero
                  storeName={data.store.name}
                  cartPath={cartPath}
                  cartCount={cartCount}
                  hasStagedCustom={customDraft.length > 0}
                  onScrollToCatalog={() => scrollToSection("katalog")}
                  onScrollToCustom={() => scrollToSection("custom-bouquet")}
                />

                <Box id="katalog" scrollMarginTop="96px">
                  <CatalogHintCards
                    items={data.catalogSummary}
                    customDraft={customDraft}
                    customWrappingColor={customWrappingColor}
                    customCardText={customCardText}
                    onAddPackageToCart={handleAddPackageToCart}
                    onScrollToBudgetRequest={() => scrollToSection("request-budget")}
                    onSaveCustomFlower={handleSaveCustomFlower}
                    onUpdateCustomQty={updateCustomDraftQty}
                    onRemoveCustomItem={removeCustomDraftItem}
                    onClearCustomDraft={clearCustomDraft}
                    onCustomWrappingChange={setCustomWrappingColor}
                    onCustomCardTextChange={setCustomCardText}
                    onCommitCustomBouquet={handleCommitCustomBouquet}
                  />
                </Box>

                <BudgetRequestSection onSubmitBudgetRequest={handleAddBudgetRequest} />

                <PublicFaqSection />
              </Stack>
            )}

          </Stack>
        </MotionBox>
      </Container>

      <PublicFooter catalogPath={catalogPath} />

      {/* Mobile floating glass cart pill when cart has saved items */}
      {cartCount > 0 && data && !isError && (
        <Box
          display={{ base: "block", md: "none" }}
          position="fixed"
          bottom="calc(14px + env(safe-area-inset-bottom))"
          left={4}
          right={4}
          zIndex={35}
        >
          <Button
            asChild
            w="full"
            minH="52px"
            px={5}
            rounded="full"
            bg="brand.solid"
            color="white"
            boxShadow="floating"
            justifyContent="space-between"
          >
            <RouterLink to={cartPath}>
              <Flex align="center" gap={2.5}>
                <ShoppingBag size={18} strokeWidth={1.75} aria-hidden="true" />
                <Text as="span" fontSize="14px" fontWeight="700">
                  Lihat Keranjang
                </Text>
                <Badge
                  rounded="full"
                  px={2}
                  py={0.5}
                  bg="garden.sage"
                  color="garden.ink"
                  fontSize="11px"
                  fontWeight="700"
                  className="tabular-nums"
                >
                  {cartCount} item
                </Badge>
              </Flex>
              <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
            </RouterLink>
          </Button>
        </Box>
      )}
    </Box>
  )
}
