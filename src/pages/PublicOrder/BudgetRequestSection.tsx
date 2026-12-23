import {
  Box,
  Button,
  Card,
  Field,
  Flex,
  Heading,
  Input,
  Separator,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { Send, Sparkles } from "lucide-react"
import { useState, type FormEvent } from "react"
import { formatRupiah } from "../../utils/format"

const BUDGET_PRESETS = [50000, 80000, 100000, 150000] as const

export interface BudgetRequestSectionProps {
  onSubmitBudgetRequest: (requestText: string, budgetAmount: number) => void
}

export function BudgetRequestSection({
  onSubmitBudgetRequest,
}: BudgetRequestSectionProps) {
  const [budgetInput, setBudgetInput] = useState("80000")
  const [requestText, setRequestText] = useState("")
  const [budgetError, setBudgetError] = useState<string | null>(null)
  const [textError, setTextError] = useState<string | null>(null)

  const parsedBudget = Math.max(0, Math.round(Number(budgetInput) || 0))

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()

    let hasError = false
    if (!Number.isFinite(parsedBudget) || parsedBudget < 20000) {
      setBudgetError("Masukkan target budget minimal Rp20.000.")
      hasError = true
    } else {
      setBudgetError(null)
    }

    const trimmed = requestText.trim()
    if (trimmed.length < 5) {
      setTextError("Tulis detail request minimal 5 karakter agar penjual mudah meraciknya.")
      hasError = true
    } else {
      setTextError(null)
    }

    if (hasError) return

    onSubmitBudgetRequest(trimmed, parsedBudget)
    setRequestText("")
  }

  return (
    <Stack id="request-budget" scrollMarginTop="96px" gap={6} pt={2}>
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
          Request Sesuai Budget
        </Heading>
        <Separator flex={1} borderColor="border.subtle" />
      </Flex>

      <Card.Root
        maxW="780px"
        w="full"
        mx="auto"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        borderRadius="panel"
        boxShadow="soft"
        p={{ base: 5, md: 7 }}
      >
        <form onSubmit={handleSubmit} noValidate>
          <Stack gap={5}>
            <Flex align="flex-start" gap={3}>
              <Flex
                boxSize="42px"
                flexShrink={0}
                rounded="full"
                bg="status.warn.bg"
                color="status.warn.fg"
                borderWidth="1px"
                borderColor="status.warn.border"
                align="center"
                justify="center"
              >
                <Sparkles size={19} strokeWidth={1.75} aria-hidden="true" />
              </Flex>
              <Stack gap={1}>
                <Heading as="h4" fontSize="16px" fontWeight="700" color="fg.default">
                  Tulis Keinginan &amp; Batas Budget Anda
                </Heading>
                <Text fontSize="13px" color="fg.muted" lineHeight="1.55">
                  Bingung memilih tangkai satu per satu? Tentukan budget lalu tulis nuansa warna,
                  jenis bunga, atau ucapan yang diinginkan. Teks Anda akan masuk ke keranjang dan
                  penjual akan meracik kombinasi terbaik sesuai stok.
                </Text>
              </Stack>
            </Flex>

            <Field.Root invalid={Boolean(budgetError)} required>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Target Budget (Rp)
                <Field.RequiredIndicator color="status.danger.fg" />
              </Field.Label>

              <Flex
                align="center"
                gap={2}
                flexWrap={{ base: "nowrap", sm: "wrap" }}
                className="scroll-rail"
                pb={1}
                w="full"
              >
                {BUDGET_PRESETS.map((amount) => {
                  const active = parsedBudget === amount
                  return (
                    <Button
                      key={amount}
                      type="button"
                      size="sm"
                      minH="40px"
                      px={3.5}
                      flexShrink={0}
                      rounded="full"
                      variant="plain"
                      bg={active ? "status.safe.bg" : "bg.subtle"}
                      color={active ? "status.safe.fg" : "fg.muted"}
                      borderWidth="1px"
                      borderColor={active ? "brand.focusRing" : "border.subtle"}
                      fontSize="12px"
                      fontWeight={active ? "700" : "600"}
                      className="tabular-nums"
                      onClick={() => {
                        setBudgetInput(String(amount))
                        if (budgetError) setBudgetError(null)
                      }}
                    >
                      {formatRupiah(amount)}
                    </Button>
                  )
                })}
              </Flex>

              <Input
                type="number"
                inputMode="numeric"
                min={20000}
                step={5000}
                placeholder="Contoh: 80000"
                value={budgetInput}
                onChange={(e) => {
                  setBudgetInput(e.target.value)
                  if (budgetError) setBudgetError(null)
                }}
                bg="bg.subtle"
                borderColor={budgetError ? "status.danger.border" : "border.subtle"}
                borderRadius="input"
                minH="46px"
                fontSize={{ base: "16px", md: "14px" }}
                className="tabular-nums"
                _focusVisible={{
                  borderColor: "brand.focusRing",
                  boxShadow: "0 0 0 1px #4A5A35",
                }}
              />
              {budgetError && (
                <Field.ErrorText fontSize="12px" color="status.danger.fg">
                  {budgetError}
                </Field.ErrorText>
              )}
            </Field.Root>

            <Field.Root invalid={Boolean(textError)} required>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Detail Request Buket
                <Field.RequiredIndicator color="status.danger.fg" />
              </Field.Label>
              <Textarea
                rows={4}
                placeholder="Contoh: Mau nuansa biru dengan 3 tangkai bunga utama, wrapping krem, dan kartu ucapan 'Selamat Sidang!', sisanya terserah kakak."
                value={requestText}
                onChange={(e) => {
                  setRequestText(e.target.value)
                  if (textError) setTextError(null)
                }}
                bg="bg.subtle"
                borderColor={textError ? "status.danger.border" : "border.subtle"}
                borderRadius="input"
                fontSize={{ base: "16px", md: "14px" }}
                resize="vertical"
                _focusVisible={{
                  borderColor: "brand.focusRing",
                  boxShadow: "0 0 0 1px #4A5A35",
                }}
              />
              {textError ? (
                <Field.ErrorText fontSize="12px" color="status.danger.fg">
                  {textError}
                </Field.ErrorText>
              ) : (
                <Text fontSize="12px" color="fg.muted">
                  Catatan yang Anda tulis di sini akan langsung tampil sebagai detail item di
                  halaman Keranjang.
                </Text>
              )}
            </Field.Root>

            <Flex
              direction={{ base: "column", sm: "row" }}
              align={{ base: "stretch", sm: "center" }}
              justify="space-between"
              gap={3}
              pt={1}
            >
              <Box>
                <Text fontSize="11px" color="fg.muted">
                  Estimasi budget tercatat
                </Text>
                <Text
                  fontFamily="mono"
                  fontSize="18px"
                  fontWeight="700"
                  color="fg.default"
                  className="tabular-nums"
                >
                  {parsedBudget > 0 ? formatRupiah(parsedBudget) : "Rp0"}
                </Text>
              </Box>

              <Button
                type="submit"
                minH="48px"
                px={7}
                rounded="full"
                variant="plain"
                className="btn-botanical-cta"
                w={{ base: "full", sm: "auto" }}
                _focusVisible={{
                  outline: "2px solid",
                  outlineColor: "brand.focusRing",
                  outlineOffset: "3px",
                }}
              >
                <Flex align="center" justify="center" gap={2}>
                  <Send size={15} strokeWidth={2} aria-hidden="true" />
                  <Text as="span" fontSize="14px" fontWeight="700">
                    Masukkan ke Keranjang
                  </Text>
                </Flex>
              </Button>
            </Flex>
          </Stack>
        </form>
      </Card.Root>
    </Stack>
  )
}
