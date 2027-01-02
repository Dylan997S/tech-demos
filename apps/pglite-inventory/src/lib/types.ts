export type Product = {
  id: number
  sku: string
  name: string
  category: string
  stock: number
  reorder_threshold: number
  unit_price: number
  notes: string | null
  updated_at: string
}

export type Contact = {
  id: number
  name: string
  company: string
  email: string
  phone: string | null
  city: string | null
  notes: string | null
  created_at: string
}

export type ProductInput = {
  sku: string
  name: string
  category: string
  stock: number
  reorder_threshold: number
  unit_price: number
  notes: string
}

export type ContactInput = {
  name: string
  company: string
  email: string
  phone: string
  city: string
  notes: string
}

export type NotebookBackup = {
  version: 1
  exportedAt: string
  products: Product[]
  contacts: Contact[]
}

export type SqlResultSet = {
  fields: string[]
  rows: Record<string, unknown>[]
  affectedRows?: number
}
