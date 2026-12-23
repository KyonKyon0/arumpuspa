import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import type { CatalogSummaryItem } from "./CatalogDetailDialog"
import type { CustomDraftItem } from "./CustomBouquetTray"

const STORAGE_KEY = "arumpuspa_public_cart_v1"

export interface CustomFlowerLine {
  catalogItemId: string
  name: string
  color: string
  qty: number
  stemsPerPack: number
  unitPrice: number
}

export interface CartEntry {
  id: string
  kind: "PACKAGE" | "CUSTOM_BOUQUET" | "BUDGET_REQUEST"
  name: string
  imageUrl: string | null
  subtitle: string
  wrappingColor?: string
  cardText?: string
  flowers?: CustomFlowerLine[]
  note?: string
  /** Unit price of the item (for custom bouquet, flowers subtotal before wrapping/service). */
  unitPrice: number
  serviceFeeMin?: number
  serviceFeeMax?: number
  qty: number
  selected: boolean
}

interface PersistedCartState {
  items: CartEntry[]
  customDraft: CustomDraftItem[]
  customWrappingColor: string | null
  customCardText: string
}

function loadPersistedState(): PersistedCartState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return { items: [], customDraft: [], customWrappingColor: null, customCardText: "" }
    }
    const parsed = JSON.parse(raw) as Partial<PersistedCartState>
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      customDraft: Array.isArray(parsed.customDraft) ? parsed.customDraft : [],
      customWrappingColor:
        typeof parsed.customWrappingColor === "string" ? parsed.customWrappingColor : null,
      customCardText: typeof parsed.customCardText === "string" ? parsed.customCardText : "",
    }
  } catch {
    return { items: [], customDraft: [], customWrappingColor: null, customCardText: "" }
  }
}

/**
 * Serialize selected cart items into clean Indonesian text matching the existing
 * `POST /api/public/stores/:slug/orders` `rawMessage` contract without backend changes.
 */
export function serializeCartToRawMessage(
  selectedItems: CartEntry[],
  extraNote?: string
): string {
  const lines = selectedItems.map((entry) => {
    if (entry.kind === "CUSTOM_BOUQUET" && entry.flowers && entry.flowers.length > 0) {
      const parts = entry.flowers.map((f) =>
        f.stemsPerPack > 1
          ? `${f.qty} pack ${f.name} (${f.qty * f.stemsPerPack} tangkai, ${f.color.toLowerCase()})`
          : `${f.qty} tangkai ${f.name} (${f.color.toLowerCase()})`
      )
      const wrap = entry.wrappingColor ? `, wrapping ${entry.wrappingColor.toLowerCase()}` : ""
      const card = entry.cardText ? `, kartu ucapan: "${entry.cardText}"` : ""
      const qtyPrefix = entry.qty > 1 ? `${entry.qty}x ` : ""
      return `- ${qtyPrefix}Custom Bouquet: ${parts.join(", ")}${wrap}${card}`
    }
    if (entry.kind === "BUDGET_REQUEST") {
      const budgetText =
        entry.unitPrice > 0 ? ` (budget Rp${entry.unitPrice.toLocaleString("id-ID")})` : ""
      return `- ${entry.qty}x Request sesuai budget${budgetText}: ${entry.note ?? entry.subtitle}`
    }
    const wrap = entry.wrappingColor ? `, wrapping ${entry.wrappingColor.toLowerCase()}` : ""
    return `- ${entry.qty}x ${entry.name}${wrap}`
  })

  const noteLine = extraNote?.trim() ? `\nCatatan tambahan: ${extraNote.trim()}` : ""
  return `Halo kak, saya mau pesan:\n${lines.join("\n")}${noteLine}`
}

