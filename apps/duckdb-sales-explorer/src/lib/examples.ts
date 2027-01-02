export type ExampleQuery = {
  id: string
  label: string
  sql: string
}

export const EXAMPLE_QUERIES: ExampleQuery[] = [
  {
    id: "monthly-revenue",
    label: "Monthly revenue trend",
    sql: `SELECT
  strftime(order_date, '%Y-%m') AS month,
  ROUND(SUM(quantity * unit_price), 2) AS revenue
FROM orders
WHERE status IN ('completed', 'shipped')
GROUP BY 1
ORDER BY 1;`,
  },
  {
    id: "top-products",
    label: "Top products",
    sql: `SELECT
  sku,
  SUM(quantity) AS units,
  ROUND(SUM(quantity * unit_price), 2) AS revenue
FROM orders
WHERE status IN ('completed', 'shipped')
GROUP BY sku
ORDER BY revenue DESC
LIMIT 10;`,
  },
  {
    id: "revenue-by-country",
    label: "Revenue by country",
    sql: `SELECT
  country,
  ROUND(SUM(quantity * unit_price), 2) AS revenue,
  COUNT(*) AS orders
FROM orders
WHERE status IN ('completed', 'shipped')
GROUP BY country
ORDER BY revenue DESC;`,
  },
  {
    id: "aov-by-channel",
    label: "AOV by channel",
    sql: `SELECT
  channel,
  ROUND(SUM(quantity * unit_price) / COUNT(*), 2) AS aov,
  COUNT(*) AS orders
FROM orders
WHERE status IN ('completed', 'shipped')
GROUP BY channel
ORDER BY aov DESC;`,
  },
  {
    id: "category-mix",
    label: "Revenue by category",
    sql: `SELECT
  category,
  ROUND(SUM(quantity * unit_price), 2) AS revenue
FROM orders
WHERE status IN ('completed', 'shipped')
GROUP BY category
ORDER BY revenue DESC;`,
  },
  {
    id: "shipping-by-country",
    label: "Avg shipping by country",
    sql: `SELECT
  country,
  ROUND(AVG(shipping_cost), 2) AS avg_shipping,
  ROUND(SUM(shipping_cost), 2) AS total_shipping
FROM orders
GROUP BY country
ORDER BY avg_shipping DESC;`,
  },
]
