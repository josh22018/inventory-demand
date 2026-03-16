import { useState } from "react";
import { ProductForecast } from "../types";

interface Props {
  products: ProductForecast[];
}

const URGENCY_ORDER = { Critical: 0, Warning: 1, OK: 2 };

const URGENCY_STYLE: Record<string, { color: string; bg: string; border: string; dot: string }> = {
  Critical: { color: "#dc2626", bg: "#fef2f2", border: "#fecaca", dot: "#ef4444" },
  Warning:  { color: "#d97706", bg: "#fffbeb", border: "#fde68a", dot: "#f59e0b" },
  OK:       { color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0", dot: "#22c55e" },
};

const TREND_ICON: Record<string, string> = { up: "↑", down: "↓", stable: "→" };
const TREND_COLOR: Record<string, string> = { up: "#16a34a", down: "#dc2626", stable: "#94a3b8" };

type SortKey = "urgency" | "name" | "current_stock" | "restock_qty";

// Keyword → { emoji, gradient background }
const PRODUCT_VISUALS: { keywords: string[]; emoji: string; grad: string }[] = [
  { keywords: ["jacket", "coat", "parka", "hoodie", "sweater", "fleece"], emoji: "🧥", grad: "linear-gradient(135deg,#1e3a5f,#2d5a9e)" },
  { keywords: ["boots", "boot"], emoji: "👢", grad: "linear-gradient(135deg,#3b2200,#7c4a00)" },
  { keywords: ["gloves", "glove", "mittens"], emoji: "🧤", grad: "linear-gradient(135deg,#5b0000,#b91c1c)" },
  { keywords: ["scarf", "scarves", "wrap"], emoji: "🧣", grad: "linear-gradient(135deg,#4c0519,#9f1239)" },
  { keywords: ["goggles", "goggle", "glasses", "sunglasses"], emoji: "🥽", grad: "linear-gradient(135deg,#052e16,#166534)" },
  { keywords: ["hat", "beanie", "cap", "helmet"], emoji: "🧢", grad: "linear-gradient(135deg,#172554,#1d4ed8)" },
  { keywords: ["shoes", "shoe", "sneakers", "runners"], emoji: "👟", grad: "linear-gradient(135deg,#1c1917,#44403c)" },
  { keywords: ["ski", "snowboard", "board"], emoji: "🎿", grad: "linear-gradient(135deg,#0c4a6e,#0284c7)" },
  { keywords: ["pants", "trousers", "jeans", "leggings"], emoji: "👖", grad: "linear-gradient(135deg,#1e1b4b,#4338ca)" },
  { keywords: ["shirt", "tee", "top", "blouse"], emoji: "👕", grad: "linear-gradient(135deg,#0f4c75,#1b6ca8)" },
  { keywords: ["sock", "socks"], emoji: "🧦", grad: "linear-gradient(135deg,#292524,#57534e)" },
  { keywords: ["bag", "backpack", "pack", "luggage"], emoji: "🎒", grad: "linear-gradient(135deg,#422006,#92400e)" },
  { keywords: ["watch", "wrist"], emoji: "⌚", grad: "linear-gradient(135deg,#1a1a2e,#16213e)" },
  { keywords: ["laptop", "computer", "pc"], emoji: "💻", grad: "linear-gradient(135deg,#0f172a,#1e3a5f)" },
  { keywords: ["phone", "mobile", "iphone", "android"], emoji: "📱", grad: "linear-gradient(135deg,#1c1c1e,#3a3a3c)" },
  { keywords: ["headphones", "earbuds", "earphones", "audio"], emoji: "🎧", grad: "linear-gradient(135deg,#2d1b69,#5b21b6)" },
  { keywords: ["coffee", "mug", "cup", "thermos", "flask"], emoji: "☕", grad: "linear-gradient(135deg,#3b1f00,#7c4700)" },
  { keywords: ["mat", "yoga", "gym", "exercise"], emoji: "🧘", grad: "linear-gradient(135deg,#14532d,#15803d)" },
  { keywords: ["stand", "mount", "holder"], emoji: "🖥️", grad: "linear-gradient(135deg,#0f172a,#334155)" },
  { keywords: ["thermal", "base", "layer", "underwear"], emoji: "🩲", grad: "linear-gradient(135deg,#312e81,#4338ca)" },
];

function getProductVisual(name: string): { emoji: string; grad: string } {
  const lower = name.toLowerCase();
  for (const v of PRODUCT_VISUALS) {
    if (v.keywords.some((k) => lower.includes(k))) return v;
  }
  // fallback: first letter on a default gradient
  return { emoji: name[0]?.toUpperCase() ?? "?", grad: "linear-gradient(135deg,#475569,#64748b)" };
}

function ProductAvatar({ name }: { name: string }) {
  const { emoji, grad } = getProductVisual(name);
  return (
    <div style={{
      width: 44, height: 44, borderRadius: 12, background: grad, flexShrink: 0,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: 22, boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
    }}>
      {emoji}
    </div>
  );
}

function StockBar({ current, reorder }: { current: number; reorder: number }) {
  const max = Math.max(current, reorder * 3, 1);
  const pct = Math.min((current / max) * 100, 100);
  const reorderPct = Math.min((reorder / max) * 100, 100);
  const color = current <= reorder ? "#ef4444" : current <= reorder * 1.5 ? "#f59e0b" : "#22c55e";
  return (
    <div style={{ width: 80, position: "relative" }}>
      <div style={{ height: 6, background: "#f1f5f9", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.3s" }} />
      </div>
      <div style={{
        position: "absolute", top: -2, left: `${reorderPct}%`,
        width: 2, height: 10, background: "#94a3b8", borderRadius: 1,
        transform: "translateX(-50%)",
      }} />
    </div>
  );
}

export default function RestockTable({ products }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("urgency");
  const [sortAsc, setSortAsc] = useState(true);

  const sorted = [...products].sort((a, b) => {
    let cmp = 0;
    if (sortKey === "urgency") cmp = URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency];
    else if (sortKey === "name") cmp = a.name.localeCompare(b.name);
    else if (sortKey === "current_stock") cmp = a.current_stock - b.current_stock;
    else if (sortKey === "restock_qty") cmp = a.restock_qty - b.restock_qty;
    return sortAsc ? cmp : -cmp;
  });

  const toggle = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else { setSortKey(key); setSortAsc(true); }
  };

  const exportCSV = () => {
    const headers = ["Product Name", "Current Stock", "Reorder Point", "Avg Daily Sales (7d)", "7-Day Forecast", "Restock Qty", "Urgency", "Trend"];
    const rows = sorted.map((p) => [
      `"${p.name}"`, p.current_stock, p.reorder_point, p.avg_daily_sales_7d.toFixed(1),
      p.forecast_7d.toFixed(0), p.restock_qty, p.urgency, p.trend,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "restock-plan.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const Th = ({ label, sortK }: { label: string; sortK?: SortKey }) => (
    <th
      onClick={sortK ? () => toggle(sortK) : undefined}
      style={{
        padding: "0.75rem 1rem", textAlign: "left", fontSize: 11, fontWeight: 600,
        color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em",
        cursor: sortK ? "pointer" : "default", userSelect: "none", whiteSpace: "nowrap",
        borderBottom: "1px solid #f1f5f9",
      }}
    >
      {label}{sortK && sortKey === sortK ? (sortAsc ? " ↑" : " ↓") : ""}
    </th>
  );

  return (
    <div style={{
      background: "white", borderRadius: 16, padding: "1.5rem",
      boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #f1f5f9",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", marginBottom: 2 }}>Restock Recommendations</h2>
          <p style={{ fontSize: 12, color: "#94a3b8" }}>{sorted.filter(p => p.restock_qty > 0).length} products need restocking</p>
        </div>
        <button
          onClick={exportCSV}
          style={{
            padding: "0.5rem 1rem", borderRadius: 8, border: "1px solid #e2e8f0",
            background: "#f8fafc", color: "#475569", fontSize: 12, fontWeight: 600,
            cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
          }}
        >
          ↓ Export CSV
        </button>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <Th label="Product" sortK="name" />
              <Th label="Stock Level" sortK="current_stock" />
              <Th label="Avg Daily" />
              <Th label="7d Forecast" />
              <Th label="Restock Qty" sortK="restock_qty" />
              <Th label="Status" sortK="urgency" />
              <Th label="Trend" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => {
              const us = URGENCY_STYLE[p.urgency];
              return (
                <tr
                  key={p.product_id}
                  style={{ borderBottom: "1px solid #f8fafc", transition: "background 0.15s" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  {/* Product name + avatar */}
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <ProductAvatar name={p.name} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: "#1e293b" }}>{p.name}</div>
                        <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                          Reorder at {p.reorder_point.toLocaleString()} units
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Stock + bar */}
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#334155", marginBottom: 5 }}>
                      {p.current_stock.toLocaleString()}
                    </div>
                    <StockBar current={p.current_stock} reorder={p.reorder_point} />
                  </td>

                  <td style={{ padding: "0.75rem 1rem", fontSize: 13, color: "#475569" }}>
                    {p.avg_daily_sales_7d.toFixed(1)}
                  </td>
                  <td style={{ padding: "0.75rem 1rem", fontSize: 13, color: "#475569" }}>
                    {p.forecast_7d.toFixed(0)}
                  </td>

                  {/* Restock qty */}
                  <td style={{ padding: "0.75rem 1rem" }}>
                    {p.restock_qty > 0 ? (
                      <span style={{
                        fontSize: 13, fontWeight: 700, color: "#dc2626",
                        background: "#fef2f2", border: "1px solid #fecaca",
                        padding: "3px 10px", borderRadius: 20, whiteSpace: "nowrap",
                      }}>
                        +{p.restock_qty.toLocaleString()}
                      </span>
                    ) : (
                      <span style={{ fontSize: 13, color: "#16a34a", fontWeight: 600 }}>—</span>
                    )}
                  </td>

                  {/* Urgency badge */}
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <span style={{
                      ...us, padding: "4px 10px", borderRadius: 20,
                      fontSize: 11, fontWeight: 700,
                      display: "inline-flex", alignItems: "center", gap: 5,
                    }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: us.dot }} />
                      {p.urgency}
                    </span>
                  </td>

                  {/* Trend */}
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <span style={{
                      fontSize: 16, fontWeight: 700, color: TREND_COLOR[p.trend],
                      background: TREND_COLOR[p.trend] + "15",
                      width: 30, height: 30, borderRadius: 8,
                      display: "inline-flex", alignItems: "center", justifyContent: "center",
                    }}>
                      {TREND_ICON[p.trend]}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
