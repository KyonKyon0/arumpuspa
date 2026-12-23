import { Box, Container, Flex, Heading, Link, Separator, Stack, Text } from "@chakra-ui/react"
import type { MouseEvent } from "react"
import { useNavigate } from "react-router-dom"

const FOOTER_SECTION_LINKS = [
  { id: "katalog", label: "Katalog Buket & Bunga" },
  { id: "custom-bouquet", label: "Rakit Custom Bouquet" },
  { id: "request-budget", label: "Request Sesuai Budget" },
  { id: "faq", label: "Pertanyaan Umum (FAQ)" },
] as const

export interface PublicFooterProps {
  catalogPath?: string
}

export function PublicFooter({ catalogPath = "/" }: PublicFooterProps) {
  const navigate = useNavigate()

  const handleSectionClick = (e: MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault()
    const target = document.getElementById(sectionId)
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" })
      return
    }
    navigate(`${catalogPath}#${sectionId}`)
  }

  return (
    <Box
      as="footer"
      w="full"
      bg="garden.sageDeep"
      color="white"
      pt={{ base: 10, md: 14 }}
      pb={{ base: "calc(32px + env(safe-area-inset-bottom))", md: 10 }}
      mt={{ base: 10, md: 14 }}
    >
      <Container maxW="1360px" px={{ base: 5, md: 8, lg: 10 }}>
        <Stack gap={{ base: 8, md: 10 }}>
          <Flex
            direction={{ base: "column", md: "row" }}
            align={{ base: "flex-start", md: "flex-start" }}
            justify="space-between"
            gap={{ base: 8, md: 12 }}
          >
            {/* Left editorial brand block */}
            <Stack gap={3} maxW="420px">
              <Heading
                as="h2"
                fontFamily="display"
                fontSize={{ base: "24px", md: "28px" }}
                fontWeight="600"
                color="white"
                lineHeight="1.15"
              >
                Arumpuspa
              </Heading>
              <Text
                fontSize={{ base: "14px", md: "15px" }}
                color="rgba(255, 255, 255, 0.88)"
                lineHeight="1.65"
              >
                Menghadirkan kehangatan bunga buatan tangan yang diracik penuh makna untuk setiap
                momen berharga dalam keseharian Anda.
              </Text>
            </Stack>

            {/* Right section anchor links (Katalog -> FAQ) */}
            <Stack
              as="nav"
              aria-label="Navigasi bagian halaman"
              gap={2.5}
              minW={{ md: "220px" }}
              align={{ base: "flex-start", md: "flex-end" }}
            >
              <Text
                fontSize="11px"
                fontWeight="700"
                letterSpacing="0.1em"
                textTransform="uppercase"
                color="rgba(255, 255, 255, 0.72)"
                mb={0.5}
              >
                Jelajahi
              </Text>
              {FOOTER_SECTION_LINKS.map((item) => (
                <Link
                  key={item.id}
                  href={`${catalogPath}#${item.id}`}
                  onClick={(e) => handleSectionClick(e, item.id)}
                  fontSize="14px"
                  fontWeight="500"
                  color="rgba(255, 255, 255, 0.9)"
                  textDecoration="none"
                  py={1}
                  _hover={{ color: "white", textDecoration: "underline", textUnderlineOffset: "4px" }}
                  _focusVisible={{
                    outline: "2px solid",
                    outlineColor: "white",
                    outlineOffset: "3px",
                    borderRadius: "6px",
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </Stack>
          </Flex>

          <Separator borderColor="rgba(255, 255, 255, 0.22)" />

          <Text fontSize="13px" color="rgba(255, 255, 255, 0.8)">
            © 2026 Arumpuspa. Hak cipta dilindungi.
          </Text>
        </Stack>
      </Container>
    </Box>
  )
}
