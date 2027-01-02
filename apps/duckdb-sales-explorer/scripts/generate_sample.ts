/**
 * Generates clearly fictional e-commerce sample data for the local demo.
 * No real customers, addresses, or payment details are included.
 */

const COUNTRIES = ["US", "CA", "GB", "DE", "FR", "JP", "AU", "BR", "IN", "MX"] as const
const CHANNELS = ["web", "mobile", "marketplace", "retail", "wholesale"] as const
const CATEGORIES = [
  { name: "Apparel", prefix: "APP", skus: ["APP-TEE-101", "APP-HOOD-204", "APP-JEAN-318", "APP-SOCK-012"] },
  { name: "Electronics", prefix: "ELC", skus: ["ELC-BUD-440", "ELC-CHG-221", "ELC-HUB-509", "ELC-LMP-077"] },
  { name: "Home", prefix: "HOM", skus: ["HOM-MUG-150", "HOM-SHT-262", "HOM-LMP-333", "HOM-BIN-088"] },
  { name: "Beauty", prefix: "BTY", skus: ["BTY-CRM-019", "BTY-OIL-084", "BTY-MSK-141", "BTY-BAL-205"] },
  { name: "Sports", prefix: "SPT", skus: ["SPT-BTL-510", "SPT-MAT-622", "SPT-BND-703", "SPT-CAP-814"] },
  { name: "Grocery", prefix: "GRC", skus: ["GRC-TEA-011", "GRC-BAR-028", "GRC-NUT-045", "GRC-OAT-062"] },
] as const
const STATUSES = ["completed", "shipped", "pending", "cancelled", "refunded"] as const

const UNIT_PRICES: Record<string, number> = {
  "APP-TEE-101": 24.0,
  "APP-HOOD-204": 58.0,
  "APP-JEAN-318": 72.0,
  "APP-SOCK-012": 12.0,
  "ELC-BUD-440": 89.0,
  "ELC-CHG-221": 29.0,
  "ELC-HUB-509": 45.0,
  "ELC-LMP-077": 39.0,
  "HOM-MUG-150": 16.0,
  "HOM-SHT-262": 64.0,
  "HOM-LMP-333": 48.0,
  "HOM-BIN-088": 22.0,
  "BTY-CRM-019": 28.0,
  "BTY-OIL-084": 34.0,
  "BTY-MSK-141": 18.0,
  "BTY-BAL-205": 14.0,
  "SPT-BTL-510": 21.0,
  "SPT-MAT-622": 54.0,
  "SPT-BND-703": 19.0,
  "SPT-CAP-814": 26.0,
  "GRC-TEA-011": 11.0,
  "GRC-BAR-028": 8.5,
  "GRC-NUT-045": 13.0,
  "GRC-OAT-062": 9.5,
}

function mulberry32(seed: number) {
  return function rand() {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)]!
}

function pad(n: number) {
  return String(n).padStart(2, "0")
}

function formatDate(date: Date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

const rand = mulberry32(20260102)
const start = Date.UTC(2025, 0, 1)
const dayMs = 24 * 60 * 60 * 1000
const rows = 520

const lines = [
  "order_date,country,channel,category,sku,quantity,unit_price,shipping_cost,status",
]

for (let i = 0; i < rows; i++) {
  const dayOffset = Math.floor(rand() * 365)
  const orderDate = formatDate(new Date(start + dayOffset * dayMs))
  const country = pick(rand, COUNTRIES)
  const channel = pick(rand, CHANNELS)
  const category = pick(rand, CATEGORIES)
  const sku = pick(rand, category.skus)
  const quantity = 1 + Math.floor(rand() * (channel === "wholesale" ? 12 : 4))
  const unitPrice = UNIT_PRICES[sku]!
  const shippingBase = country === "US" || country === "CA" ? 4.5 : 9.5
  const shipping = Number((shippingBase + rand() * 8 + quantity * 0.35).toFixed(2))
  const statusRoll = rand()
  const status =
    statusRoll < 0.62
      ? "completed"
      : statusRoll < 0.8
        ? "shipped"
        : statusRoll < 0.9
          ? "pending"
          : statusRoll < 0.96
            ? "cancelled"
            : "refunded"

  lines.push(
    [
      orderDate,
      country,
      channel,
      category.name,
      sku,
      quantity,
      unitPrice.toFixed(2),
      shipping.toFixed(2),
      status,
    ].join(","),
  )
}

const outPath = new URL("../public/samples/fictional_orders.csv", import.meta.url)
await Bun.write(outPath, `${lines.join("\n")}\n`)
console.log(`Wrote ${rows} fictional orders to ${outPath.pathname}`)
