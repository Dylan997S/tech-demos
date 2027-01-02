import ordersCsv from "./data/orders.csv?raw"

export type Preset = {
  id: string
  title: string
  summary: string
  code: string
}

export const PRESETS: Preset[] = [
  {
    id: "orders",
    title: "Fictional Orders Analytics & Chart",
    summary: "Load the bundled sample orders, print summary stats, and render a Matplotlib chart.",
    code: `from io import StringIO
import pandas as pd
import matplotlib.pyplot as plt

# Fictional sample orders bundled with this lab — not real customer data.
csv_text = open("/home/pyodide/data/orders.csv").read()
orders = pd.read_csv(StringIO(csv_text))
orders["revenue"] = orders["quantity"] * orders["unit_price"]
paid = orders[orders["status"] == "paid"].copy()

print("Fictional Orders Analytics")
print("=" * 32)
print(f"Rows: {len(orders)}  |  Paid orders: {len(paid)}")
print(f"Paid revenue: \${paid['revenue'].sum():,.2f}")
print(f"Average paid ticket: \${paid['revenue'].mean():,.2f}")
print()

by_region = (
    paid.groupby("region", as_index=False)
    .agg(orders=("order_id", "count"), revenue=("revenue", "sum"), units=("quantity", "sum"))
    .sort_values("revenue", ascending=False)
)
print("Paid revenue by region")
show_table(by_region, "Paid revenue by region")

by_category = (
    paid.groupby("category", as_index=False)["revenue"]
    .sum()
    .sort_values("revenue", ascending=False)
)

fig, axes = plt.subplots(1, 2, figsize=(9, 4))
axes[0].bar(by_region["region"].tolist(), by_region["revenue"].tolist(), color="#1f4e79")
axes[0].set_title("Paid revenue by region")
axes[0].set_ylabel("USD")
axes[1].barh(by_category["category"].tolist(), by_category["revenue"].tolist(), color="#c47b2b")
axes[1].set_title("Paid revenue by category")
axes[1].set_xlabel("USD")
fig.tight_layout()
`,
  },
  {
    id: "monte-carlo",
    title: "Monte Carlo Pi Simulation",
    summary: "Estimate π with NumPy random samples and a scatter plot of hits vs misses.",
    code: `import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(7)
n = 4000
samples = rng.random((n, 2))
inside = samples[:, 0] ** 2 + samples[:, 1] ** 2 <= 1.0
pi_hat = 4.0 * inside.mean()

print("Monte Carlo Pi Simulation")
print("=" * 28)
print(f"Samples: {n}")
print(f"Inside quarter circle: {int(inside.sum())}")
print(f"Estimate of pi: {pi_hat:.5f}")
print(f"Absolute error: {abs(pi_hat - np.pi):.5f}")

fig, ax = plt.subplots(figsize=(5, 5))
ax.scatter(samples[inside, 0].tolist(), samples[inside, 1].tolist(), s=8, c="#1f4e79", label="inside", alpha=0.75)
ax.scatter(samples[~inside, 0].tolist(), samples[~inside, 1].tolist(), s=8, c="#c47b2b", label="outside", alpha=0.55)
theta = np.linspace(0, np.pi / 2, 200)
ax.plot(np.cos(theta), np.sin(theta), color="#222", linewidth=1.2)
ax.set_aspect("equal")
ax.set_xlim(0, 1)
ax.set_ylim(0, 1)
ax.set_title(f"Monte Carlo estimate of pi ≈ {pi_hat:.4f}")
ax.legend(loc="upper right", frameon=False)
fig.tight_layout()
`,
  },
  {
    id: "csv-cleaner",
    title: "JSON/CSV Data Cleaner",
    summary: "Parse messy fictional CSV rows into a clean table with normalized fields.",
    code: `from io import StringIO
import json
import pandas as pd

messy = '''
order_id, customer ,sku, qty, price, ordered_on
 A-19 ,  Mira Chen, tote-01 , 2, $18.00, 2026/01/04
A-20,Jonah Park, MUG-02,3, 12, 01-06-2026
A-21,mira chen,TOTE-01,1,$18.00,2026-01-09
A-22,  Priya Shah ,lamp-03, ,42.50, 2026.01.11
A-23,Jonah Park,mug-02,4,$12.00,2026-01-12
'''

raw = pd.read_csv(StringIO(messy.strip()), skipinitialspace=True)
raw.columns = [c.strip().lower() for c in raw.columns]
print("Raw rows")
show_table(raw.fillna(""), "Raw messy rows")

clean = raw.copy()
clean["customer"] = clean["customer"].astype(str).str.strip().str.title()
clean["sku"] = clean["sku"].astype(str).str.strip().str.upper()
clean["qty"] = pd.to_numeric(clean["qty"], errors="coerce").fillna(1).astype(int)
clean["price"] = (
    clean["price"].astype(str).str.replace("$", "", regex=False).str.strip().astype(float)
)
clean["ordered_on"] = pd.to_datetime(clean["ordered_on"], format="mixed").dt.strftime("%Y-%m-%d")
clean["line_total"] = clean["qty"] * clean["price"]
clean = clean.sort_values(["ordered_on", "order_id"]).reset_index(drop=True)

print("\\nClean table")
show_table(clean, "Cleaned orders")
print("\\nJSON preview")
print(json.dumps(clean.to_dict(orient="records")[:3], indent=2))
print(f"\\nRows cleaned: {len(clean)}  |  Revenue: \${clean['line_total'].sum():,.2f}")
`,
  },
  {
    id: "algorithms",
    title: "Algorithm Visualizer",
    summary: "Print insertion-sort passes and BFS distances on a tiny fictional graph.",
    code: `from collections import deque

def insertion_sort_trace(values):
    arr = list(values)
    print("Insertion sort")
    print("-" * 16)
    print(f"start: {arr}")
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key
        print(f"pass {i}: {arr}")
    return arr

def bfs_distances(graph, start):
    dist = {start: 0}
    queue = deque([start])
    order = []
    while queue:
        node = queue.popleft()
        order.append(node)
        for neighbor in graph[node]:
            if neighbor not in dist:
                dist[neighbor] = dist[node] + 1
                queue.append(neighbor)
    return order, dist

sorted_values = insertion_sort_trace([9, 3, 7, 1, 8, 2, 5])
print(f"sorted: {sorted_values}")
print()

# Tiny fictional warehouse graph, not a real facility map.
graph = {
    "Dock": ["Aisle A", "Packing"],
    "Aisle A": ["Dock", "Aisle B", "Cold Room"],
    "Aisle B": ["Aisle A", "Packing"],
    "Cold Room": ["Aisle A"],
    "Packing": ["Dock", "Aisle B", "Dispatch"],
    "Dispatch": ["Packing"],
}
visit_order, distances = bfs_distances(graph, "Dock")
print("BFS from Dock")
print("-" * 14)
print("visit order:", " -> ".join(visit_order))
print("hops:")
for node, hops in distances.items():
    print(f"  {node:10} {hops}")
print(f"nodes: {len(graph)}  edges: {sum(len(v) for v in graph.values()) // 2}")
`,
  },
]

export const DEFAULT_PRESET = PRESETS[0]
export { ordersCsv }
