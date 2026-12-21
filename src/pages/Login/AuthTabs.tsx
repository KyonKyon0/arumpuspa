import { Button, Field, Input, Stack, Tabs, Text } from "@chakra-ui/react"
import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import { useLogin, useRegisterStore } from "../../api/hooks/auth"
import { toaster } from "../../components/ui/Toaster"

function slugifyStoreName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 36)
}

export interface AuthTabsProps {
  redirectTo?: string
  allowRegister?: boolean
}

export function AuthTabs({
  redirectTo = "/admin/inbox",
  allowRegister = import.meta.env.VITE_ALLOW_STORE_REGISTER === "true",
}: AuthTabsProps) {
  const navigate = useNavigate()
  const loginMutation = useLogin()
  const registerMutation = useRegisterStore()

  // Login form state
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [loginError, setLoginError] = useState<string | null>(null)

  // Register form state
  const [storeName, setStoreName] = useState("")
  const [slug, setSlug] = useState("")
  const [slugTouched, setSlugTouched] = useState(false)
  const [ownerName, setOwnerName] = useState("")
  const [regEmail, setRegEmail] = useState("")
  const [regPassword, setRegPassword] = useState("")
  const [regError, setRegError] = useState<string | null>(null)

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoginError(null)
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError("Email dan kata sandi wajib diisi.")
      return
    }
    try {
      await loginMutation.mutateAsync({
        email: loginEmail.trim(),
        password: loginPassword,
      })
      toaster.create({
        title: "Berhasil masuk",
        description: "Selamat bekerja kembali di Arumpuspa.",
        type: "success",
      })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "Email atau kata sandi tidak sesuai."
      )
    }
  }

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setRegError(null)
    const cleanSlug = slugifyStoreName(slug)

    if (!storeName.trim() || !cleanSlug || !ownerName.trim() || !regEmail.trim()) {
      setRegError("Lengkapi seluruh data toko dan pemilik.")
      return
    }
    if (regPassword.length < 8) {
      setRegError("Kata sandi minimal 8 karakter.")
      return
    }

    try {
      await registerMutation.mutateAsync({
        storeName: storeName.trim(),
        slug: cleanSlug,
        ownerName: ownerName.trim(),
        email: regEmail.trim(),
        password: regPassword,
      })
      toaster.create({
        title: "Toko baru siap dipakai",
        description: "Katalog awal dan bahan baku contoh sudah ditambahkan otomatis.",
        type: "success",
      })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setRegError(
        err instanceof Error ? err.message : "Gagal mendaftarkan toko baru."
      )
    }
  }

  const loginForm = (
    <form onSubmit={handleLoginSubmit} noValidate>
      <Stack gap={4}>
        <Field.Root>
          <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
            Email Penjual
          </Field.Label>
          <Input
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            placeholder="admin@tokobuket.id"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            bg="bg.subtle"
            borderColor="border.subtle"
            borderRadius="input"
            minH="44px"
            fontSize={{ base: "16px", md: "14px" }}
            _focusVisible={{ borderColor: "brand.focusRing", boxShadow: "0 0 0 1px #4A5A35" }}
          />
        </Field.Root>

        <Field.Root>
          <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
            Kata Sandi
          </Field.Label>
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            bg="bg.subtle"
            borderColor="border.subtle"
            borderRadius="input"
            minH="44px"
            fontSize={{ base: "16px", md: "14px" }}
            _focusVisible={{ borderColor: "brand.focusRing", boxShadow: "0 0 0 1px #4A5A35" }}
          />
        </Field.Root>

        {loginError && (
          <Text fontSize="13px" color="status.danger.fg" fontWeight="500" role="alert">
            {loginError}
          </Text>
        )}

        <Button
          type="submit"
          w="full"
          minH="46px"
          rounded="full"
          variant="outline"
          borderColor="brand.solid"
          color="fg.default"
          fontWeight="600"
          loading={loginMutation.isPending}
          _hover={{ bg: "bg.subtle" }}
        >
          Masuk ke Dashboard Admin
        </Button>
      </Stack>
    </form>
  )

  if (!allowRegister) {
    return loginForm
  }

  return (
    <Tabs.Root defaultValue="login" variant="plain" fitted>
      <Tabs.List
        bg="bg.subtle"
        p={1}
        borderRadius="pill"
        borderWidth="1px"
        borderColor="border.subtle"
        mb={5}
      >
        <Tabs.Trigger
          value="login"
          rounded="full"
          minH="40px"
          fontSize="sm"
          fontWeight="600"
          color="fg.muted"
          _selected={{ bg: "bg.surface", color: "fg.default", boxShadow: "soft" }}
        >
          Masuk
        </Tabs.Trigger>
        <Tabs.Trigger
          value="register"
          rounded="full"
          minH="40px"
          fontSize="sm"
          fontWeight="600"
          color="fg.muted"
          _selected={{ bg: "bg.surface", color: "fg.default", boxShadow: "soft" }}
        >
          Daftar Toko Baru
        </Tabs.Trigger>
      </Tabs.List>

      <Tabs.Content value="login" p={0}>
        {loginForm}
      </Tabs.Content>

      <Tabs.Content value="register" p={0}>
        <form onSubmit={handleRegisterSubmit} noValidate>
          <Stack gap={3.5}>
            <Field.Root>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Nama Toko Buket
              </Field.Label>
              <Input
                type="text"
                placeholder="Contoh: Mekar Florist"
                value={storeName}
                onChange={(e) => {
                  const next = e.target.value
                  setStoreName(next)
                  if (!slugTouched) {
                    setSlug(slugifyStoreName(next))
                  }
                }}
                bg="bg.subtle"
                borderColor="border.subtle"
                borderRadius="input"
                minH="44px"
                fontSize={{ base: "16px", md: "14px" }}
                _focusVisible={{ borderColor: "brand.focusRing", boxShadow: "0 0 0 1px #4A5A35" }}
              />
            </Field.Root>

            <Field.Root>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Slug Link Order Bio
              </Field.Label>
              <Input
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="mekar-florist"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(slugifyStoreName(e.target.value))
                }}
                fontFamily="mono"
                bg="bg.subtle"
                borderColor="border.subtle"
                borderRadius="input"
                minH="44px"
                fontSize={{ base: "16px", md: "13px" }}
                _focusVisible={{ borderColor: "brand.focusRing", boxShadow: "0 0 0 1px #4A5A35" }}
              />
              <Field.HelperText fontSize="12px" color="fg.muted">
                Tautan pembeli: /order/{slug || "nama-toko"}
              </Field.HelperText>
            </Field.Root>

            <Field.Root>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Nama Pemilik
              </Field.Label>
              <Input
                type="text"
                autoComplete="name"
                placeholder="Nama lengkap"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                bg="bg.subtle"
                borderColor="border.subtle"
                borderRadius="input"
                minH="44px"
                fontSize={{ base: "16px", md: "14px" }}
                _focusVisible={{ borderColor: "brand.focusRing", boxShadow: "0 0 0 1px #4A5A35" }}
              />
            </Field.Root>

            <Field.Root>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Email
              </Field.Label>
              <Input
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                placeholder="nama@tokobuket.id"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                bg="bg.subtle"
                borderColor="border.subtle"
                borderRadius="input"
                minH="44px"
                fontSize={{ base: "16px", md: "14px" }}
                _focusVisible={{ borderColor: "brand.focusRing", boxShadow: "0 0 0 1px #4A5A35" }}
              />
            </Field.Root>

            <Field.Root>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Kata Sandi
              </Field.Label>
              <Input
                type="password"
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                bg="bg.subtle"
                borderColor="border.subtle"
                borderRadius="input"
                minH="44px"
                fontSize={{ base: "16px", md: "14px" }}
                _focusVisible={{ borderColor: "brand.focusRing", boxShadow: "0 0 0 1px #4A5A35" }}
              />
            </Field.Root>

            {regError && (
              <Text fontSize="13px" color="status.danger.fg" fontWeight="500" role="alert">
                {regError}
              </Text>
            )}

            <Button
              type="submit"
              w="full"
              minH="46px"
              rounded="full"
              variant="outline"
              borderColor="brand.solid"
              color="fg.default"
              fontWeight="600"
              loading={registerMutation.isPending}
              _hover={{ bg: "bg.subtle" }}
            >
              Buat Toko &amp; Mulai
            </Button>
          </Stack>
        </form>
      </Tabs.Content>
    </Tabs.Root>
  )
}
