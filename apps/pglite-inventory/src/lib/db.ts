import { PGlite } from "@electric-sql/pglite"
import { SAMPLE_CONTACTS, SAMPLE_PRODUCTS } from "@/lib/seed"
import type {
  Contact,
  ContactInput,
  NotebookBackup,
  Product,
  ProductInput,
  SqlResultSet,
} from "@/lib/types"

const DATA_DIR = "idb://pglite-inventory"

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  reorder_threshold INTEGER NOT NULL DEFAULT 0 CHECK (reorder_threshold >= 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contacts (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  city TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS products_category_idx ON products (category);
CREATE INDEX IF NOT EXISTS products_stock_idx ON products (stock);
CREATE INDEX IF NOT EXISTS contacts_company_idx ON contacts (company);
`

let dbPromise: Promise<PGlite> | null = null

function asNumber(value: unknown): number {
  if (typeof value === "number") return value
  if (typeof value === "bigint") return Number(value)
  if (typeof value === "string") return Number(value)
  return 0
}

function asText(value: unknown): string {
  if (value == null) return ""
  if (value instanceof Date) return value.toISOString()
  return String(value)
}

function mapProduct(row: Record<string, unknown>): Product {
  return {
    id: asNumber(row.id),
    sku: asText(row.sku),
    name: asText(row.name),
    category: asText(row.category),
    stock: asNumber(row.stock),
    reorder_threshold: asNumber(row.reorder_threshold),
    unit_price: asNumber(row.unit_price),
    notes: row.notes == null ? null : asText(row.notes),
    updated_at: asText(row.updated_at),
  }
}

function mapContact(row: Record<string, unknown>): Contact {
  return {
    id: asNumber(row.id),
    name: asText(row.name),
    company: asText(row.company),
    email: asText(row.email),
    phone: row.phone == null ? null : asText(row.phone),
    city: row.city == null ? null : asText(row.city),
    notes: row.notes == null ? null : asText(row.notes),
    created_at: asText(row.created_at),
  }
}

async function persist(db: PGlite) {
  await db.exec("CHECKPOINT")
}

async function seedIfEmpty(db: PGlite) {
  const count = await db.query<{ n: number }>("SELECT COUNT(*)::int AS n FROM products")
  if ((count.rows[0]?.n ?? 0) > 0) return
  await insertSeed(db)
}

async function insertSeed(db: PGlite) {
  await db.transaction(async (tx) => {
    for (const product of SAMPLE_PRODUCTS) {
      await tx.query(
        `INSERT INTO products (sku, name, category, stock, reorder_threshold, unit_price, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          product.sku,
          product.name,
          product.category,
          product.stock,
          product.reorder_threshold,
          product.unit_price,
          product.notes,
        ],
      )
    }
    for (const contact of SAMPLE_CONTACTS) {
      await tx.query(
        `INSERT INTO contacts (name, company, email, phone, city, notes)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          contact.name,
          contact.company,
          contact.email,
          contact.phone,
          contact.city,
          contact.notes,
        ],
      )
    }
  })
}

async function initDb(): Promise<PGlite> {
  const db = await PGlite.create(DATA_DIR)
  await db.exec(SCHEMA_SQL)
  await seedIfEmpty(db)
  await persist(db)
  return db
}

export function getDb(): Promise<PGlite> {
  if (!dbPromise) {
    dbPromise = initDb().catch((error) => {
      dbPromise = null
      throw error
    })
  }
  return dbPromise
}

export async function listProducts(): Promise<Product[]> {
  const db = await getDb()
  const result = await db.query<Record<string, unknown>>(
    `SELECT id, sku, name, category, stock, reorder_threshold,
            unit_price::float8 AS unit_price, notes, updated_at
     FROM products
     ORDER BY name ASC`,
  )
  return result.rows.map(mapProduct)
}

export async function listContacts(): Promise<Contact[]> {
  const db = await getDb()
  const result = await db.query<Record<string, unknown>>(
    `SELECT id, name, company, email, phone, city, notes, created_at
     FROM contacts
     ORDER BY company ASC, name ASC`,
  )
  return result.rows.map(mapContact)
}

export async function listCategories(): Promise<string[]> {
  const db = await getDb()
  const result = await db.query<{ category: string }>(
    "SELECT DISTINCT category FROM products ORDER BY category ASC",
  )
  return result.rows.map((row) => row.category)
}

export async function saveProduct(input: ProductInput, id?: number): Promise<void> {
  const db = await getDb()
  const notes = input.notes.trim() ? input.notes.trim() : null
  if (id == null) {
    await db.query(
      `INSERT INTO products (sku, name, category, stock, reorder_threshold, unit_price, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        input.sku.trim(),
        input.name.trim(),
        input.category.trim(),
        input.stock,
        input.reorder_threshold,
        input.unit_price,
        notes,
      ],
    )
  } else {
    await db.query(
      `UPDATE products
       SET sku = $1, name = $2, category = $3, stock = $4,
           reorder_threshold = $5, unit_price = $6, notes = $7, updated_at = now()
       WHERE id = $8`,
      [
        input.sku.trim(),
        input.name.trim(),
        input.category.trim(),
        input.stock,
        input.reorder_threshold,
        input.unit_price,
        notes,
        id,
      ],
    )
  }
  await persist(db)
}

