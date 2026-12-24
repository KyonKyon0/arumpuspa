import { Badge, Box, Button, Flex, Image, Stack, Text } from "@chakra-ui/react"
import { UserRound } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"
import { Link as RouterLink } from "react-router-dom"

const MotionBox = motion.create(Box)

export interface PublicFloatingNavbarProps {
  storeName: string
  catalogPath: string
  cartPath: string
  activeTab: "catalog" | "cart"
  cartCount: number
  hasStagedCustom?: boolean
  /** "scroll-popup" appears with a subtle spring bounce as soon as #hero-top-nav leaves view. */
  mode?: "scroll-popup" | "always"
}

export function PublicFloatingNavbar({
  storeName,
  catalogPath,
  cartPath,
  activeTab,
  cartCount,
  hasStagedCustom = false,
  mode = "always",
}: PublicFloatingNavbarProps) {
  const prefersReducedMotion = useReducedMotion()
  const [visible, setVisible] = useState(mode === "always")

  useEffect(() => {
    if (mode === "always") {
      setVisible(true)
      return
    }

    const heroNav = document.getElementById("hero-top-nav")
    if (heroNav && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          setVisible(!entry.isIntersecting)
        },
        {
          threshold: 0,
          rootMargin: "-8px 0px 0px 0px",
        }
      )
      observer.observe(heroNav)
      return () => observer.disconnect()
    }

    const handleScroll = () => {
      setVisible(window.scrollY > 80)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [mode])

  const showBadge = cartCount > 0 || hasStagedCustom
  const showStoreSubtitle = storeName.trim().toLowerCase() !== "arumpuspa"

  const navContent = (
    <Flex
      maxW="1320px"
      mx="auto"
      align="center"
      justify="space-between"
      gap={{ base: 1.5, sm: 2.5, md: 4 }}
      px={{ base: 2, sm: 3.5, md: 5 }}
      py={{ base: 1.5, md: 2.5 }}
      borderRadius="pill"
      className="glass-navbar-float"
      pointerEvents="auto"
    >
      {/* Left: Brand */}
      <Flex
        asChild
        align="center"
        gap={{ base: 1.5, sm: 2, md: 2.5 }}
        flexShrink={0}
        textDecoration="none"
        _focusVisible={{
          outline: "2px solid",
          outlineColor: "brand.focusRing",
          outlineOffset: "3px",
          borderRadius: "10px",
        }}
      >
        <RouterLink to={catalogPath}>
          <Image
            src="/favicon.svg"
            alt="Arumpuspa"
            boxSize={{ base: "28px", sm: "32px", md: "36px" }}
            borderRadius="9px"
            borderWidth="1px"
            borderColor="rgba(30, 36, 27, 0.12)"
            flexShrink={0}
          />
          <Stack gap={0}>
            <Text
              fontFamily="display"
              fontSize={{ base: "14px", sm: "16px", md: "18px" }}
              fontWeight="600"
              color="fg.default"
              lineHeight="1.1"
              whiteSpace="nowrap"
            >
              Arumpuspa
            </Text>
            {showStoreSubtitle && (
              <Text
                display={{ base: "none", sm: "block" }}
                fontSize="11px"
                color="fg.default"
                opacity={0.78}
                truncate
                maxW="170px"
              >
                {storeName}
              </Text>
            )}
          </Stack>
        </RouterLink>
      </Flex>

      {/* Center: 2-Item Segmented Glass Rail (Katalog & Keranjang) */}
      <Flex
        as="nav"
        aria-label="Navigasi toko"
        display={{ base: "none", md: "flex" }}
        align="center"
        gap={1}
        p={1}
        borderRadius="pill"
        className="glass-nav-rail"
      >
        <Button
          asChild
          size="sm"
          minH="40px"
          px={5}
          rounded="full"
          variant="plain"
          bg={activeTab === "catalog" ? "brand.solid" : "transparent"}
          color={activeTab === "catalog" ? "white" : "fg.default"}
          fontWeight="600"
          css={{
            transition: "transform 150ms cubic-bezier(0.23, 1, 0.32, 1), background-color 180ms ease",
            "&:active": { transform: "scale(0.97)" },
          }}
          _hover={{ opacity: 0.92 }}
        >
          <RouterLink to={catalogPath}>Katalog</RouterLink>
        </Button>

        <Button
          asChild
          size="sm"
          minH="40px"
          px={5}
          rounded="full"
          variant="plain"
          bg={activeTab === "cart" ? "brand.solid" : "transparent"}
          color={activeTab === "cart" ? "white" : "fg.default"}
          fontWeight="600"
          css={{
            transition: "transform 150ms cubic-bezier(0.23, 1, 0.32, 1), background-color 180ms ease",
            "&:active": { transform: "scale(0.97)" },
          }}
          _hover={{ opacity: 0.92 }}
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
                  bg={activeTab === "cart" ? "garden.sage" : "status.warn.bg"}
                  color={activeTab === "cart" ? "garden.ink" : "status.warn.fg"}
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

      {/* Right: Mobile compact Katalog/Keranjang switcher + Seller Login */}
      <Flex align="center" gap={{ base: 1.5, sm: 2 }} flexShrink={0}>
        <Flex
          as="nav"
          aria-label="Navigasi toko mobile"
          display={{ base: "flex", md: "none" }}
          align="center"
          gap={0.5}
          p={0.5}
          borderRadius="pill"
          className="glass-nav-rail"
        >
          <Button
            asChild
            size="xs"
            minH="36px"
            px={{ base: 2, sm: 3.5 }}
            rounded="full"
            variant="plain"
            bg={activeTab === "catalog" ? "brand.solid" : "transparent"}
            color={activeTab === "catalog" ? "white" : "fg.default"}
            fontWeight="600"
            fontSize={{ base: "11.5px", sm: "12px" }}
          >
            <RouterLink to={catalogPath}>Katalog</RouterLink>
          </Button>

          <Button
            asChild
            size="xs"
            minH="36px"
            px={{ base: 2, sm: 3.5 }}
            rounded="full"
            variant="plain"
            bg={activeTab === "cart" ? "brand.solid" : "transparent"}
            color={activeTab === "cart" ? "white" : "fg.default"}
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

        {/* Compact icon button on narrow mobile (< sm), full pill on sm+ */}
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
          bg="brand.solid"
          color="white"
          css={{
            transition: "transform 150ms cubic-bezier(0.23, 1, 0.32, 1)",
            "&:active": { transform: "scale(0.95)" },
          }}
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
          px={{ sm: 3.5, md: 4 }}
          rounded="full"
          bg="brand.solid"
          color="white"
          fontWeight="600"
          whiteSpace="nowrap"
          css={{
            transition: "transform 150ms cubic-bezier(0.23, 1, 0.32, 1), opacity 160ms ease",
            "&:active": { transform: "scale(0.97)" },
          }}
          _hover={{ opacity: 0.94 }}
        >
          <RouterLink to="/admin/login">Masuk Penjual</RouterLink>
        </Button>
      </Flex>
    </Flex>
  )

  return (
    <AnimatePresence>
      {visible && (
        <MotionBox
          as="header"
          key="floating-navbar"
          position="fixed"
          top={{ base: "max(10px, env(safe-area-inset-top))", md: "14px" }}
          left={0}
          right={0}
          zIndex={40}
          px={{ base: 3, md: 6, lg: 8 }}
          pointerEvents="none"
          style={{ willChange: "transform, opacity" }}
          initial={
            mode === "always"
              ? false
              : prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -20, scale: 0.94 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1, transition: { duration: 0.18 } }
              : {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: {
                    type: "spring",
                    duration: 0.5,
                    bounce: 0.24,
                  },
                }
          }
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.14 } }
              : {
                  opacity: 0,
                  y: -14,
                  scale: 0.97,
                  transition: {
                    duration: 0.18,
                    ease: [0.23, 1, 0.32, 1],
                  },
                }
          }
        >
          {navContent}
        </MotionBox>
      )}
    </AnimatePresence>
  )
}
