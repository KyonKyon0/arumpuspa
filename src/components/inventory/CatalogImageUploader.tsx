import {
  Box,
  Button,
  Field,
  Flex,
  Image,
  Input,
  Spinner,
  Stack,
  Text,
} from "@chakra-ui/react"
import { ImagePlus, Trash2, UploadCloud } from "lucide-react"
import { useRef, useState } from "react"
import { useUploadCatalogImage } from "../../api/hooks/uploads"

const MAX_BYTES = 5 * 1024 * 1024
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

export interface CatalogImageUploaderProps {
  value: string
  onChange: (nextUrl: string) => void
  disabled?: boolean
}

export function CatalogImageUploader({
  value,
  onChange,
  disabled,
}: CatalogImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const uploadMutation = useUploadCatalogImage()
  const [localError, setLocalError] = useState<string | null>(null)
  const [brokenPreview, setBrokenPreview] = useState(false)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setLocalError(null)
    if (!ACCEPTED_TYPES.has(file.type.toLowerCase())) {
      setLocalError("Format foto harus JPG, PNG, atau WebP.")
      return
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      setLocalError("Ukuran foto harus antara 1 byte hingga 5 MB.")
      return
    }

    try {
      const res = await uploadMutation.mutateAsync(file)
      setBrokenPreview(false)
      onChange(res.url)
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Gagal mengunggah foto."
      )
    }
  }

  const trimmed = value.trim()

  return (
    <Field.Root>
      <Field.Label fontSize="13px" fontWeight="600">
        Foto Katalog (ImageKit Cloud)
      </Field.Label>

      <Stack gap={2.5} w="full">
        <Flex
          gap={3}
          align={{ base: "stretch", sm: "center" }}
          direction={{ base: "column", sm: "row" }}
          p={3}
          borderRadius="14px"
          bg="bg.subtle"
          borderWidth="1px"
          borderStyle={trimmed ? "solid" : "dashed"}
          borderColor="border.subtle"
        >
          <Flex
            w={{ base: "full", sm: "84px" }}
            h={{ base: "140px", sm: "84px" }}
            flexShrink={0}
            borderRadius="10px"
            overflow="hidden"
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            align="center"
            justify="center"
          >
            {uploadMutation.isPending ? (
              <Spinner size="sm" color="brand.focusRing" />
            ) : trimmed && !brokenPreview ? (
              <Image
                src={trimmed}
                alt="Pratinjau foto katalog"
                w="full"
                h="full"
                objectFit="cover"
                onError={() => setBrokenPreview(true)}
              />
            ) : (
              <ImagePlus
                size={24}
                strokeWidth={1.75}
                color="#4E5649"
                aria-hidden="true"
              />
            )}
          </Flex>

          <Stack gap={2} flex="1" minW={0}>
            <Text fontSize="12px" color="fg.muted">
              Format JPG, PNG, atau WebP (maks. 5 MB). Foto otomatis disimpan di
              ImageKit agar tidak membebani repositori.
            </Text>

            <Flex gap={2} wrap="wrap">
              <Button
                type="button"
                size="sm"
                minH="44px"
                px={4}
                rounded="full"
                variant="plain"
                bg="status.safe.bg"
                color="status.safe.fg"
                disabled={disabled || uploadMutation.isPending}
                onClick={() => inputRef.current?.click()}
              >
                <Flex align="center" gap={1.5}>
                  <UploadCloud size={15} strokeWidth={1.75} aria-hidden="true" />
                  <Text as="span" fontSize="13px" fontWeight="600">
                    {uploadMutation.isPending
                      ? "Mengunggah..."
                      : trimmed
                        ? "Ganti Foto"
                        : "Unggah Foto"}
                  </Text>
                </Flex>
              </Button>

              {trimmed && (
                <Button
                  type="button"
                  size="sm"
                  minH="44px"
                  px={3.5}
                  rounded="full"
                  variant="plain"
                  bg="status.danger.bg"
                  color="status.danger.fg"
                  disabled={disabled || uploadMutation.isPending}
                  onClick={() => {
                    setBrokenPreview(false)
                    setLocalError(null)
                    onChange("")
                  }}
                >
                  <Flex align="center" gap={1.5}>
                    <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                    <Text as="span" fontSize="13px" fontWeight="600">
                      Hapus
                    </Text>
                  </Flex>
                </Button>
              )}
            </Flex>
          </Stack>
        </Flex>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => void handleFileChange(e)}
        />

        <Input
          value={value}
          onChange={(e) => {
            setBrokenPreview(false)
            onChange(e.target.value)
          }}
          placeholder="Atau tempel URL foto (https://ik.imagekit.io/...)"
          borderRadius="input"
          minH="44px"
          fontSize="13px"
          disabled={disabled || uploadMutation.isPending}
          aria-label="URL foto katalog"
        />

        {brokenPreview && trimmed && (
          <Box
            px={3}
            py={2}
            borderRadius="10px"
            bg="status.warn.bg"
            color="status.warn.fg"
            fontSize="12px"
          >
            Pratinjau gambar belum dapat dimuat (jika baru diunggah ke ImageKit,
            periksa aktivasi Media Library pada Default URL Endpoint).
          </Box>
        )}

        {localError && (
          <Box
            px={3}
            py={2}
            borderRadius="10px"
            bg="status.danger.bg"
            color="status.danger.fg"
            fontSize="12px"
            fontWeight="600"
          >
            {localError}
          </Box>
        )}
      </Stack>
    </Field.Root>
  )
}
