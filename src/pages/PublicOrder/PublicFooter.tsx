import { Box, Container, Heading, Separator, Stack, Text } from "@chakra-ui/react"

export function PublicFooter() {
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
          {/* Left editorial block; right side intentionally left open */}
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

          <Separator borderColor="rgba(255, 255, 255, 0.22)" />

          <Text fontSize="13px" color="rgba(255, 255, 255, 0.8)">
            © 2026 Arumpuspa. Hak cipta dilindungi.
          </Text>
        </Stack>
      </Container>
    </Box>
  )
}
