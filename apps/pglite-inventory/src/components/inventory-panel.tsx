import { Minus, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatMoney } from "@/lib/format"
import type { Product } from "@/lib/types"

type InventoryPanelProps = {
  products: Product[]
  categories: string[]
  search: string
  category: string
  lowStockOnly: boolean
  onSearchChange: (value: string) => void
  onCategoryChange: (value: string) => void
  onLowStockChange: (value: boolean) => void
  onAdd: () => void
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
  onAdjust: (product: Product, delta: number) => void
}

export function InventoryPanel({
  products,
  categories,
  search,
  category,
  lowStockOnly,
  onSearchChange,
  onCategoryChange,
  onLowStockChange,
  onAdd,
  onEdit,
  onDelete,
  onAdjust,
}: InventoryPanelProps) {
  const query = search.trim().toLowerCase()
  const visible = products.filter((product) => {
    const matchesSearch =
      !query ||
      product.name.toLowerCase().includes(query) ||
      product.sku.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query)
    const matchesCategory = category === "all" || product.category === category
    const matchesStock = !lowStockOnly || product.stock <= product.reorder_threshold
    return matchesSearch && matchesCategory && matchesStock
  })

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            data-testid="inventory-search"
            className="pl-8"
            placeholder="Search SKU, name, or category"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
        <Select value={category} onValueChange={(value) => onCategoryChange(String(value ?? "all"))}>
          <SelectTrigger className="w-full lg:w-48" data-testid="category-filter">
            <SelectValue placeholder="All categories">
              {(value: string | null) => (value && value !== "all" ? value : "All categories")}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant={lowStockOnly ? "default" : "outline"}
          data-testid="low-stock-filter"
          onClick={() => onLowStockChange(!lowStockOnly)}
        >
          Low stock
        </Button>
        <Button type="button" data-testid="add-product" onClick={onAdd}>
          <Plus />
          Add product
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl ring-1 ring-foreground/10">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Item</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Price</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  No products match this filter.
                </TableCell>
              </TableRow>
            ) : (
              visible.map((product) => {
                const low = product.stock <= product.reorder_threshold
                return (
                  <TableRow key={product.id} data-testid={`product-row-${product.sku}`}>
                    <TableCell className="font-mono text-xs">{product.sku}</TableCell>
                    <TableCell>
                      <div className="font-medium">{product.name}</div>
                      {product.notes ? (
                        <div className="max-w-xs truncate text-xs text-muted-foreground">{product.notes}</div>
                      ) : null}
                    </TableCell>
                    <TableCell>{product.category}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="outline"
                          data-testid={`stock-minus-${product.sku}`}
                          onClick={() => onAdjust(product, -1)}
                          aria-label={`Decrease stock for ${product.name}`}
                        >
                          <Minus />
                        </Button>
                        <span className="w-8 text-center tabular-nums" data-testid={`stock-${product.sku}`}>
                          {product.stock}
                        </span>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="outline"
                          data-testid={`stock-plus-${product.sku}`}
                          onClick={() => onAdjust(product, 1)}
                          aria-label={`Increase stock for ${product.name}`}
                        >
                          <Plus />
                        </Button>
                        {low ? <Badge variant="destructive">Reorder</Badge> : null}
                      </div>
                    </TableCell>
                    <TableCell>{formatMoney(product.unit_price)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          data-testid={`edit-product-${product.sku}`}
                          onClick={() => onEdit(product)}
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          data-testid={`delete-product-${product.sku}`}
                          onClick={() => onDelete(product)}
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground" data-testid="inventory-count">
        Showing {visible.length} of {products.length} products
      </p>
    </div>
  )
}
