import { Badge, Box, Button, Flex, Heading, Image, Stack, Text } from "@chakra-ui/react"
import { ArrowRight, UserRound } from "lucide-react"
import { motion } from "motion/react"
import { Link as RouterLink } from "react-router-dom"
import { HeroVideoBackground } from "./HeroVideoBackground"

const MotionButton = motion.create(Button)

export interface PublicOrderHeroProps {
  storeName: string
  cartPath: string
  cartCount: number
  hasStagedCustom?: boolean
  onScrollToCatalog: () => void
  onScrollToCustom: () => void
}

export function PublicOrderHero({
  storeName,
  cartPath,
  cartCount,
  hasStagedCustom = false,
  onScrollToCatalog,
  onScrollToCustom,
}: PublicOrderHeroProps) {
  const showBadge = cartCount > 0 || hasStagedCustom
  const showStoreSubtitle = storeName.trim().toLowerCase() !== "arumpuspa"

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
        minH={{ base: "430px", sm: "480px", md: "540px", lg: "600px" }}
        bg="garden.ink"
        overflow="hidden"
      >
        <HeroVideoBackground />

        {/* Botanical dark scrim for sharp WCAG text legibility */}
        <Box
          position="absolute"
          inset={0}
          bg="linear-gradient(105deg, rgba(22, 28, 19, 0.84) 0%, rgba(26, 33, 22, 0.56) 52%, rgba(22, 28, 19, 0.30) 100%)"
          pointerEvents="none"
        />

        {/* Hero inner layout with integrated top navigation */}
        <Flex
          position="relative"
          zIndex={1}
          direction="column"
          justify="space-between"
          minH={{ base: "430px", sm: "480px", md: "540px", lg: "600px" }}
          px={{ base: 3.5, sm: 6, md: 9, lg: 12 }}
          py={{ base: 4, md: 7 }}
        >
          {/* Integrated Top Navigation inside Hero (observed to trigger floating popup cleanly) */}
          <Flex id="hero-top-nav" align="center" justify="space-between" gap={{ base: 1.5, sm: 2.5, md: 4 }}>
            <Flex align="center" gap={{ base: 1.5, sm: 2, md: 2.5 }} flexShrink={0}>
              <Image
                src="/favicon.svg"
                alt="Arumpuspa"
                boxSize={{ base: "28px", sm: "32px", md: "36px" }}
                borderRadius="9px"
                borderWidth="1px"
                borderColor="rgba(255,255,255,0.22)"
                flexShrink={0}
              />
              <Stack gap={0}>
                <Text
                  fontFamily="display"
                  fontSize={{ base: "14px", sm: "16px", md: "18px" }}
                  fontWeight="600"
                  color="white"
                  lineHeight="1.1"
                  whiteSpace="nowrap"
                >
                  Arumpuspa
                </Text>
                {showStoreSubtitle && (
                  <Text fontSize="11px" color="rgba(255,255,255,0.78)" truncate>
                    {storeName}
                  </Text>
                )}
              </Stack>
            </Flex>

            <Flex
              as="nav"
              aria-label="Navigasi hero"
              display={{ base: "none", md: "flex" }}
              align="center"
              gap={1}
              className="glass-nav-dark"
              borderRadius="pill"
              p={1}
            >
              <Button
                type="button"
                variant="plain"
                size="sm"
                minH="40px"
                px={4.5}
                rounded="full"
                aria-current="page"
                className="glass-nav-active-dark"
                color="white"
                fontWeight="600"
                onClick={onScrollToCatalog}
                css={{
                  transition:
                    "transform 150ms cubic-bezier(0.23, 1, 0.32, 1), background-color 180ms ease",
                  "&:active": { transform: "scale(0.97)" },
                  "@media (hover: hover) and (pointer: fine)": {
                    "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.28)" },
                  },
                }}
                _focusVisible={{
                  outline: "2px solid",
                  outlineColor: "white",
                  outlineOffset: "2px",
                }}
              >
                Katalog
              </Button>
              <Button
                asChild
                variant="plain"
                size="sm"
                minH="40px"
                px={4.5}
                rounded="full"
                color="rgba(255, 255, 255, 0.84)"
                fontWeight="500"
                css={{
                  transition:
                    "transform 150ms cubic-bezier(0.23, 1, 0.32, 1), background-color 180ms ease, color 180ms ease",
                  "&:active": { transform: "scale(0.97)" },
                }}
                _hover={{ bg: "rgba(255, 255, 255, 0.12)", color: "white" }}
                _focusVisible={{
                  outline: "2px solid",
                  outlineColor: "white",
                  outlineOffset: "2px",
                }}
              >
                <RouterLink to={cartPath} aria-label={`Keranjang, ${cartCount} item`}>
                  <Flex align="center" gap={2}>
                    <Text as="span">Keranjang</Text>
                    {showBadge && (
                      <Badge
                        minW="20px"
                        h="20px"
                        px={1.5}
                        rounded="full"
                        display="inline-flex"
                        alignItems="center"
                        justifyContent="center"
                        bg="garden.sage"
                        color="garden.ink"
                        fontSize="11px"
                        fontWeight="700"
                        className="tabular-nums"
                      >
                        {cartCount > 0 ? cartCount : "•"}
                      </Badge>
                    )}
                  </Flex>
                </RouterLink>
              </Button>
            </Flex>

            <Flex align="center" gap={{ base: 1.5, sm: 2 }} flexShrink={0}>
              <Flex
                as="nav"
                aria-label="Navigasi hero mobile"
                display={{ base: "flex", md: "none" }}
                align="center"
                gap={0.5}
                p={0.5}
                className="glass-nav-dark"
                borderRadius="pill"
              >
                <Button
                  type="button"
                  size="xs"
                  minH="36px"
                  px={{ base: 2, sm: 3.5 }}
                  rounded="full"
                  variant="plain"
                  aria-current="page"
                  className="glass-nav-active-dark"
                  color="white"
                  fontWeight="600"
                  fontSize={{ base: "11.5px", sm: "12px" }}
                  onClick={onScrollToCatalog}
                >
                  Katalog
                </Button>
                <Button
                  asChild
                  size="xs"
                  minH="36px"
                  px={{ base: 2, sm: 3.5 }}
                  rounded="full"
                  variant="plain"
                  color="rgba(255, 255, 255, 0.88)"
                  fontWeight="600"
                  fontSize={{ base: "11.5px", sm: "12px" }}
                >
                  <RouterLink to={cartPath} aria-label={`Keranjang, ${cartCount} item`}>
                    <Flex align="center" gap={1}>
                      <Text as="span">Keranjang</Text>
                      {showBadge && (
                        <Badge
                          minW="16px"
                          h="16px"
                          px={1}
                          rounded="full"
                          display="inline-flex"
                          alignItems="center"
                          justifyContent="center"
                          bg="garden.sage"
                          color="garden.ink"
                          fontSize="10px"
                          fontWeight="700"
                          className="tabular-nums"
                        >
                          {cartCount > 0 ? cartCount : "•"}
                        </Badge>
                      )}
                    </Flex>
                  </RouterLink>
                </Button>
              </Flex>

              <Button
                asChild
                display={{ base: "inline-flex", sm: "none" }}
                size="sm"
                minW="38px"
                w="38px"
                minH="38px"
                h="38px"
                p={0}
                rounded="full"
                bg="white"
                color="garden.ink"
                _hover={{ bg: "garden.sageSoft" }}
              >
                <RouterLink to="/admin/login" aria-label="Masuk Penjual">
                  <UserRound size={15} strokeWidth={2} aria-hidden="true" />
                </RouterLink>
              </Button>

              <Button
                asChild
                display={{ base: "none", sm: "inline-flex" }}
                size="sm"
                minH="42px"
                px={4}
                rounded="full"
                bg="white"
                color="garden.ink"
                fontWeight="600"
                _hover={{ bg: "garden.sageSoft" }}
                _focusVisible={{
                  outline: "2px solid",
                  outlineColor: "white",
                  outlineOffset: "2px",
                }}
              >
                <RouterLink to="/admin/login">Masuk Penjual</RouterLink>
              </Button>
            </Flex>
          </Flex>

          {/* Main Hero Copy & CTAs */}
          <Flex align="flex-end" justify="flex-start" my="auto" py={{ base: 6, md: 12 }}>
            <Stack gap={{ base: 3.5, md: 4 }} maxW="640px">
              <Stack gap={1.5}>
                <Heading
                  as="h1"
                  fontFamily="display"
                  fontSize={{ base: "32px", sm: "40px", md: "50px", lg: "58px" }}
                  lineHeight="1.08"
                  fontWeight="600"
                  color="white"
                  letterSpacing="-0.01em"
                >
                  {storeName}
                </Heading>
                <Text
                  fontFamily="display"
                  fontStyle="italic"
                  fontSize={{ base: "16px", md: "20px" }}
                  color="rgba(255, 249, 214, 0.94)"
                  lineHeight="1.35"
                  letterSpacing="0.01em"
                >
                  ~Harumnya Bunga, Hangatnya Cerita
                </Text>
              </Stack>
              <Text
                fontSize={{ base: "15px", md: "18px" }}
                color="rgba(255, 255, 255, 0.9)"
                lineHeight="1.6"
                maxW="52ch"
              >
                Temukan rangkaian bunga buatan tangan yang diracik khusus untuk menghadirkan
                kehangatan dan keindahan di setiap momen berharga Anda.
              </Text>
              <Flex align="center" gap={3} wrap="wrap" pt={2}>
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
                  onClick={onScrollToCustom}
                  _hover={{ bg: "#9CB47A" }}
                  _focusVisible={{
                    outline: "2px solid",
                    outlineColor: "white",
                    outlineOffset: "2px",
                  }}
                >
                  <Flex align="center" gap={2}>
                    <Text as="span">Rakit Custom</Text>
                    <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                  </Flex>
                </MotionButton>

                <Button
                  type="button"
                  minH="48px"
                  px={5}
                  rounded="full"
                  variant="plain"
                  className="glass-btn-media"
                  color="white"
                  fontWeight="600"
                  fontSize="14px"
                  onClick={onScrollToCatalog}
                  _focusVisible={{
                    outline: "2px solid",
                    outlineColor: "white",
                    outlineOffset: "2px",
                  }}
                >
                  Lihat Katalog
                </Button>
              </Flex>
            </Stack>
          </Flex>
        </Flex>
      </Box>

      {/* Minimal editorial tagline strip below hero */}
      <Flex
        align="center"
        justify="center"
        px={{ base: 5, md: 9 }}
        py={{ base: 4, md: 5 }}
        bg="bg.surface"
      >
        <Heading
          as="h2"
          fontFamily="display"
          fontSize={{ base: "20px", md: "24px" }}
          fontWeight="600"
          lineHeight="1.25"
          color="fg.default"
          textAlign="center"
        >
          Pipewire &amp; Artificial Bouquet.
        </Heading>
      </Flex>
    </Box>
  )
}
