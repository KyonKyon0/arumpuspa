import { z } from "zod"
import {
  AGENT_RUN_STATUSES,
  CATALOG_ITEM_TYPES,
  CRAFT_TYPES,
  EMAIL_STATUSES,
  LEDGER_ENTRY_TYPES,
  MATERIAL_CATEGORIES,
  MATERIAL_UNITS,
  ORDER_MODES,
  ORDER_SOURCES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  RESTOCK_STATUSES,
  USER_ROLES,
  WARNING_SEVERITIES,
} from "./constants"

/** Standard error envelope returned by every Hono API endpoint. */
export const ApiErrorSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
})

export const RegisterSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(50)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung"),
  ownerName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(8).max(128),
})

export const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
})

export const CreateMaterialSchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.enum(MATERIAL_CATEGORIES),
  color: z.string().trim().min(1).max(40),
  unit: z.enum(MATERIAL_UNITS),
  stockQty: z.number().finite().min(0),
  minStock: z.number().finite().min(0),
  unitCost: z.number().int().min(0),
})

export const UpdateMaterialSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    category: z.enum(MATERIAL_CATEGORIES).optional(),
    color: z.string().trim().min(1).max(40).optional(),
    unit: z.enum(MATERIAL_UNITS).optional(),
    stockQty: z.number().finite().min(0).optional(),
    stockDelta: z.number().finite().optional(),
    minStock: z.number().finite().min(0).optional(),
    unitCost: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus diubah",
  })

export const BomRecipeItemSchema = z.object({
  materialId: z.string().min(1),
  qtyNeeded: z.number().finite().positive(),
})

export const CreateCatalogItemSchema = z.object({
  name: z.string().trim().min(2).max(100),
  itemType: z.enum(CATALOG_ITEM_TYPES),
  craftType: z.enum(CRAFT_TYPES),
  sellingPrice: z.number().int().min(0),
  stemsPerPack: z.number().int().min(1).default(1),
  craftMinutes: z.number().int().min(1).default(15),
  bomRecipe: z.array(BomRecipeItemSchema).default([]),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (val) => /^https?:\/\//i.test(val) || /^\/[a-zA-Z0-9._\-\/]+$/.test(val),
      "URL foto harus berupa tautan http(s):// atau path lokal /..."
    )
    .nullable()
    .optional(),
  isActive: z.boolean().optional(),
})

export const UpdateCatalogItemSchema = CreateCatalogItemSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "Minimal satu field harus diubah" }
)

export const PublicOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  customerEmail: z.string().trim().email().optional().or(z.literal("")),
  customerContact: z.string().trim().max(40).optional(),
  pickupDatetime: z.string().datetime({ offset: true }).or(z.string().min(10)),
  rawMessage: z.string().trim().min(5).max(1500),
})

export const ChatIntakeSchema = z.object({
  source: z.enum(ORDER_SOURCES),
  storeSlug: z.string().trim().min(1).optional(),
  customerName: z.string().trim().max(80).optional(),
  customerEmail: z.string().trim().email().optional().or(z.literal("")),
  customerContact: z.string().trim().max(40).optional(),
  rawMessage: z.string().trim().min(5).max(2000),
  pickupDatetime: z.string().optional(),
})

export const NonCatalogPricingSchema = z.object({
  orderItemId: z.string().min(1),
  unitPrice: z.number().int().min(0),
  unitCostOverride: z.number().int().min(0),
  craftMinutesOverride: z.number().int().min(1),
  saveToCatalog: z.boolean().optional(),
})

export const ApproveOrderSchema = z.object({
  decision: z.enum(["APPROVED", "EDITED_APPROVED"]),
  finalServiceFee: z.number().int().min(0),
  finalTotalPrice: z.number().int().min(0),
  customerEmail: z.string().trim().email().optional().or(z.literal("")),
  nonCatalogPricing: z.array(NonCatalogPricingSchema).optional(),
  finalReply: z.string().trim().min(1).max(3000),
  paymentStatus: z.enum(PAYMENT_STATUSES),
})

export const RejectOrderSchema = z.object({
  reason: z.string().trim().min(3).max(500),
  finalReply: z.string().trim().max(3000).optional(),
})

export const ResendEmailSchema = z.object({
  customerEmail: z.string().trim().email().optional(),
})

export const AdjustedRestockItemSchema = z.object({
  materialId: z.string().min(1),
  qtyToBuy: z.number().finite().positive(),
  unitCost: z.number().int().min(0).optional(),
})

export const ApproveRestockSchema = z.object({
  items: z.array(AdjustedRestockItemSchema).optional(),
  adjustedItems: z.array(AdjustedRestockItemSchema).optional(),
})

export const RejectRestockSchema = z.object({
  reason: z.string().trim().max(500).optional(),
})

export type UserRole = (typeof USER_ROLES)[number]
export type MaterialCategory = (typeof MATERIAL_CATEGORIES)[number]
export type MaterialUnit = (typeof MATERIAL_UNITS)[number]
export type CatalogItemType = (typeof CATALOG_ITEM_TYPES)[number]
export type CraftType = (typeof CRAFT_TYPES)[number]
export type OrderSource = (typeof ORDER_SOURCES)[number]
export type OrderMode = (typeof ORDER_MODES)[number]
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export type EmailStatus = (typeof EMAIL_STATUSES)[number]
export type AgentRunStatus = (typeof AGENT_RUN_STATUSES)[number]
export type RestockStatus = (typeof RESTOCK_STATUSES)[number]
export type LedgerEntryType = (typeof LEDGER_ENTRY_TYPES)[number]
export type WarningSeverity = (typeof WARNING_SEVERITIES)[number]

export type ApiErrorBody = z.infer<typeof ApiErrorSchema>
export type RegisterInput = z.infer<typeof RegisterSchema>
export type LoginInput = z.infer<typeof LoginSchema>
export type CreateMaterialInput = z.infer<typeof CreateMaterialSchema>
export type UpdateMaterialInput = z.infer<typeof UpdateMaterialSchema>
export type BomRecipeItem = z.infer<typeof BomRecipeItemSchema>
export type CreateCatalogItemInput = z.infer<typeof CreateCatalogItemSchema>
export type UpdateCatalogItemInput = z.infer<typeof UpdateCatalogItemSchema>
export type PublicOrderInput = z.infer<typeof PublicOrderSchema>
export type ChatIntakeInput = z.infer<typeof ChatIntakeSchema>
export type NonCatalogPricingInput = z.infer<typeof NonCatalogPricingSchema>
export type ApproveOrderInput = z.infer<typeof ApproveOrderSchema>
export type RejectOrderInput = z.infer<typeof RejectOrderSchema>
export type ApproveRestockInput = z.infer<typeof ApproveRestockSchema>
export type RejectRestockInput = z.infer<typeof RejectRestockSchema>
