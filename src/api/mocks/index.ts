import type {
  AuthMeResponse,
  AuthSessionResponse,
  ConfirmPaymentResponse,
  LedgerSummaryResponse,
  OrderDetailResponse,
  OrderDTO,
  PublicOrderRequest,
  PublicOrderResponse,
  PublicPaymentDetailResponse,
  PublicStoreResponse,
} from "../types"
import { HanaMockError, handleHanaMockRequest } from "./hanaHandlers"
import {
  MOCK_AGENT_RUNS,
  MOCK_CATALOG,
  MOCK_LEDGER_ENTRIES,
  MOCK_MATERIALS,
  MOCK_ORDER_ITEMS,
  MOCK_ORDERS,
  MOCK_RESTOCK_DRAFTS,
  MOCK_SLOTS,
  MOCK_STORE,
  MOCK_USER,
} from "./data"

export class MockNotFoundError extends Error {
  readonly code: string
  readonly status: number

  constructor(code: string, message: string, status = 404) {
    super(message)
    this.code = code
    this.status = status
  }
}

export async function handleMockRequest<T>(
  method: string,
  path: string,
  _body?: unknown
): Promise<T> {
  const cleanPath = path.split("?")[0]

  if (method === "GET" && cleanPath === "/health") {
    return { ok: true, db: "mock" } as T
  }

  if (method === "POST" && (cleanPath === "/auth/demo" || cleanPath === "/auth/login")) {
    const payload: AuthSessionResponse = {
      token: "mock-jwt-arumpuspa-demo",
      user: MOCK_USER,
      store: MOCK_STORE,
    }
    return payload as T
  }

  if (method === "POST" && cleanPath === "/auth/register") {
    const input = (_body ?? {}) as Partial<{
      storeName: string
      slug: string
      ownerName: string
      email: string
    }>
    const cleanSlug = (input.slug ?? "toko-baru").trim().toLowerCase()
    const now = new Date().toISOString()
    const storeId = `store_${cleanSlug.replace(/[^a-z0-9]/g, "") || "new"}`
    const payload: AuthSessionResponse = {
      token: `mock-jwt-${storeId}`,
      user: {
        id: `user_${storeId}`,
        storeId,
        email: (input.email ?? "pemilik@toko.example").trim(),
        name: (input.ownerName ?? "Pemilik Toko").trim(),
        role: "SELLER",
        createdAt: now,
      },
      store: {
        id: storeId,
        slug: cleanSlug,
        name: (input.storeName ?? "Toko Buket Baru").trim(),
        isDemo: false,
        dailyCapacityDefault: 5,
        dailyMinutesDefault: 240,
        targetMarginPct: 40,
        createdAt: now,
      },
    }
    return payload as T
  }

  if (method === "GET" && cleanPath === "/auth/me") {
    const payload: AuthMeResponse = {
      user: MOCK_USER,
      store: MOCK_STORE,
    }
    return payload as T
  }

  if (method === "POST" && cleanPath === "/demo/reset") {
    return { ok: true, resetAt: new Date().toISOString() } as T
  }

  if (method === "GET" && cleanPath === "/materials") {
    return { items: MOCK_MATERIALS } as T
  }

  if (method === "GET" && cleanPath === "/catalog") {
    return { items: MOCK_CATALOG } as T
  }

  try {
    const delegated = handleHanaMockRequest<T>(method, cleanPath, _body)
    if (delegated.handled) return delegated.data
  } catch (err) {
    if (err instanceof HanaMockError) {
      throw new MockNotFoundError(err.code, err.message, err.status)
    }
    throw err
  }

  if (method === "GET" && cleanPath === "/orders") {
    const query = path.includes("?") ? new URLSearchParams(path.split("?")[1]) : null
    const statusFilter = query?.get("status")
    const filtered = statusFilter
      ? MOCK_ORDERS.filter((o) => o.status === statusFilter)
      : MOCK_ORDERS
    return { orders: filtered } as T
  }

  if (method === "POST" && cleanPath.startsWith("/orders/") && cleanPath.endsWith("/resend-email")) {
    const orderId = cleanPath.replace("/orders/", "").replace(/\/resend-email$/, "")
    const order = MOCK_ORDERS.find((o) => o.id === orderId)
    if (!order) {
      throw new MockNotFoundError("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
    }
    order.emailStatus = "SENT"
    return { orderId: order.id, emailStatus: order.emailStatus } as T
  }

  if (method === "GET" && cleanPath.startsWith("/orders/")) {
    const orderId = cleanPath.replace("/orders/", "")
    const order = MOCK_ORDERS.find((o) => o.id === orderId)
    if (!order) {
      throw new MockNotFoundError("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
    }
    const detail: OrderDetailResponse = {
      order,
      items: MOCK_ORDER_ITEMS.filter((item) => item.orderId === order.id),
      agentRun: MOCK_AGENT_RUNS.find((run) => run.orderId === order.id) ?? null,
      slotStatus: MOCK_SLOTS[0] ?? null,
    }
    return detail as T
  }

  if (method === "GET" && cleanPath === "/restock-drafts") {
    return { drafts: MOCK_RESTOCK_DRAFTS } as T
  }

  if (method === "GET" && cleanPath === "/ledger/summary") {
    const revenue = MOCK_LEDGER_ENTRIES.filter((e) => e.entryType === "REVENUE").reduce(
      (sum, e) => sum + e.amount,
      0
    )
    const cogsHpp = MOCK_LEDGER_ENTRIES.filter((e) => e.entryType === "COGS_HPP").reduce(
      (sum, e) => sum + e.amount,
      0
    )
    const restockExpense = MOCK_LEDGER_ENTRIES.filter(
      (e) => e.entryType === "RESTOCK_EXPENSE"
    ).reduce((sum, e) => sum + e.amount, 0)
    const payload: LedgerSummaryResponse = {
      revenue,
      cogsHpp,
      restockExpense,
      netProfit: revenue - cogsHpp - restockExpense,
      entries: MOCK_LEDGER_ENTRIES,
      slots: MOCK_SLOTS,
    }
    return payload as T
  }

  if (method === "GET" && cleanPath.startsWith("/public/stores/") && !cleanPath.endsWith("/orders")) {
    const slug = cleanPath.replace("/public/stores/", "")
    if (slug !== MOCK_STORE.slug) {
      throw new MockNotFoundError("STORE_NOT_FOUND", "Toko tidak ditemukan.")
    }
    const payload: PublicStoreResponse = {
      store: {
        id: MOCK_STORE.id,
        slug: MOCK_STORE.slug,
        name: MOCK_STORE.name,
      },
      catalogSummary: MOCK_CATALOG.filter((c) => c.isActive).map((c) => ({
        id: c.id,
        name: c.name,
        itemType: c.itemType,
        craftType: c.craftType,
        sellingPrice: c.sellingPrice,
        stemsPerPack: c.stemsPerPack,
        imageUrl: c.imageUrl,
      })),
    }
    return payload as T
  }

  if (method === "POST" && cleanPath.startsWith("/public/stores/") && cleanPath.endsWith("/orders")) {
    const slug = cleanPath.replace("/public/stores/", "").replace(/\/orders$/, "")
    if (slug !== MOCK_STORE.slug) {
      throw new MockNotFoundError("STORE_NOT_FOUND", "Toko tidak ditemukan.")
    }
    const input = (_body ?? {}) as Partial<PublicOrderRequest>
    const rawMessage = (input.rawMessage ?? "").trim()
    if (!input.customerName?.trim() || rawMessage.length < 5 || !input.pickupDatetime) {
      throw new MockNotFoundError(
        "VALIDATION_ERROR",
        "Nama, tanggal ambil, dan pesan pesanan (minimal 5 karakter) wajib diisi.",
        400
      )
    }

    const seq = String(MOCK_ORDERS.length + 1).padStart(2, "0")
    const now = new Date().toISOString()
    const dateStamp = now.slice(0, 10).replace(/-/g, "")
    const orderCode = `ARP-${dateStamp}-${seq}`
    const orderId = `ord_pub_${Date.now()}`
    const agentRunId = `run_pub_${Date.now()}`

    const newOrder: OrderDTO = {
      id: orderId,
      storeId: MOCK_STORE.id,
      orderCode,
      source: "PUBLIC_LINK",
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail?.trim() || null,
      customerContact: input.customerContact?.trim() || null,
      orderMode: "CUSTOM_ITEM",
      rawChatText: rawMessage,
      wrappingColor: null,
      cardText: null,
      pickupDatetime: input.pickupDatetime,
      serviceFee: 25000,
      overheadFee: 2500,
      totalPrice: 0,
      estimatedHpp: 0,
      estimatedProfit: 0,
      paymentStatus: "UNPAID",
      status: "PENDING_APPROVAL",
      invoicePdfUrl: null,
      emailStatus: "PENDING",
      rejectionReason: null,
      createdAt: now,
      updatedAt: now,
    }
    MOCK_ORDERS.unshift(newOrder)

    const payload: PublicOrderResponse = {
      orderCode,
      status: "PENDING_APPROVAL",
      agentRunId,
    }
    return payload as T
  }

  if (
    method === "GET" &&
    cleanPath.startsWith("/public/orders/") &&
    cleanPath.endsWith("/payment")
  ) {
    const orderCode = decodeURIComponent(
      cleanPath.replace("/public/orders/", "").replace(/\/payment$/, "")
    )
    const query = path.includes("?") ? new URLSearchParams(path.split("?")[1]) : null
    const token = (query?.get("token") ?? "").trim()
    if (!token || token.toLowerCase() === "invalid") {
      throw new MockNotFoundError(
        "INVALID_PAYMENT_TOKEN",
        "Token pembayaran tidak valid atau kedaluwarsa. Buka kembali tautan dari email Nota PDF.",
        403
      )
    }

    const order = MOCK_ORDERS.find(
      (o) => o.orderCode.toLowerCase() === orderCode.toLowerCase()
    )
    if (!order) {
      throw new MockNotFoundError(
        "ORDER_NOT_FOUND",
        "Kode pesanan tidak ditemukan.",
        404
      )
    }

    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://arumpuspa.example"
    const payload: PublicPaymentDetailResponse = {
      orderCode: order.orderCode,
      storeName: MOCK_STORE.name,
      storeSlug: MOCK_STORE.slug,
      customerName: order.customerName,
      pickupDatetime: order.pickupDatetime,
      totalPrice: order.totalPrice,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentUrl: `${origin}/bayar/${encodeURIComponent(order.orderCode)}?token=${encodeURIComponent(token)}`,
      isDemoSimulation: true,
    }
    return payload as T
  }

  if (
    method === "POST" &&
    cleanPath.startsWith("/public/orders/") &&
    cleanPath.endsWith("/confirm-payment")
  ) {
    const orderCode = decodeURIComponent(
      cleanPath.replace("/public/orders/", "").replace(/\/confirm-payment$/, "")
    )
    const input = (_body ?? {}) as Partial<{ token: string }>
    const token = (input.token ?? "").trim()
    if (!token || token.toLowerCase() === "invalid") {
      throw new MockNotFoundError(
        "INVALID_PAYMENT_TOKEN",
        "Token pembayaran tidak valid. Buka kembali tautan dari email Nota PDF.",
        403
      )
    }

    const order = MOCK_ORDERS.find(
      (o) => o.orderCode.toLowerCase() === orderCode.toLowerCase()
    )
    if (!order) {
      throw new MockNotFoundError(
        "ORDER_NOT_FOUND",
        "Kode pesanan tidak ditemukan.",
        404
      )
    }

    const allowedStatuses = new Set(["CONFIRMED", "IN_PRODUCTION", "COMPLETED"])
    if (!allowedStatuses.has(order.status)) {
      throw new MockNotFoundError(
        "ORDER_NOT_CONFIRMED",
        "Pesanan belum disetujui penjual. Konfirmasi pembayaran hanya aktif setelah disetujui.",
        409
      )
    }

    if (order.paymentStatus === "PAID") {
      const payload: ConfirmPaymentResponse = {
        orderCode: order.orderCode,
        paymentStatus: "PAID",
        alreadyPaid: true,
        paidAt: order.updatedAt,
      }
      return payload as T
    }

    const paidAt = new Date().toISOString()
    order.paymentStatus = "PAID"
    order.updatedAt = paidAt

    const payload: ConfirmPaymentResponse = {
      orderCode: order.orderCode,
      paymentStatus: "PAID",
      alreadyPaid: false,
      paidAt,
    }
    return payload as T
  }

  throw new MockNotFoundError(
    "MOCK_NOT_IMPLEMENTED",
    `Endpoint mock belum tersedia: ${method} ${cleanPath}`,
    501
  )
}
