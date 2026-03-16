import { useState, useMemo } from "react";
import { ForecastResponse, ProductForecast } from "../types";
import Navbar from "./Navbar";
import { Page } from "../App";

interface Props {
  data: ForecastResponse;
  onNavigate: (p: Page) => void;
  onReset: () => void;
  onSelectProduct: (p: ProductForecast) => void;
}

// ── shared helpers (duplicated from RestockTable/SalesChart to keep files independent) ──
const PRODUCT_VISUALS: { keywords: string[]; emoji: string; grad: string }[] = [
  { keywords: ["jacket","coat","parka","hoodie","sweater","fleece"], emoji:"🧥", grad:"linear-gradient(135deg,#1e3a5f,#2d5a9e)" },
  { keywords: ["boots","boot"],                                       emoji:"👢", grad:"linear-gradient(135deg,#3b2200,#7c4a00)" },
  { keywords: ["gloves","glove","mittens"],                           emoji:"🧤", grad:"linear-gradient(135deg,#5b0000,#b91c1c)" },
  { keywords: ["scarf","scarves","wrap"],                             emoji:"🧣", grad:"linear-gradient(135deg,#4c0519,#9f1239)" },
  { keywords: ["goggles","goggle","glasses","sunglasses"],            emoji:"🥽", grad:"linear-gradient(135deg,#052e16,#166534)" },
  { keywords: ["hat","beanie","cap","helmet"],                        emoji:"🧢", grad:"linear-gradient(135deg,#172554,#1d4ed8)" },
  { keywords: ["shoes","shoe","sneakers","runners"],                  emoji:"👟", grad:"linear-gradient(135deg,#1c1917,#44403c)" },
  { keywords: ["ski","snowboard"],                                    emoji:"🎿", grad:"linear-gradient(135deg,#0c4a6e,#0284c7)" },
  { keywords: ["pants","trousers","jeans","leggings"],                emoji:"👖", grad:"linear-gradient(135deg,#1e1b4b,#4338ca)" },
  { keywords: ["shirt","tee","top","blouse"],                         emoji:"👕", grad:"linear-gradient(135deg,#0f4c75,#1b6ca8)" },
  { keywords: ["sock","socks"],                                       emoji:"🧦", grad:"linear-gradient(135deg,#292524,#57534e)" },
  { keywords: ["bag","backpack"],                                     emoji:"🎒", grad:"linear-gradient(135deg,#422006,#92400e)" },
  { keywords: ["thermal","base","layer"],                             emoji:"🩲", grad:"linear-gradient(135deg,#312e81,#4338ca)" },
];

function getVisual(name: string) {
  const lower = name.toLowerCase();
  return PRODUCT_VISUALS.find((v) => v.keywords.some((k) => lower.includes(k)))
    ?? { emoji: name[0]?.toUpperCase() ?? "?", grad: "linear-gradient(135deg,#475569,#64748b)" };
}

const URGENCY_STYLE = {
  Critical: { color:"#dc2626", bg:"#fef2f2", border:"#fecaca", dot:"#ef4444" },
  Warning:  { color:"#d97706", bg:"#fffbeb", border:"#fde68a", dot:"#f59e0b" },
  OK:       { color:"#16a34a", bg:"#f0fdf4", border:"#bbf7d0", dot:"#22c55e" },
};
const TREND_ICON  = { up:"↑", down:"↓", stable:"→" };
const TREND_COLOR = { up:"#16a34a", down:"#dc2626", stable:"#94a3b8" };

function StockBar({ current, reorder }: { current: number; reorder: number }) {
  const max = Math.max(current, reorder * 3, 1);
  const pct = Math.min((current / max) * 100, 100);
  const rPct = Math.min((reorder / max) * 100, 100);
  const color = current <= reorder ? "#ef4444" : current <= reorder * 1.5 ? "#f59e0b" : "#22c55e";
  return (
    <div style={{ position: "relative", marginTop: 6 }}>
      <div style={{ height: 5, background: "#f1f5f9", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3 }} />
      </div>
      <div style={{
        position: "absolute", top: -2, left: `${rPct}%`,
        width: 2, height: 9, background: "#94a3b8", borderRadius: 1, transform: "translateX(-50%)",
      }} />
    </div>
  );
}

