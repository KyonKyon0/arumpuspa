import { Card, Flex, Heading, Spinner, Stack, Text } from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom"
import { apiClient, getAuthToken } from "./api/client"
import { useAuthSession } from "./api/hooks/auth"
import type { OrderDTO } from "./api/types"
import { AppShell } from "./components/layout/AppShell"
import { KpiRing } from "./components/ui/KpiRing"
import { StatusBadge } from "./components/ui/StatusBadge"
import { LoginPage } from "./pages/Login/LoginPage"
import { LedgerPage } from "./pages/Ledger/LedgerPage"
import { CartProvider } from "./pages/PublicOrder/cartContext"
import { PublicCartPage } from "./pages/PublicOrder/PublicCartPage"
import { PublicOrderPage } from "./pages/PublicOrder/PublicOrderPage"

function AuthLoadingScreen() {
  return (
    <Flex minH="100dvh" align="center" justify="center" bg="bg.canvas" color="fg.default">
      <Stack align="center" gap={3}>
        <Spinner size="md" color="brand.focusRing" />
        <Text fontSize="sm" color="fg.muted">
          Memuat ruang kerja toko...
        </Text>
      </Stack>
    </Flex>
  )
}

function ProtectedLayout() {
  const token = getAuthToken()
  const location = useLocation()
  const { data: session, isLoading, isError } = useAuthSession()

  const { data: ordersData } = useQuery<{ orders: OrderDTO[] }>({
    queryKey: ["orders", "pending-count"],
    queryFn: () => apiClient.get<{ orders: OrderDTO[] }>("/orders?status=PENDING_APPROVAL"),
    enabled: Boolean(session),
    staleTime: 15_000,
  })

  const returnTarget = `${location.pathname}${location.search}`

  if (!token) {
    return (
      <Navigate
        to={`/admin/login?next=${encodeURIComponent(returnTarget)}`}
        state={{ from: returnTarget }}
        replace
      />
    )
  }
  if (isLoading) {
    return <AuthLoadingScreen />
  }
  if (isError || !session) {
    return (
      <Navigate
        to={`/admin/login?next=${encodeURIComponent(returnTarget)}`}
        state={{ from: returnTarget }}
        replace
      />
    )
  }

  const pendingCount = (ordersData?.orders ?? []).filter(
    (order) => order.status === "PENDING_APPROVAL"
  ).length

  return (
    <AppShell
      store={session.store}
      user={session.user}
      pendingApprovalCount={pendingCount}
    />
  )
}

interface WorkspacePlaceholderProps {
  title: string
  phase: string
  description: string
}

function WorkspacePlaceholder({ title, phase, description }: WorkspacePlaceholderProps) {
  return (
    <Stack gap={5} maxW="1040px">
      <Flex align="center" justify="space-between" wrap="wrap" gap={3}>
        <Stack display={{ base: "flex", lg: "none" }} gap={1}>
          <Heading as="h1" fontSize="22px" fontWeight="700">
            {title}
          </Heading>
          <Text fontSize="sm" color="fg.muted">
            {description}
          </Text>
        </Stack>
        <Text display={{ base: "none", lg: "block" }} fontSize="13px" color="fg.muted">
          {description}
        </Text>
        <StatusBadge variant="PENDING_APPROVAL" label={`Dijadwalkan ${phase}`} />
      </Flex>

      <Card.Root className="glass-dash-pane" borderRadius="22px" p={6}>
        <Flex gap={6} wrap="wrap" align="center">
          <KpiRing label="Target Margin" value={48} caption="Contoh token KPI" tone="safe" />
          <KpiRing label="Kesiapan Stok" value={62} caption="Cek sisa kertas" tone="warn" />
          <KpiRing label="Slot Besok" value={40} valueText="2/5" caption="Tersedia" tone="safe" />
        </Flex>
      </Card.Root>
    </Stack>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <CartProvider>
        <Routes>
          {/* Halaman Pembeli (Publik, Tanpa Login) — Katalog & Keranjang terpisah */}
          <Route path="/" element={<PublicOrderPage />} />
          <Route path="/keranjang" element={<PublicCartPage />} />
          <Route path="/order/:storeSlug" element={<PublicOrderPage />} />
          <Route path="/order/:storeSlug/keranjang" element={<PublicCartPage />} />

        {/* Login Admin Penjual (1 Toko + 1-Click Demo Login untuk Juri) */}
        <Route path="/admin/login" element={<LoginPage />} />

        {/* Dashboard Admin Penjual (Terproteksi) */}
        <Route path="/admin" element={<ProtectedLayout />}>
          <Route index element={<Navigate to="/admin/inbox" replace />} />
          <Route
            path="inbox"
            element={
              <WorkspacePlaceholder
                title="Inbox & Simulator"
                phase="Phase 3 (Hana)"
                description="Pesanan dari WA Bisnis (webhook) & form pembeli, 3 preset simulator, dan panel Live Agent Log."
              />
            }
          />
          <Route
            path="approvals"
            element={
              <WorkspacePlaceholder
                title="Approval Gate (HITL)"
                phase="Phase 4 (Hana)"
                description="Tinjau racikan AI, peringatan stok/margin, dan kunci harga item non-katalog."
              />
            }
          />
          <Route
            path="inventory"
            element={
              <WorkspacePlaceholder
                title="Stok Bahan & Katalog"
                phase="Phase 2 (Hana)"
                description="Kelola bahan baku pecahan (0,5 lembar), katalog BOM, dan draf restock AI."
              />
            }
          />
          <Route path="ledger" element={<LedgerPage />} />
        </Route>

        {/* Alias kompatibilitas bila ada tautan lama */}
        <Route path="/login" element={<Navigate to="/admin/login" replace />} />
        <Route path="/inbox" element={<Navigate to="/admin/inbox" replace />} />
        <Route path="/approvals" element={<Navigate to="/admin/approvals" replace />} />
        <Route path="/inventory" element={<Navigate to="/admin/inventory" replace />} />
        <Route path="/ledger" element={<Navigate to="/admin/ledger" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </CartProvider>
    </BrowserRouter>
  )
}
