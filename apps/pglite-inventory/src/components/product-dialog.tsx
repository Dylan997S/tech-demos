import { useEffect, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { Product, ProductInput } from "@/lib/types"

const EMPTY: ProductInput = {
  sku: "",
  name: "",
  category: "",
  stock: 0,
  reorder_threshold: 0,
  unit_price: 0,
  notes: "",
}

type ProductDialogProps = {
  open: boolean
  product: Product | null
  onOpenChange: (open: boolean) => void
  onSave: (input: ProductInput, id?: number) => Promise<void>
}

export function ProductDialog({ open, product, onOpenChange, onSave }: ProductDialogProps) {
  const [form, setForm] = useState<ProductInput>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    setForm(
      product
        ? {
            sku: product.sku,
            name: product.name,
            category: product.category,
            stock: product.stock,
            reorder_threshold: product.reorder_threshold,
            unit_price: product.unit_price,
            notes: product.notes ?? "",
          }
        : EMPTY,
    )
  }, [open, product])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!form.sku.trim() || !form.name.trim() || !form.category.trim()) {
      setError("SKU, name, and category are required.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSave(
        {
          ...form,
          stock: Math.max(0, Math.round(Number(form.stock) || 0)),
          reorder_threshold: Math.max(0, Math.round(Number(form.reorder_threshold) || 0)),
          unit_price: Math.max(0, Number(form.unit_price) || 0),
        },
        product?.id,
      )
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save product.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" data-testid="product-dialog">
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{product ? "Edit product" : "Add product"}</DialogTitle>
            <DialogDescription>
              Saved to the local PostgreSQL products table and kept in IndexedDB.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="product-sku">SKU</Label>
              <Input
                id="product-sku"
                data-testid="product-sku"
                value={form.sku}
                onChange={(event) => setForm((current) => ({ ...current, sku: event.target.value }))}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="product-category">Category</Label>
              <Input
                id="product-category"
                data-testid="product-category"
                value={form.category}
                onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              />
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="product-name">Name</Label>
              <Input
                id="product-name"
                data-testid="product-name"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="product-stock">Stock</Label>
              <Input
                id="product-stock"
                data-testid="product-stock"
                type="number"
                min={0}
                value={form.stock}
                onChange={(event) => setForm((current) => ({ ...current, stock: Number(event.target.value) }))}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="product-reorder">Reorder at</Label>
              <Input
                id="product-reorder"
                data-testid="product-reorder"
                type="number"
                min={0}
                value={form.reorder_threshold}
                onChange={(event) =>
                  setForm((current) => ({ ...current, reorder_threshold: Number(event.target.value) }))
                }
              />
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="product-price">Unit price</Label>
              <Input
                id="product-price"
                data-testid="product-price"
                type="number"
                min={0}
                step="0.01"
                value={form.unit_price}
                onChange={(event) => setForm((current) => ({ ...current, unit_price: Number(event.target.value) }))}
              />
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="product-notes">Notes</Label>
              <Textarea
                id="product-notes"
                data-testid="product-notes"
                value={form.notes}
                onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
              />
            </div>
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" data-testid="product-save" disabled={saving}>
              {saving ? "Saving…" : "Save product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