function ProductCard({ p, idx, onSelect }: { p: ProductForecast; idx: number; onSelect: () => void }) {
  const vis = getVisual(p.name);
  const us = URGENCY_STYLE[p.urgency];
  const stockPct = p.reorder_point > 0
    ? Math.round((p.current_stock / p.reorder_point) * 100)
    : 100;

  return (
    <div
      onClick={onSelect}
      style={{
        background: "white", borderRadius: 16,
        border: `1px solid ${us.border}`,
        boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
        overflow: "hidden",
        transition: "box-shadow 0.22s, transform 0.22s",
        display: "flex", flexDirection: "column",
        animation: `fadeUp 0.5s ease ${idx * 0.06}s both`,
        cursor: "pointer",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 10px 28px rgba(0,0,0,0.12)"; e.currentTarget.style.transform = "translateY(-3px)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.05)"; e.currentTarget.style.transform = "translateY(0)"; }}
    >
      {/* Card header */}
      <div style={{ background: vis.grad, padding: "1.5rem", display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ fontSize: 36 }}>{vis.emoji}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: "white", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {p.name}
          </div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 2 }}>ID: {p.product_id}</div>
        </div>
        <span style={{
          background: us.bg, color: us.color, border: `1px solid ${us.border}`,
          padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, whiteSpace: "nowrap",
        }}>
          <span style={{ width: 5, height: 5, borderRadius: "50%", background: us.dot, display: "inline-block", marginRight: 5 }} />
          {p.urgency}
        </span>
      </div>

      {/* Stats grid */}
      <div style={{ padding: "1.25rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.875rem", flex: 1 }}>
        <Stat label="Current Stock" value={p.current_stock.toLocaleString()} sub={`Reorder at ${p.reorder_point}`} />
        <Stat label="7-Day Forecast" value={p.forecast_7d.toFixed(0)} sub="units" />
        <Stat label="Avg Daily (7d)" value={p.avg_daily_sales_7d.toFixed(1)} sub="units/day" />
        <Stat label="Restock Qty" value={p.restock_qty > 0 ? `+${p.restock_qty.toLocaleString()}` : "—"}
          valueColor={p.restock_qty > 0 ? "#dc2626" : "#16a34a"} sub={p.restock_qty > 0 ? "needed" : "sufficient"} />
      </div>

      {/* Footer */}
      <div style={{ padding: "0 1.25rem 1.25rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <span style={{ fontSize: 11, color: "#94a3b8" }}>
            Stock: <strong style={{ color: "#475569" }}>{stockPct}%</strong> of reorder point
          </span>
          <span style={{
            fontSize: 13, fontWeight: 700, color: TREND_COLOR[p.trend],
            background: TREND_COLOR[p.trend] + "15",
            width: 26, height: 26, borderRadius: 6,
            display: "inline-flex", alignItems: "center", justifyContent: "center",
          }}>
            {TREND_ICON[p.trend]}
          </span>
        </div>
        <StockBar current={p.current_stock} reorder={p.reorder_point} />
        <div style={{
          marginTop: 10, fontSize: 11, color: "#94a3b8", fontWeight: 600,
          textAlign: "right", letterSpacing: "0.01em",
        }}>
          View Details →
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, valueColor }: { label: string; value: string; sub?: string; valueColor?: string }) {
  return (
    <div style={{ background: "#f8fafc", borderRadius: 10, padding: "0.625rem 0.75rem" }}>
      <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 3 }}>
        {label}
      </div>
      <div style={{ fontSize: 18, fontWeight: 800, color: valueColor ?? "#1e293b", letterSpacing: "-0.02em", lineHeight: 1 }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

type UrgencyFilter = "All" | "Critical" | "Warning" | "OK";
type TrendFilter  = "All" | "up" | "down" | "stable";
type SortOption   = "name" | "stock_asc" | "stock_desc" | "restock_desc";

export default function ProductCatalog({ data, onNavigate, onReset, onSelectProduct }: Props) {
  const [search, setSearch]         = useState("");
  const [urgency, setUrgency]       = useState<UrgencyFilter>("All");
  const [trend, setTrend]           = useState<TrendFilter>("All");
  const [sort, setSort]             = useState<SortOption>("restock_desc");

  const filtered = useMemo(() => {
    let list = [...data.products];
    if (search)         list = list.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
    if (urgency !== "All") list = list.filter((p) => p.urgency === urgency);
    if (trend !== "All")   list = list.filter((p) => p.trend === trend);
    if (sort === "name")         list.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "stock_asc")    list.sort((a, b) => a.current_stock - b.current_stock);
    if (sort === "stock_desc")   list.sort((a, b) => b.current_stock - a.current_stock);
    if (sort === "restock_desc") list.sort((a, b) => b.restock_qty - a.restock_qty);
    return list;
  }, [data.products, search, urgency, trend, sort]);

  const critical = data.products.filter((p) => p.urgency === "Critical").length;
  const warning  = data.products.filter((p) => p.urgency === "Warning").length;
  const ok       = data.products.filter((p) => p.urgency === "OK").length;

  const URGENCY_BTNS: { label: UrgencyFilter; color: string; active_bg: string }[] = [
    { label: "All",      color: "#64748b", active_bg: "#f1f5f9"  },
    { label: "Critical", color: "#dc2626", active_bg: "#fef2f2"  },
    { label: "Warning",  color: "#d97706", active_bg: "#fffbeb"  },
    { label: "OK",       color: "#16a34a", active_bg: "#f0fdf4"  },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4f8" }}>
      <Navbar page="catalog" onNavigate={onNavigate} onReset={onReset} stats={{ critical, warning, ok }} />

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "2rem 1.5rem" }}>

        {/* Page header */}
        <div style={{ marginBottom: "1.5rem" }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.02em" }}>
            Product Catalog
          </h1>
          <p style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>
            {data.products.length} products · {filtered.length} showing
          </p>
        </div>

        {/* Controls */}
        <div style={{
          background: "white", borderRadius: 14, padding: "1rem 1.25rem",
          marginBottom: "1.5rem", border: "1px solid #f1f5f9",
          display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}>
          {/* Search */}
          <div style={{ position: "relative", flex: "1 1 200px", minWidth: 200 }}>
            <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", fontSize: 14 }}>🔍</span>
            <input
              placeholder="Search products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%", padding: "0.5rem 0.75rem 0.5rem 2rem",
                borderRadius: 8, border: "1px solid #e2e8f0",
                fontSize: 13, color: "#334155", background: "#f8fafc",
                outline: "none", boxSizing: "border-box",
              }}
            />
          </div>

          {/* Urgency filter */}
          <div style={{ display: "flex", gap: 4 }}>
            {URGENCY_BTNS.map(({ label, color, active_bg }) => (
              <button
                key={label}
                onClick={() => setUrgency(label)}
                style={{
                  padding: "5px 12px", borderRadius: 7, fontSize: 12, fontWeight: 600,
                  border: urgency === label ? `1px solid ${color}40` : "1px solid #e2e8f0",
                  background: urgency === label ? active_bg : "white",
                  color: urgency === label ? color : "#64748b",
                  cursor: "pointer", transition: "all 0.15s",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Trend filter */}
          <select
            value={trend}
            onChange={(e) => setTrend(e.target.value as TrendFilter)}
            style={{
              padding: "0.5rem 0.75rem", borderRadius: 8, border: "1px solid #e2e8f0",
              fontSize: 12, color: "#475569", background: "#f8fafc", cursor: "pointer",
            }}
          >
            <option value="All">All Trends</option>
            <option value="up">↑ Trending Up</option>
            <option value="down">↓ Trending Down</option>
            <option value="stable">→ Stable</option>
          </select>

          {/* Sort */}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            style={{
              padding: "0.5rem 0.75rem", borderRadius: 8, border: "1px solid #e2e8f0",
              fontSize: 12, color: "#475569", background: "#f8fafc", cursor: "pointer",
            }}
          >
            <option value="restock_desc">Sort: Restock Qty</option>
            <option value="name">Sort: Name A–Z</option>
            <option value="stock_asc">Sort: Stock Low–High</option>
            <option value="stock_desc">Sort: Stock High–Low</option>
          </select>
        </div>

        {/* Product grid */}
        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "4rem", color: "#94a3b8" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>No products match your filters</div>
            <button onClick={() => { setSearch(""); setUrgency("All"); setTrend("All"); }}
              style={{ marginTop: 12, padding: "6px 16px", borderRadius: 8, border: "1px solid #e2e8f0",
                background: "white", color: "#475569", cursor: "pointer", fontSize: 13 }}>
              Clear filters
            </button>
          </div>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "1.25rem",
          }}>
            {filtered.map((p, i) => <ProductCard key={p.product_id} p={p} idx={i} onSelect={() => onSelectProduct(p)} />)}
          </div>
        )}
      </div>
    </div>
  );
}
