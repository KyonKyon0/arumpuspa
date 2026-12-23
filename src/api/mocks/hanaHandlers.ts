import type {
  ApproveOrderRequest,
  ApproveOrderResponse,
  CatalogItemDTO,
  ChatIntakeRequest,
  ChatIntakeResponse,
  MaterialDTO,
  RejectOrderRequest,
} from "../types"
import {
  MOCK_AGENT_RUNS,
  MOCK_CATALOG,
  MOCK_LEDGER_ENTRIES,
  MOCK_MATERIALS,
  MOCK_ORDER_ITEMS,
  MOCK_ORDERS,
  MOCK_RESTOCK_DRAFTS,
  MOCK_STORE,
} from "./data"

export class HanaMockError extends Error {
  readonly code: string
  readonly status: number

  constructor(code: string, message: string, status = 404) {
    super(message)
    this.code = code
    this.status = status
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Handles Hana (`D2`) mock API mutations: materials, catalog, chat-intake,
 * approve (with Non-Catalog Lock 409), reject, and restock draft actions.
 * Returns `{ handled: false }` when the route belongs to another module.
 */
export function handleHanaMockRequest<T>(
  method: string,
  cleanPath: string,
  body?: unknown
): { handled: true; data: T } | { handled: false } {
  if (method === "POST" && cleanPath === "/materials") {
    const input = (body ?? {}) as Partial<MaterialDTO>
    const created: MaterialDTO = {
      id: `mat_${Date.now()}`,
      storeId: MOCK_STORE.id,
      name: input.name ?? "Bahan Baru",
      category: input.category ?? "ACCESSORY",
      color: input.color ?? "netral",
      unit: input.unit ?? "pcs",
      stockQty: round2(input.stockQty ?? 0),
      minStock: round2(input.minStock ?? 0),
      unitCost: Math.round(input.unitCost ?? 0),
      updatedAt: new Date().toISOString(),
    }
    MOCK_MATERIALS.unshift(created)
    return { handled: true, data: { item: created } as T }
  }

  if (method === "PATCH" && cleanPath.startsWith("/materials/")) {
    const id = cleanPath.replace("/materials/", "")
    const mat = MOCK_MATERIALS.find((m) => m.id === id)
    if (!mat) throw new HanaMockError("MATERIAL_NOT_FOUND", "Bahan tidak ditemukan.")
    const patch = (body ?? {}) as Partial<MaterialDTO> & { stockDelta?: number }
    if (patch.name !== undefined) mat.name = patch.name
    if (patch.category !== undefined) mat.category = patch.category
    if (patch.color !== undefined) mat.color = patch.color
    if (patch.unit !== undefined) mat.unit = patch.unit
    if (patch.stockQty !== undefined) {
      mat.stockQty = Math.max(0, round2(patch.stockQty))
    } else if (patch.stockDelta !== undefined) {
      mat.stockQty = Math.max(0, round2(mat.stockQty + patch.stockDelta))
    }
    if (patch.minStock !== undefined) mat.minStock = Math.max(0, round2(patch.minStock))
    if (patch.unitCost !== undefined) mat.unitCost = Math.max(0, Math.round(patch.unitCost))
    mat.updatedAt = new Date().toISOString()
    return { handled: true, data: { item: mat } as T }
  }

  if (method === "POST" && cleanPath === "/catalog") {
    const input = (body ?? {}) as Partial<CatalogItemDTO>
    const created: CatalogItemDTO = {
      id: `cat_${Date.now()}`,
      storeId: MOCK_STORE.id,
      name: input.name ?? "Item Katalog Baru",
      itemType: input.itemType ?? "CENTERPIECE",
      craftType: input.craftType ?? "PIPEWIRE",
      sellingPrice: Math.round(input.sellingPrice ?? 10000),
      stemsPerPack: Math.max(1, Math.round(input.stemsPerPack ?? 1)),
      craftMinutes: Math.max(1, Math.round(input.craftMinutes ?? 20)),
      bomRecipe: input.bomRecipe ?? [],
      imageUrl: input.imageUrl ?? null,
      isActive: input.isActive ?? true,
    }
    MOCK_CATALOG.unshift(created)
    return { handled: true, data: { item: created } as T }
  }

  if (method === "PATCH" && cleanPath.startsWith("/catalog/")) {
    const id = cleanPath.replace("/catalog/", "")
    const item = MOCK_CATALOG.find((c) => c.id === id)
    if (!item) throw new HanaMockError("CATALOG_NOT_FOUND", "Item katalog tidak ditemukan.")
    Object.assign(item, (body ?? {}) as Partial<CatalogItemDTO>)
    return { handled: true, data: { item } as T }
  }

  if (method === "POST" && cleanPath === "/webhooks/chat-intake") {
    const input = (body ?? {}) as Partial<ChatIntakeRequest>
    const lower = (input.rawMessage ?? "").trim().toLowerCase()
    const isFaq =
      (lower.includes("buka") || lower.includes("alamat") || lower.includes("halo")) &&
      !lower.includes("mau") &&
      !lower.includes("pesan") &&
      !lower.includes("buket") &&
      !lower.includes("budget")

    if (isFaq) {
      const faqRun = MOCK_AGENT_RUNS.find((r) => r.status === "FAQ_CLOSED")
      const response: ChatIntakeResponse = {
        classification: "FAQ_GREETING",
        agentRunId: faqRun?.id ?? `run_faq_${Date.now()}`,
        status: "FAQ_CLOSED",
        steps: faqRun?.stepsLog ?? [],
        warnings: [],
        proposedReply:
          faqRun?.proposedReply ??
          "Halo! Arumpuspa buka setiap hari pukul 08.00–20.00 WIB.",
      }
      return { handled: true, data: response as T }
    }

    const isNonCat =
      lower.includes("anggrek") ||
      lower.includes("non-katalog") ||
      lower.includes("di luar katalog")
    const isCrochet = lower.includes("crochet") && lower.includes("50k")
    const targetOrderId = isNonCat
      ? "ord_pending_03_locked"
      : isCrochet
        ? "ord_pending_02_margin"
        : "ord_pending_01"
    const run =
      MOCK_AGENT_RUNS.find((r) => r.orderId === targetOrderId) ?? MOCK_AGENT_RUNS[0]
    const response: ChatIntakeResponse = {
      classification: "ORDER_REQUEST",
      orderId: targetOrderId,
      agentRunId: run.id,
      status: "PENDING_APPROVAL",
      steps: run.stepsLog,
      warnings: run.warnings,
      proposedReply: run.proposedReply ?? "Pesanan sedang menunggu persetujuan penjual.",
    }
    return { handled: true, data: response as T }
  }

  if (method === "POST" && cleanPath.startsWith("/orders/") && cleanPath.endsWith("/approve")) {
    const orderId = cleanPath.replace("/orders/", "").replace(/\/approve$/, "")
    const order = MOCK_ORDERS.find((o) => o.id === orderId)
    if (!order) throw new HanaMockError("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
    if (order.status !== "PENDING_APPROVAL") {
      throw new HanaMockError("INVALID_STATUS", "Pesanan sudah diproses sebelumnya.", 409)
    }
    const payload = (body ?? {}) as Partial<ApproveOrderRequest>
    const nonCatItems = MOCK_ORDER_ITEMS.filter(
      (i) => i.orderId === order.id && i.isNonCatalog
    )
    if (nonCatItems.length > 0) {
      const provided = payload.nonCatalogPricing ?? []
      const missing = nonCatItems.some((item) => {
        const match = provided.find((p) => p.orderItemId === item.id)
        return (
          !match ||
          !(match.unitPrice > 0 && match.unitCostOverride > 0 && match.craftMinutesOverride > 0)
        )
      })
      if (missing) {
        throw new HanaMockError(
          "NON_CATALOG_LOCKED",
          "Lengkapi harga jual, estimasi modal, dan menit pembuatan untuk seluruh item non-katalog.",
          409
        )
      }
      for (const p of provided) {
        const target = nonCatItems.find((i) => i.id === p.orderItemId)
        if (target) {
          target.unitPrice = p.unitPrice
          target.unitCostOverride = p.unitCostOverride
          target.craftMinutesOverride = p.craftMinutesOverride
        }
      }
    }
    order.status = "CONFIRMED"
    order.serviceFee = payload.finalServiceFee ?? order.serviceFee
    order.totalPrice = payload.finalTotalPrice ?? order.totalPrice
    order.paymentStatus = payload.paymentStatus ?? order.paymentStatus
    order.customerEmail = payload.customerEmail ?? order.customerEmail
    order.emailStatus = order.customerEmail ? "SENT" : "SKIPPED_NO_EMAIL"
    order.updatedAt = new Date().toISOString()

    MOCK_LEDGER_ENTRIES.unshift(
      {
        id: `led_rev_${Date.now()}`,
        storeId: MOCK_STORE.id,
        orderId: order.id,
        restockDraftId: null,
        entryType: "REVENUE",
        amount: order.totalPrice,
        description: `Penjualan ${order.orderCode} (simulasi)`,
        createdAt: new Date().toISOString(),
      },
      {
        id: `led_hpp_${Date.now()}`,
        storeId: MOCK_STORE.id,
        orderId: order.id,
        restockDraftId: null,
        entryType: "COGS_HPP",
        amount: order.estimatedHpp,
        description: `HPP ${order.orderCode} (simulasi)`,
        createdAt: new Date().toISOString(),
      }
    )

    const response: ApproveOrderResponse = {
      order,
      invoicePdfUrl: null,
      emailStatus: order.emailStatus,
      restockDraft:
        MOCK_RESTOCK_DRAFTS.find((d) => d.status === "PENDING_APPROVAL") ?? null,
    }
    return { handled: true, data: response as T }
  }

  if (method === "POST" && cleanPath.startsWith("/orders/") && cleanPath.endsWith("/reject")) {
    const orderId = cleanPath.replace("/orders/", "").replace(/\/reject$/, "")
    const order = MOCK_ORDERS.find((o) => o.id === orderId)
    if (!order) throw new HanaMockError("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
    const payload = (body ?? {}) as Partial<RejectOrderRequest>
    order.status = "REJECTED"
    order.rejectionReason = payload.reason ?? "Ditolak penjual"
    order.updatedAt = new Date().toISOString()
    return { handled: true, data: { order } as T }
  }

  if (
    method === "POST" &&
    cleanPath.startsWith("/restock-drafts/") &&
    cleanPath.endsWith("/approve")
  ) {
    const id = cleanPath.replace("/restock-drafts/", "").replace(/\/approve$/, "")
    const draft = MOCK_RESTOCK_DRAFTS.find((d) => d.id === id)
    if (!draft) throw new HanaMockError("RESTOCK_NOT_FOUND", "Draf restock tidak ditemukan.")
    const payload = (body ?? {}) as {
      items?: Array<{ materialId: string; qtyToBuy: number; unitCost: number }>
    }
    let total = 0
    for (const row of payload.items ?? draft.items) {
      const mat = MOCK_MATERIALS.find((m) => m.id === row.materialId)
      if (mat) {
        mat.stockQty = round2(mat.stockQty + row.qtyToBuy)
        mat.updatedAt = new Date().toISOString()
      }
      total += Math.round(row.qtyToBuy * row.unitCost)
    }
    draft.status = "APPROVED"
    draft.estimatedTotalCost = total
    draft.reviewedAt = new Date().toISOString()
    MOCK_LEDGER_ENTRIES.unshift({
      id: `led_rst_${Date.now()}`,
      storeId: MOCK_STORE.id,
      orderId: null,
      restockDraftId: draft.id,
      entryType: "RESTOCK_EXPENSE",
      amount: total,
      description: `Belanja restock #${draft.id.slice(-6).toUpperCase()} (simulasi)`,
      createdAt: new Date().toISOString(),
    })
    return { handled: true, data: { draft } as T }
  }

  if (
    method === "POST" &&
    cleanPath.startsWith("/restock-drafts/") &&
    cleanPath.endsWith("/reject")
  ) {
    const id = cleanPath.replace("/restock-drafts/", "").replace(/\/reject$/, "")
    const draft = MOCK_RESTOCK_DRAFTS.find((d) => d.id === id)
    if (!draft) throw new HanaMockError("RESTOCK_NOT_FOUND", "Draf restock tidak ditemukan.")
    draft.status = "REJECTED"
    draft.reviewedAt = new Date().toISOString()
    return { handled: true, data: { draft } as T }
  }

  return { handled: false }
}
