import crypto from "node:crypto"
import { zValidator } from "@hono/zod-validator"
import bcrypt from "bcryptjs"
import { eq, or } from "drizzle-orm"
import { Hono } from "hono"
import { LoginSchema, RegisterSchema, type UserRole } from "../../shared/schemas"
import { seedStoreDefaults } from "../db/autoSeed"
import { getDb } from "../db/client"
import { stores, users } from "../db/schema"
import { DEMO_STORE_ID, DEMO_USER_ID, ensureDemoStore, resetDemoStore } from "../db/seed"
import { getSession, requireSellerAuth, signSessionToken } from "../middleware/auth"

function mapStoreDto(row: typeof stores.$inferSelect) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    isDemo: row.isDemo === 1,
    dailyCapacityDefault: row.dailyCapacityDefault,
    dailyMinutesDefault: row.dailyMinutesDefault,
    targetMarginPct: row.targetMarginPct,
    createdAt: row.createdAt,
  }
}

function mapUserDto(row: typeof users.$inferSelect) {
  return {
    id: row.id,
    storeId: row.storeId,
    email: row.email,
    name: row.name,
    role: row.role as UserRole,
    createdAt: row.createdAt,
  }
}

export const authRouter = new Hono()

authRouter.post("/demo", async (c) => {
  const db = getDb()
  await ensureDemoStore(db)

  const [store] = await db
    .select()
    .from(stores)
    .where(eq(stores.id, DEMO_STORE_ID))
    .limit(1)
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, DEMO_USER_ID))
    .limit(1)

  if (!store || !user) {
    return c.json(
      { ok: false, error: { code: "DEMO_NOT_READY", message: "Akun demo belum tersedia." } },
      500
    )
  }

  const token = await signSessionToken({
    userId: user.id,
    storeId: store.id,
    email: user.email,
    role: "DEMO",
  })

  return c.json({ token, user: mapUserDto(user), store: mapStoreDto(store) })
})

authRouter.post("/register", zValidator("json", RegisterSchema), async (c) => {
  const input = c.req.valid("json")
  const db = getDb()

  const emailTaken = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email.toLowerCase()))
    .limit(1)
  const slugTaken = await db
    .select({ id: stores.id })
    .from(stores)
    .where(eq(stores.slug, input.slug))
    .limit(1)

  if (emailTaken.length > 0 || slugTaken.length > 0) {
    return c.json(
      {
        ok: false,
        error: {
          code: "ACCOUNT_CONFLICT",
          message:
            slugTaken.length > 0
              ? "Slug toko sudah dipakai. Gunakan slug lain."
              : "Email sudah terdaftar. Silakan masuk.",
        },
      },
      409
    )
  }

  const storeId = `store_${crypto.randomBytes(8).toString("hex")}`
  const userId = `user_${crypto.randomBytes(8).toString("hex")}`
  const passwordHash = await bcrypt.hash(input.password, 10)
  const normalizedEmail = input.email.toLowerCase()

  await db.transaction(async (tx) => {
    await tx.insert(stores).values({
      id: storeId,
      slug: input.slug,
      name: input.storeName,
      isDemo: 0,
      dailyCapacityDefault: 5,
      dailyMinutesDefault: 240,
      targetMarginPct: 40.0,
    })
    await tx.insert(users).values({
      id: userId,
      storeId,
      email: normalizedEmail,
      passwordHash,
      name: input.ownerName,
      role: "SELLER",
    })
  })

  await seedStoreDefaults(db, storeId)

  const [store] = await db.select().from(stores).where(eq(stores.id, storeId)).limit(1)
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1)
  const token = await signSessionToken({
    userId,
    storeId,
    email: normalizedEmail,
    role: "SELLER",
  })

  return c.json({ token, user: mapUserDto(user), store: mapStoreDto(store) }, 201)
})

authRouter.post("/login", zValidator("json", LoginSchema), async (c) => {
  const input = c.req.valid("json")
  const db = getDb()

  const [user] = await db
    .select()
    .from(users)
    .where(or(eq(users.email, input.email.toLowerCase()), eq(users.email, input.email)))
    .limit(1)

  if (!user) {
    return c.json(
      { ok: false, error: { code: "INVALID_CREDENTIALS", message: "Email atau kata sandi salah." } },
      401
    )
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash)
  if (!valid) {
    return c.json(
      { ok: false, error: { code: "INVALID_CREDENTIALS", message: "Email atau kata sandi salah." } },
      401
    )
  }

  const [store] = await db
    .select()
    .from(stores)
    .where(eq(stores.id, user.storeId))
    .limit(1)

  if (!store) {
    return c.json(
      { ok: false, error: { code: "STORE_NOT_FOUND", message: "Toko tidak ditemukan." } },
      404
    )
  }

  const token = await signSessionToken({
    userId: user.id,
    storeId: store.id,
    email: user.email,
    role: user.role as UserRole,
  })

  return c.json({ token, user: mapUserDto(user), store: mapStoreDto(store) })
})

authRouter.get("/me", requireSellerAuth, async (c) => {
  const session = getSession(c)
  const db = getDb()

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.sub))
    .limit(1)
  const [store] = await db
    .select()
    .from(stores)
    .where(eq(stores.id, session.storeId))
    .limit(1)

  if (!user || !store) {
    return c.json(
      { ok: false, error: { code: "UNAUTHORIZED", message: "Sesi tidak ditemukan." } },
      401
    )
  }

  return c.json({ user: mapUserDto(user), store: mapStoreDto(store) })
})

export const demoRouter = new Hono()

demoRouter.post("/reset", requireSellerAuth, async (c) => {
  const session = getSession(c)
  const db = getDb()

  try {
    const resetAt = await resetDemoStore(db, session.storeId)
    return c.json({ ok: true, resetAt })
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_DEMO_STORE") {
      return c.json(
        {
          ok: false,
          error: {
            code: "FORBIDDEN",
            message: "Reset data hanya diizinkan untuk akun toko demo.",
          },
        },
        403
      )
    }
    throw err
  }
})
