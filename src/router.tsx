import { Flex, Spinner, Stack, Text } from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { lazy, Suspense } from "react"
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom"
import { apiClient, getAuthToken } from "./api/client"
import { useAuthSession } from "./api/hooks/auth"
import type { OrderDTO } from "./api/types"
import { CartProvider } from "./pages/PublicOrder/cartContext"
import { PublicOrderPage } from "./pages/PublicOrder/PublicOrderPage"

const AppShell = lazy(() =>
  import("./components/layout/AppShell").then((m) => ({ default: m.AppShell }))
)
const PublicCartPage = lazy(() =>
  import("./pages/PublicOrder/PublicCartPage").then((m) => ({
    default: m.PublicCartPage,
  }))
)
const PublicPaymentPage = lazy(() =>
  import("./pages/PublicPayment/PublicPaymentPage").then((m) => ({
    default: m.PublicPaymentPage,
  }))
)
const LoginPage = lazy(() =>
  import("./pages/Login/LoginPage").then((m) => ({ default: m.LoginPage }))
)
const InboxPage = lazy(() =>
  import("./pages/Inbox/InboxPage").then((m) => ({ default: m.InboxPage }))
)
const ApprovalsPage = lazy(() =>
  import("./pages/Approvals/ApprovalsPage").then((m) => ({ default: m.ApprovalsPage }))
)
const InventoryPage = lazy(() =>
  import("./pages/Inventory/InventoryPage").then((m) => ({ default: m.InventoryPage }))
)
const LedgerPage = lazy(() =>
  import("./pages/Ledger/LedgerPage").then((m) => ({ default: m.LedgerPage }))
)

function PageLoadingScreen({ label = "Memuat halaman..." }: { label?: string }) {
  return (
    <Flex minH="60dvh" align="center" justify="center" bg="bg.canvas" color="fg.default">
      <Stack align="center" gap={3}>
        <Spinner size="md" color="brand.focusRing" />
        <Text fontSize="sm" color="fg.muted">
          {label}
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
    return <PageLoadingScreen label="Memuat ruang kerja toko..." />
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
        <Suspense fallback={<PageLoadingScreen />}>
          <Routes>
            {/* Halaman Pembeli (Publik, Tanpa Login) — Katalog, Keranjang, & Pembayaran QR */}
            <Route path="/" element={<PublicOrderPage />} />
            <Route path="/keranjang" element={<PublicCartPage />} />
            <Route path="/order/:storeSlug" element={<PublicOrderPage />} />
            <Route path="/order/:storeSlug/keranjang" element={<PublicCartPage />} />
            <Route path="/bayar/:orderCode" element={<PublicPaymentPage />} />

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
        </Suspense>
      </CartProvider>
    </BrowserRouter>
  )
}