interface CartContextValue {
  items: CartEntry[]
  customDraft: CustomDraftItem[]
  customWrappingColor: string | null
  customCardText: string
  cartCount: number
  selectedCount: number
  addPackageToCart: (item: CatalogSummaryItem, wrappingColor: string, qty: number) => void
  addBudgetRequestToCart: (note: string, estimatedBudget?: number) => void
  saveCustomFlower: (item: CatalogSummaryItem, color: string, qty: number) => void
  updateCustomDraftQty: (draftId: string, delta: number) => void
  removeCustomDraftItem: (draftId: string) => void
  clearCustomDraft: () => void
  setCustomWrappingColor: (color: string | null) => void
  setCustomCardText: (text: string) => void
  commitCustomBouquetToCart: () => boolean
  updateItemQty: (id: string, delta: number) => void
  toggleItemSelected: (id: string) => void
  toggleSelectAll: (selected: boolean) => void
  removeItem: (id: string) => void
  clearCart: () => void
  removeOrderedSelectedItems: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedCartState>(() => loadPersistedState())

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors in restricted browsers.
    }
  }, [state])

  const value = useMemo<CartContextValue>(() => {
    const cartCount = state.items.reduce((sum, entry) => sum + entry.qty, 0)
    const selectedCount = state.items.filter((e) => e.selected).length

    const addPackageToCart = (item: CatalogSummaryItem, wrappingColor: string, qty: number) => {
      const cleanWrap = wrappingColor.trim()
      const id = `pkg::${item.id}::${cleanWrap.toLowerCase()}`
      setState((prev) => {
        const existing = prev.items.find((entry) => entry.id === id)
        if (existing) {
          return {
            ...prev,
            items: prev.items.map((entry) =>
              entry.id === id ? { ...entry, qty: entry.qty + qty, selected: true } : entry
            ),
          }
        }
        return {
          ...prev,
          items: [
            ...prev.items,
            {
              id,
              kind: "PACKAGE",
              name: item.name,
              imageUrl: item.imageUrl,
              subtitle: `Paket siap rangkai · Wrapping ${cleanWrap}`,
              wrappingColor: cleanWrap,
              unitPrice: item.sellingPrice,
              qty,
              selected: true,
            },
          ],
        }
      })
    }

    const addBudgetRequestToCart = (note: string, estimatedBudget = 80000) => {
      const id = `budget::${Date.now()}`
      setState((prev) => ({
        ...prev,
        items: [
          ...prev.items,
          {
            id,
            kind: "BUDGET_REQUEST",
            name: "Request Sesuai Budget",
            imageUrl: null,
            subtitle: note,
            note,
            unitPrice: estimatedBudget,
            qty: 1,
            selected: true,
          },
        ],
      }))
    }

    const saveCustomFlower = (item: CatalogSummaryItem, color: string, qty: number) => {
      const cleanColor = color.trim()
      const key = `${item.id}::${cleanColor.toLowerCase()}`
      setState((prev) => {
        const existing = prev.customDraft.find((e) => e.id === key)
        const nextDraft = existing
          ? prev.customDraft.map((e) => (e.id === key ? { ...e, qty: e.qty + qty } : e))
          : [...prev.customDraft, { id: key, item, color: cleanColor, qty }]
        return { ...prev, customDraft: nextDraft }
      })
    }

    const updateCustomDraftQty = (draftId: string, delta: number) => {
      setState((prev) => ({
        ...prev,
        customDraft: prev.customDraft
          .map((e) => (e.id === draftId ? { ...e, qty: e.qty + delta } : e))
          .filter((e) => e.qty > 0),
      }))
    }

    const removeCustomDraftItem = (draftId: string) => {
      setState((prev) => ({
        ...prev,
        customDraft: prev.customDraft.filter((e) => e.id !== draftId),
      }))
    }

    const clearCustomDraft = () => {
      setState((prev) => ({
        ...prev,
        customDraft: [],
        customWrappingColor: null,
        customCardText: "",
      }))
    }

    const setCustomWrappingColor = (color: string | null) => {
      setState((prev) => ({ ...prev, customWrappingColor: color }))
    }

    const setCustomCardText = (text: string) => {
      setState((prev) => ({ ...prev, customCardText: text }))
    }

    const commitCustomBouquetToCart = (): boolean => {
      if (state.customDraft.length === 0 || !state.customWrappingColor) return false
      const flowers: CustomFlowerLine[] = state.customDraft.map((d) => ({
        catalogItemId: d.item.id,
        name: d.item.name,
        color: d.color,
        qty: d.qty,
        stemsPerPack: d.item.stemsPerPack,
        unitPrice: d.item.sellingPrice,
      }))
      const flowersSubtotal = flowers.reduce((sum, f) => sum + f.qty * f.unitPrice, 0)
      const totalStems = flowers.reduce((sum, f) => sum + f.qty * f.stemsPerPack, 0)
      const summaryParts = flowers.map((f) => `${f.name} ${f.qty} (${f.color})`)
      const firstImage = state.customDraft.find((d) => Boolean(d.item.imageUrl))?.item.imageUrl ?? null
      const entry: CartEntry = {
        id: `custom::${Date.now()}`,
        kind: "CUSTOM_BOUQUET",
        name: `Custom Bouquet (${totalStems} tangkai)`,
        imageUrl: firstImage,
        subtitle: `${summaryParts.join(", ")} · Wrapping ${state.customWrappingColor}`,
        wrappingColor: state.customWrappingColor,
        cardText: state.customCardText.trim() || undefined,
        flowers,
        unitPrice: flowersSubtotal,
        serviceFeeMin: 20000,
        serviceFeeMax: 30000,
        qty: 1,
        selected: true,
      }
      setState((prev) => ({
        items: [...prev.items, entry],
        customDraft: [],
        customWrappingColor: null,
        customCardText: "",
      }))
      return true
    }

    const updateItemQty = (id: string, delta: number) => {
      setState((prev) => ({
        ...prev,
        items: prev.items
          .map((entry) => (entry.id === id ? { ...entry, qty: entry.qty + delta } : entry))
          .filter((entry) => entry.qty > 0),
      }))
    }

    const toggleItemSelected = (id: string) => {
      setState((prev) => ({
        ...prev,
        items: prev.items.map((entry) =>
          entry.id === id ? { ...entry, selected: !entry.selected } : entry
        ),
      }))
    }

    const toggleSelectAll = (selected: boolean) => {
      setState((prev) => ({
        ...prev,
        items: prev.items.map((entry) => ({ ...entry, selected })),
      }))
    }

    const removeItem = (id: string) => {
      setState((prev) => ({
        ...prev,
        items: prev.items.filter((entry) => entry.id !== id),
      }))
    }

    const clearCart = () => {
      setState((prev) => ({ ...prev, items: [] }))
    }

    const removeOrderedSelectedItems = () => {
      setState((prev) => ({
        ...prev,
        items: prev.items.filter((entry) => !entry.selected),
      }))
    }

    return {
      items: state.items,
      customDraft: state.customDraft,
      customWrappingColor: state.customWrappingColor,
      customCardText: state.customCardText,
      cartCount,
      selectedCount,
      addPackageToCart,
      addBudgetRequestToCart,
      saveCustomFlower,
      updateCustomDraftQty,
      removeCustomDraftItem,
      clearCustomDraft,
      setCustomWrappingColor,
      setCustomCardText,
      commitCustomBouquetToCart,
      updateItemQty,
      toggleItemSelected,
      toggleSelectAll,
      removeItem,
      clearCart,
      removeOrderedSelectedItems,
    }
  }, [state])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider.")
  }
  return ctx
}
