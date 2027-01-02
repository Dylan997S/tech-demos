import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Database, Download, Upload } from "lucide-react"
import { toast } from "sonner"
import { ContactDialog } from "@/components/contact-dialog"
import { ContactsPanel } from "@/components/contacts-panel"
import { InventoryPanel } from "@/components/inventory-panel"
import { ProductDialog } from "@/components/product-dialog"
import { SqlConsole } from "@/components/sql-console"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Toaster } from "@/components/ui/sonner"
import {
  adjustStock,
  DATA_DIR,
  deleteContact,
  deleteProduct,
  exportBackup,
  getDb,
  importBackup,
  listCategories,
  listContacts,
  listProducts,
  resetToSeed,
  runSql,
  saveContact,
  saveProduct,
} from "@/lib/db"
import { downloadJson, formatMoney } from "@/lib/format"
import type { Contact, ContactInput, Product, ProductInput } from "@/lib/types"

type PendingDelete =
  | { kind: "product"; item: Product }
  | { kind: "contact"; item: Contact }
  | null

export default function App() {
  const [ready, setReady] = useState(false)
  const [bootError, setBootError] = useState<string | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [tab, setTab] = useState("inventory")
  const [search, setSearch] = useState("")
  const [contactSearch, setContactSearch] = useState("")
  const [category, setCategory] = useState("all")
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [productDialogOpen, setProductDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [contactDialogOpen, setContactDialogOpen] = useState(false)
  const [editingContact, setEditingContact] = useState<Contact | null>(null)
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    const [nextProducts, nextContacts, nextCategories] = await Promise.all([
      listProducts(),
      listContacts(),
      listCategories(),
    ])
    setProducts(nextProducts)
    setContacts(nextContacts)
    setCategories(nextCategories)
  }, [])

  useEffect(() => {
    let cancelled = false
    getDb()
      .then(async () => {
        if (cancelled) return
        await refresh()
        if (!cancelled) setReady(true)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setBootError(error instanceof Error ? error.message : "Could not start PGlite.")
        }
      })
    return () => {
      cancelled = true
    }
  }, [refresh])

  const stats = useMemo(() => {
    const lowStock = products.filter((product) => product.stock <= product.reorder_threshold).length
    const value = products.reduce((sum, product) => sum + product.stock * product.unit_price, 0)
    return { lowStock, value }
  }, [products])

  async function handleSaveProduct(input: ProductInput, id?: number) {
    await saveProduct(input, id)
    await refresh()
    toast.success(id ? "Product updated" : "Product added")
  }

  async function handleSaveContact(input: ContactInput, id?: number) {
    await saveContact(input, id)
    await refresh()
    toast.success(id ? "Contact updated" : "Contact added")
  }

  async function handleAdjust(product: Product, delta: number) {
    await adjustStock(product.id, delta)
    await refresh()
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    if (pendingDelete.kind === "product") {
      await deleteProduct(pendingDelete.item.id)
      toast.success("Product deleted")
    } else {
      await deleteContact(pendingDelete.item.id)
      toast.success("Contact deleted")
    }
    setPendingDelete(null)
    await refresh()
  }

  async function handleExport() {
    const backup = await exportBackup()
    downloadJson("pglite-inventory-backup.json", backup)
    toast.success("Notebook exported")
  }

  async function handleImportFile(file: File) {
    const text = await file.text()
    await importBackup(JSON.parse(text) as unknown)
    await refresh()
    toast.success("Notebook restored from JSON")
  }

  async function handleReset() {
    await resetToSeed()
    await refresh()
    toast.success("Sample data restored")
  }

  if (bootError) {
    return (
      <main className="mx-auto flex min-h-svh max-w-lg items-center px-4">
        <Card>
          <CardHeader>
            <CardTitle>Could not start the local database</CardTitle>
            <CardDescription>{bootError}</CardDescription>
          </CardHeader>
        </Card>
      </main>
    )
  }

  if (!ready) {
    return (
      <main className="flex min-h-svh items-center justify-center px-4" data-testid="db-loading">
        <div className="text-center">
          <Database className="mx-auto mb-3 size-8 text-primary" />
          <p className="font-medium">Starting PostgreSQL in the browser…</p>
          <p className="mt-1 text-sm text-muted-foreground">PGlite is opening {DATA_DIR}</p>
        </div>
      </main>
    )
  }

  return (
    <div className="min-h-svh bg-muted/40">
      <Toaster />
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight">Bead & Bench Notebook</h1>
              <Badge variant="secondary">PGlite</Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Local-first inventory and wholesale contacts. Real PostgreSQL, persisted to IndexedDB.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" data-testid="export-json" onClick={handleExport}>
              <Download />
              Export JSON
            </Button>
            <Button
              type="button"
              variant="outline"
              data-testid="import-json"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload />
              Import JSON
            </Button>
            <input
              ref={fileInputRef}
              data-testid="import-file"
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ""
                if (!file) return
                handleImportFile(file).catch((error: unknown) => {
                  toast.error(error instanceof Error ? error.message : "Import failed")
                })
              }}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-5">
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card size="sm">
            <CardHeader>
              <CardDescription>Products</CardDescription>
              <CardTitle data-testid="stat-products">{products.length} SKUs</CardTitle>
            </CardHeader>
          </Card>
          <Card size="sm">
            <CardHeader>
              <CardDescription>Low stock</CardDescription>
              <CardTitle data-testid="stat-low-stock">{stats.lowStock} to reorder</CardTitle>
            </CardHeader>
          </Card>
          <Card size="sm">
            <CardHeader>
              <CardDescription>Inventory value</CardDescription>
              <CardTitle data-testid="stat-value">{formatMoney(stats.value)}</CardTitle>
            </CardHeader>
          </Card>
          <Card size="sm">
            <CardHeader>
              <CardDescription>Contacts</CardDescription>
              <CardTitle data-testid="stat-contacts">{contacts.length} wholesalers</CardTitle>
            </CardHeader>
          </Card>
        </section>

        <Card>
          <CardContent>
            <Tabs value={tab} onValueChange={(value) => setTab(String(value))}>
              <TabsList>
                <TabsTrigger value="inventory" data-testid="tab-inventory">
                  Inventory
                </TabsTrigger>
                <TabsTrigger value="contacts" data-testid="tab-contacts">
                  Contacts
                </TabsTrigger>
                <TabsTrigger value="sql" data-testid="tab-sql">
                  Live SQL Console
                </TabsTrigger>
              </TabsList>
              <TabsContent value="inventory" className="pt-4">
                <InventoryPanel
                  products={products}
                  categories={categories}
                  search={search}
                  category={category}
                  lowStockOnly={lowStockOnly}
                  onSearchChange={setSearch}
                  onCategoryChange={setCategory}
                  onLowStockChange={setLowStockOnly}
                  onAdd={() => {
                    setEditingProduct(null)
                    setProductDialogOpen(true)
                  }}
                  onEdit={(product) => {
                    setEditingProduct(product)
                    setProductDialogOpen(true)
                  }}
                  onDelete={(product) => setPendingDelete({ kind: "product", item: product })}
                  onAdjust={handleAdjust}
                />
              </TabsContent>
              <TabsContent value="contacts" className="pt-4">
                <ContactsPanel
                  contacts={contacts}
                  search={contactSearch}
                  onSearchChange={setContactSearch}
                  onAdd={() => {
                    setEditingContact(null)
                    setContactDialogOpen(true)
                  }}
                  onEdit={(contact) => {
                    setEditingContact(contact)
                    setContactDialogOpen(true)
                  }}
                  onDelete={(contact) => setPendingDelete({ kind: "contact", item: contact })}
                />
              </TabsContent>
              <TabsContent value="sql" className="pt-4">
                <SqlConsole
                  onRun={async (sql) => {
                    const results = await runSql(sql)
                    await refresh()
                    return results
                  }}
                  onReset={handleReset}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>

      <ProductDialog
        open={productDialogOpen}
        product={editingProduct}
        onOpenChange={setProductDialogOpen}
        onSave={handleSaveProduct}
      />
      <ContactDialog
        open={contactDialogOpen}
        contact={editingContact}
        onOpenChange={setContactDialogOpen}
        onSave={handleSaveContact}
      />

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {pendingDelete?.kind === "contact" ? "contact" : "product"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the row from the local PostgreSQL database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction data-testid="confirm-delete" onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
