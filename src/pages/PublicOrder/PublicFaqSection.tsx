import {
  Box,
  Button,
  Flex,
  Heading,
  Separator,
  Stack,
  Text,
} from "@chakra-ui/react"
import { ChevronDown } from "lucide-react"
import { useState } from "react"

interface FaqItem {
  id: string
  question: string
  answer: string
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "cara-pesan",
    question: "Bagaimana cara memesan buket di website Arumpuspa?",
    answer:
      "Anda bisa memilih salah satu dari 3 cara: pilih buket Paket Jadi di katalog, rakit sendiri bunga & warna wrapping di bagian Rakit Custom Bouquet, atau tulis dana serta keinginan Anda di Request Sesuai Budget. Setelah masuk ke Keranjang, isi nama, email, dan jadwal pengambilan lalu klik Kirim Permintaan Pesanan.",
  },
  {
    id: "kenapa-cek-penjual",
    question: "Kenapa tidak langsung membayar saat checkout?",
    answer:
      "Setiap buket dirangkai buatan tangan dengan stok bahan dan kapasitas harian yang terbatas. Penjual perlu memverifikasi sisa bunga, kertas wrapping, dan slot jadwal ambil terlebih dahulu agar pesanan Anda pasti bisa dipenuhi tanpa risiko pembatalan mendadak.",
  },
  {
    id: "pembayaran-nota",
    question: "Bagaimana cara pembayaran dan pengiriman Nota PDF?",
    answer:
      "Setelah pesanan disetujui penjual, Nota PDF beserta QR dan tautan pembayaran otomatis dikirim ke email yang Anda daftarkan saat checkout. Anda dapat memindai QR atau membuka tautan tersebut untuk mengonfirmasi pembayaran hingga status tercatat Lunas.",
  },
  {
    id: "beda-custom-budget",
    question: "Apa bedanya Rakit Custom Bouquet dan Request Sesuai Budget?",
    answer:
      "Pada Rakit Custom Bouquet, Anda memilih sendiri jenis bunga, warna per tangkai, dan warna kertas wrapping-nya. Pada Request Sesuai Budget, Anda cukup menulis batas budget (mis. Rp80.000) dan nuansa warna yang diinginkan, lalu penjual akan meracik kombinasi terbaik sesuai dana Anda.",
  },
  {
    id: "kartu-ucapan-non-katalog",
    question: "Apakah kartu ucapan gratis? Bisa request bunga di luar katalog?",
    answer:
      "Kartu ucapan gratis (Rp0) untuk semua pesanan—cukup tulis pesannya di kolom kartu ucapan atau catatan tambahan saat checkout. Anda juga boleh meminta jenis bunga di luar katalog melalui Request Sesuai Budget, lalu penjual akan meninjau ketersediaan dan harganya terlebih dahulu.",
  },
]

export function PublicFaqSection() {
  const [openId, setOpenId] = useState<string | null>(null)

  const handleToggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id))
  }

  return (
    <Stack id="faq" scrollMarginTop="96px" gap={6} pt={{ base: 4, md: 6 }}>
      <Stack gap={2}>
        <Flex align="center" gap={{ base: 3, md: 6 }}>
          <Separator flex={1} borderColor="border.subtle" />
          <Heading
            as="h3"
            fontFamily="display"
            fontSize={{ base: "16px", sm: "18px", md: "20px" }}
            fontWeight="600"
            letterSpacing="0.06em"
            textTransform="uppercase"
            color="fg.default"
            textAlign="center"
          >
            Pertanyaan Umum (FAQ)
          </Heading>
          <Separator flex={1} borderColor="border.subtle" />
        </Flex>
        <Text
          textAlign="center"
          fontSize="13px"
          color="fg.muted"
          maxW="56ch"
          mx="auto"
          lineHeight="1.55"
        >
          Panduan singkat mengenai cara pesan, custom buket, dan pembayaran di Arumpuspa.
        </Text>
      </Stack>

      <Stack gap={2.5} maxW="820px" w="full" mx="auto">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id
          return (
            <Box
              key={item.id}
              bg="bg.surface"
              borderWidth="1px"
              borderColor={isOpen ? "garden.sage" : "border.subtle"}
              borderRadius="20px"
              boxShadow="soft"
              overflow="hidden"
              transition="border-color 180ms ease"
            >
              <Button
                type="button"
                variant="plain"
                w="full"
                h="auto"
                minH="56px"
                px={{ base: 4, md: 5 }}
                py={{ base: 3.5, md: 4 }}
                textAlign="left"
                justifyContent="space-between"
                alignItems="center"
                gap={3}
                whiteSpace="normal"
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${item.id}`}
                onClick={() => handleToggle(item.id)}
                _focusVisible={{
                  outline: "2px solid",
                  outlineColor: "brand.focusRing",
                  outlineOffset: "-2px",
                }}
              >
                <Text
                  fontSize={{ base: "14px", md: "15px" }}
                  fontWeight="700"
                  color="fg.default"
                  lineHeight="1.4"
                >
                  {item.question}
                </Text>
                <Flex
                  boxSize="30px"
                  flexShrink={0}
                  rounded="full"
                  align="center"
                  justify="center"
                  bg={isOpen ? "status.safe.bg" : "bg.subtle"}
                  color={isOpen ? "status.safe.fg" : "fg.muted"}
                  css={{
                    transition:
                      "transform 200ms cubic-bezier(0.23, 1, 0.32, 1), background-color 180ms ease",
                    transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                  }}
                >
                  <ChevronDown size={16} strokeWidth={2} aria-hidden="true" />
                </Flex>
              </Button>

              <Box
                id={`faq-panel-${item.id}`}
                role="region"
                aria-hidden={!isOpen}
                css={{
                  display: "grid",
                  gridTemplateRows: isOpen ? "1fr" : "0fr",
                  opacity: isOpen ? 1 : 0,
                  transition:
                    "grid-template-rows 220ms cubic-bezier(0.23, 1, 0.32, 1), opacity 180ms ease",
                  "@media (prefers-reduced-motion: reduce)": {
                    transition: "none",
                  },
                }}
              >
                <Box overflow="hidden">
                  <Box px={{ base: 4, md: 5 }} pb={{ base: 4, md: 5 }} pt={0}>
                    <Separator borderColor="border.subtle" mb={3} />
                    <Text
                      fontSize={{ base: "13px", md: "14px" }}
                      color="fg.muted"
                      lineHeight="1.65"
                    >
                      {item.answer}
                    </Text>
                  </Box>
                </Box>
              </Box>
            </Box>
          )
        })}
      </Stack>
    </Stack>
  )
}
