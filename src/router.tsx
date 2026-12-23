import { Flex, Spinner, Stack, Text } from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom"
import { apiClient, getAuthToken } from "./api/client"
import { useAuthSession } from "./api/hooks/auth"
import type { OrderDTO } from "./api/types"
import { AppShell } from "./components/layout/AppShell"
import { ApprovalsPage } from "./pages/Approvals/ApprovalsPage"
import { InboxPage } from "./pages/Inbox/InboxPage"
import { InventoryPage } from "./pages/Inventory/InventoryPage"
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
          <Route path="inbox" element={<InboxPage />} />
          <Route path="approvals" element={<ApprovalsPage />} />
          <Route path="inventory" element={<InventoryPage />} />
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
