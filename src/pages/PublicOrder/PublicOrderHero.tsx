import { Box, Button, Card, Flex, Heading, Image, Stack, Text } from "@chakra-ui/react"
import { ArrowRight, ArrowUpRight, Flower2, Pause, Play, ShieldCheck, Sparkles } from "lucide-react"
import { motion } from "motion/react"
import { useCallback, useState } from "react"
import { Link as RouterLink } from "react-router-dom"
import { HeroVideoBackground } from "./HeroVideoBackground"

const MotionButton = motion.create(Button)

export interface PublicOrderHeroProps {
  storeName: string
  startingPriceLabel: string
  itemCount: number
  onScrollToCatalog: () => void
  onScrollToForm: () => void
}

export function PublicOrderHero({
  storeName,
  startingPriceLabel,
  itemCount,
  onScrollToCatalog,
  onScrollToForm,
}: PublicOrderHeroProps) {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion)
  const [, setVideoReady] = useState(false)

  const handleReadyChange = useCallback((ready: boolean) => {
    setVideoReady(ready)
    if (ready) setIsPlaying(true)
  }, [])

  const handleTogglePlay = () => {
    setIsPlaying((prev) => !prev)
  }

  return (
    <Box
      bg="bg.surface"
      borderRadius={{ base: "24px", md: "30px" }}
      borderWidth="1px"
      borderColor="border.subtle"
      boxShadow="soft"
      overflow="hidden"
    >
      {/* Full-bleed video hero matching reference composition */}
      <Box
        position="relative"
        minH={{ base: "480px", md: "540px", lg: "600px" }}
        bg="garden.ink"
        overflow="hidden"
      >
        <HeroVideoBackground
          isPlaying={isPlaying}
          prefersReducedMotion={prefersReducedMotion}
          onReadyChange={handleReadyChange}
        />

        {/* Botanical dark scrim for sharp WCAG text legibility */}
        <Box
          position="absolute"
          inset={0}
          bg="linear-gradient(105deg, rgba(22, 28, 19, 0.84) 0%, rgba(26, 33, 22, 0.56) 52%, rgba(22, 28, 19, 0.30) 100%)"
          pointerEvents="none"
        />

        {/* Hero inner layout */}
        <Flex
          position="relative"
          zIndex={1}
          direction="column"
          justify="space-between"
          minH={{ base: "480px", md: "540px", lg: "600px" }}
          px={{ base: 5, md: 9, lg: 12 }}
          py={{ base: 5, md: 7 }}
        >
          {/* Overlaid Top Navigation */}
          <Flex align="center" justify="space-between" gap={4}>
            <Flex align="center" gap={2.5} minW={0}>
              <Image
                src="/favicon.svg"
                alt="Arumpuspa"
                boxSize="36px"
                borderRadius="10px"
                borderWidth="1px"
                borderColor="rgba(255,255,255,0.22)"
              />
              <Stack gap={0} minW={0}>
                <Text
                  fontFamily="display"
                  fontSize="18px"
                  fontWeight="600"
                  color="white"
                  lineHeight="1.1"
                >
                  Arumpuspa
                </Text>
                <Text fontSize="11px" color="rgba(255,255,255,0.78)" truncate>
                  {storeName}
                </Text>
              </Stack>
            </Flex>

            <Flex
              display={{ base: "none", md: "flex" }}
              align="center"
              gap={1}
              bg="rgba(30, 36, 27, 0.38)"
              borderWidth="1px"
              borderColor="rgba(255, 255, 255, 0.16)"
              borderRadius="pill"
              px={2}
              py={1}
              backdropFilter="blur(8px)"
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                rounded="full"
                color="white"
                fontWeight="500"
                onClick={onScrollToCatalog}
                _hover={{ bg: "rgba(255,255,255,0.14)" }}
              >
                Katalog
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                rounded="full"
                color="white"
                fontWeight="500"
                onClick={onScrollToForm}
                _hover={{ bg: "rgba(255,255,255,0.14)" }}
              >
                Pesan
              </Button>
            </Flex>

            <Button
              asChild
              size="sm"
              minH="40px"
              px={4}
              rounded="full"
              bg="white"
              color="garden.ink"
              fontWeight="600"
              _hover={{ bg: "garden.sageSoft" }}
            >
              <RouterLink to="/admin/login">Masuk Penjual</RouterLink>
            </Button>
          </Flex>

          {/* Center Main Content + Floating Highlight Card */}
          <Flex
            direction={{ base: "column", lg: "row" }}
            align={{ base: "flex-start", lg: "flex-end" }}
            justify="space-between"
            gap={{ base: 7, lg: 8 }}
            my={{ base: 8, md: 10 }}
          >
            <Stack gap={4} maxW="600px">
              <Heading
                as="h1"
                fontFamily="display"
                fontSize={{ base: "32px", md: "48px", lg: "56px" }}
                lineHeight="1.08"
                fontWeight="600"
                color="white"
                letterSpacing="-0.01em"
              >
                {storeName}
              </Heading>
              <Text
                fontSize={{ base: "15px", md: "17px" }}
                color="rgba(255, 255, 255, 0.88)"
                lineHeight="1.55"
                maxW="48ch"
              >
                Pesan buket paket jadi atau custom sesuai budget langsung dari sini. Penjual
                mengecek sisa bahan dan jadwal ambil sebelum mengirim nota.
              </Text>
              <Flex align="center" gap={3} wrap="wrap" pt={1}>
                <MotionButton
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  minH="48px"
                  px={6}
                  rounded="full"
                  bg="garden.sage"
                  color="garden.ink"
                  fontWeight="700"
                  fontSize="14px"
                  onClick={onScrollToForm}
                  _hover={{ bg: "#9CB47A" }}
                  _focusVisible={{
                    outline: "2px solid",
                    outlineColor: "white",
                    outlineOffset: "2px",
                  }}
                >
                  <Flex align="center" gap={2}>
                    <Text as="span">Pesan Sekarang</Text>
                    <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                  </Flex>
                </MotionButton>

                <Button
                  type="button"
                  minH="48px"
                  px={5}
                  rounded="full"
                  variant="outline"
                  borderColor="rgba(255,255,255,0.45)"
                  color="white"
                  fontWeight="600"
                  fontSize="14px"
                  onClick={onScrollToCatalog}
                  _hover={{ bg: "rgba(255,255,255,0.12)" }}
                >
                  Lihat Katalog
                </Button>
              </Flex>
            </Stack>

            {/* Floating Preview Card (inspired by reference) */}
            <Card.Root
              bg="bg.surface"
              borderRadius="24px"
              boxShadow="floating"
              p={4}
              w={{ base: "full", sm: "280px" }}
              flexShrink={0}
            >
              <Stack gap={3}>
                <Flex align="flex-start" justify="space-between" gap={3}>
                  <Stack gap={0.5}>
                    <Text fontSize="12px" fontWeight="600" color="status.safe.fg">
                      Custom Bouquet
                    </Text>
                    <Text fontSize="16px" fontWeight="700" color="fg.default" lineHeight="1.2">
                      Mulai {startingPriceLabel}
                    </Text>
                  </Stack>
                  <Button
                    type="button"
                    size="sm"
                    minW="40px"
                    minH="40px"
                    p={0}
                    rounded="full"
                    bg="garden.sage"
                    color="garden.ink"
                    aria-label="Loncat ke acuan katalog"
                    onClick={onScrollToCatalog}
                    _hover={{ bg: "#9CB47A" }}
                  >
                    <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
                  </Button>
                </Flex>

                <Box
                  bg="status.safe.bg"
                  borderRadius="16px"
                  p={3.5}
                  borderWidth="1px"
                  borderColor="border.subtle"
                >
                  <Flex align="center" justify="space-between" gap={2}>
                    <Flex align="center" gap={2} color="status.safe.fg">
                      <Flower2 size={16} strokeWidth={1.75} aria-hidden="true" />
                      <Text fontSize="13px" fontWeight="600" className="tabular-nums">
                        {itemCount} pilihan bunga &amp; paket
                      </Text>
                    </Flex>
                    <Sparkles size={14} strokeWidth={1.75} color="#7D5A1F" aria-hidden="true" />
                  </Flex>
                </Box>
              </Stack>
            </Card.Root>
          </Flex>

          {/* Bottom bar inside hero */}
          <Flex align="center" justify="space-between" gap={4} wrap="wrap">
            <Flex align="center" gap={2.5} color="rgba(255,255,255,0.86)">
              <ShieldCheck size={17} strokeWidth={1.75} aria-hidden="true" />
              <Text fontSize="12px" lineHeight="1.4">
                Tanpa login pembeli · Harga akhir &amp; stok diverifikasi penjual sebelum nota dikirim.
              </Text>
            </Flex>

            <Button
              type="button"
              size="xs"
              minH="36px"
              px={3}
              rounded="full"
              bg="rgba(30, 36, 27, 0.56)"
              color="white"
              borderWidth="1px"
              borderColor="rgba(255,255,255,0.22)"
              aria-label={isPlaying ? "Jeda video latar" : "Putar video latar"}
              onClick={handleTogglePlay}
              _hover={{ bg: "rgba(30, 36, 27, 0.78)" }}
            >
              <Flex align="center" gap={1.5}>
                {isPlaying ? (
                  <Pause size={12} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Play size={12} strokeWidth={2} aria-hidden="true" />
                )}
                <Text as="span" fontSize="11px" fontWeight="600">
                  {isPlaying ? "Jeda" : "Putar"}
                </Text>
              </Flex>
            </Button>
          </Flex>
        </Flex>
      </Box>

      {/* Clean editorial white strip below hero (matching reference) */}
      <Flex
        direction={{ base: "column", md: "row" }}
        align={{ base: "flex-start", md: "center" }}
        justify="space-between"
        gap={{ base: 4, md: 8 }}
        px={{ base: 5, md: 9, lg: 12 }}
        py={{ base: 5, md: 6 }}
        bg="bg.surface"
      >
        <Heading
          as="h2"
          fontFamily="display"
          fontSize={{ base: "22px", md: "26px" }}
          fontWeight="600"
          lineHeight="1.2"
          color="fg.default"
          flexShrink={0}
        >
          Bunga Pilihan,
          <br />
          Terukur Harganya.
        </Heading>

        <Text
          fontSize="14px"
          color="fg.muted"
          lineHeight="1.55"
          maxW="44ch"
          borderLeftWidth={{ base: 0, md: "1px" }}
          borderColor="border.subtle"
          pl={{ base: 0, md: 6 }}
        >
          Pilih paket siap rangkai, susun bunga per tangkai, atau tulis budget Anda. Minimal 2
          bunga per buket, biaya jasa &amp; wrapping Rp20.000–Rp30.000, kartu ucapan gratis.
        </Text>

        <Flex
          align="center"
          gap={2.5}
          bg="status.safe.bg"
          borderWidth="1px"
          borderColor="border.subtle"
          borderRadius="16px"
          px={4}
          py={3}
          flexShrink={0}
        >
          <Flower2 size={18} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
          <Stack gap={0}>
            <Text fontSize="13px" fontWeight="700" color="fg.default">
              Crochet · Pipewire · Artificial
            </Text>
            <Text fontSize="12px" color="status.safe.fg">
              Bisa request di luar katalog
            </Text>
          </Stack>
        </Flex>
      </Flex>
    </Box>
  )
}