export async function deleteProduct(id: number): Promise<void> {
  const db = await getDb()
  await db.query("DELETE FROM products WHERE id = $1", [id])
  await persist(db)
}

export async function adjustStock(id: number, delta: number): Promise<void> {
  const db = await getDb()
  await db.query(
    `UPDATE products
     SET stock = GREATEST(0, stock + $1), updated_at = now()
     WHERE id = $2`,
    [delta, id],
  )
  await persist(db)
}

export async function saveContact(input: ContactInput, id?: number): Promise<void> {
  const db = await getDb()
  const phone = input.phone.trim() ? input.phone.trim() : null
  const city = input.city.trim() ? input.city.trim() : null
  const notes = input.notes.trim() ? input.notes.trim() : null
  if (id == null) {
    await db.query(
      `INSERT INTO contacts (name, company, email, phone, city, notes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [input.name.trim(), input.company.trim(), input.email.trim(), phone, city, notes],
    )
  } else {
    await db.query(
      `UPDATE contacts
       SET name = $1, company = $2, email = $3, phone = $4, city = $5, notes = $6
       WHERE id = $7`,
      [input.name.trim(), input.company.trim(), input.email.trim(), phone, city, notes, id],
    )
  }
  await persist(db)
}

export async function deleteContact(id: number): Promise<void> {
  const db = await getDb()
  await db.query("DELETE FROM contacts WHERE id = $1", [id])
  await persist(db)
}

export async function resetToSeed(): Promise<void> {
  const db = await getDb()
  await db.exec(`
    DROP TABLE IF EXISTS contacts;
    DROP TABLE IF EXISTS products;
  `)
  await db.exec(SCHEMA_SQL)
  await insertSeed(db)
  await persist(db)
}

export async function exportBackup(): Promise<NotebookBackup> {
  const [products, contacts] = await Promise.all([listProducts(), listContacts()])
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    products,
    contacts,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

export async function importBackup(raw: unknown): Promise<void> {
  if (!isRecord(raw) || raw.version !== 1 || !Array.isArray(raw.products) || !Array.isArray(raw.contacts)) {
    throw new Error("Backup file must be a version 1 inventory notebook export.")
  }

  const products = raw.products.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Product ${index + 1} is invalid.`)
    return {
      sku: asText(item.sku).trim(),
      name: asText(item.name).trim(),
      category: asText(item.category).trim(),
      stock: asNumber(item.stock),
      reorder_threshold: asNumber(item.reorder_threshold),
      unit_price: asNumber(item.unit_price),
      notes: item.notes == null ? "" : asText(item.notes),
    } satisfies ProductInput
  })

  const contacts = raw.contacts.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Contact ${index + 1} is invalid.`)
    return {
      name: asText(item.name).trim(),
      company: asText(item.company).trim(),
      email: asText(item.email).trim(),
      phone: item.phone == null ? "" : asText(item.phone),
      city: item.city == null ? "" : asText(item.city),
      notes: item.notes == null ? "" : asText(item.notes),
    } satisfies ContactInput
  })

  if (products.some((product) => !product.sku || !product.name || !product.category)) {
    throw new Error("Every imported product needs a SKU, name, and category.")
  }
  if (contacts.some((contact) => !contact.name || !contact.company || !contact.email)) {
    throw new Error("Every imported contact needs a name, company, and email.")
  }

  const db = await getDb()
  await db.transaction(async (tx) => {
    await tx.exec("DELETE FROM contacts; DELETE FROM products;")
    for (const product of products) {
      await tx.query(
        `INSERT INTO products (sku, name, category, stock, reorder_threshold, unit_price, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          product.sku,
          product.name,
          product.category,
          Math.max(0, Math.round(product.stock)),
          Math.max(0, Math.round(product.reorder_threshold)),
          product.unit_price,
          product.notes.trim() ? product.notes.trim() : null,
        ],
      )
    }
    for (const contact of contacts) {
      await tx.query(
        `INSERT INTO contacts (name, company, email, phone, city, notes)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          contact.name,
          contact.company,
          contact.email,
          contact.phone.trim() ? contact.phone.trim() : null,
          contact.city.trim() ? contact.city.trim() : null,
          contact.notes.trim() ? contact.notes.trim() : null,
        ],
      )
    }
  })
  await persist(db)
}

function serializeCell(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === "bigint") return value.toString()
  return value
}

export async function runSql(sql: string): Promise<SqlResultSet[]> {
  const db = await getDb()
  const results = await db.exec(sql)
  await persist(db)
  return results.map((result) => ({
    fields: result.fields.map((field) => field.name),
    rows: result.rows.map((row) => {
      const record = row as Record<string, unknown>
      return Object.fromEntries(
        Object.entries(record).map(([key, value]) => [key, serializeCell(value)]),
      )
    }),
    affectedRows: result.affectedRows,
  }))
}

export { DATA_DIR }
