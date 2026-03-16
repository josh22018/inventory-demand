import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer, Legend,
} from "recharts";
import { ProductForecast } from "../types";
import Navbar from "./Navbar";
import { Page } from "../App";

interface Props {
  product: ProductForecast;
  allProducts: ProductForecast[];
  onNavigate: (p: Page) => void;
  onReset: () => void;
}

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
  Critical: { color: "#dc2626", bg: "#fef2f2", border: "#fecaca", dot: "#ef4444" },
  Warning:  { color: "#d97706", bg: "#fffbeb", border: "#fde68a", dot: "#f59e0b" },
  OK:       { color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0", dot: "#22c55e" },
};

const TREND_LABEL = { up: "↑ Trending Up", down: "↓ Trending Down", stable: "→ Stable" };
const TREND_COLOR = { up: "#16a34a", down: "#dc2626", stable: "#64748b" };

function buildSalesData(product: ProductForecast) {
  const history = product.historical_sales.map((s) => ({
    date: s.date.slice(5),
    actual: s.units_sold,
    projected: undefined as number | undefined,
  }));
  if (history.length === 0) return { data: [], splitDate: "" };

  const lastDate = new Date(product.historical_sales[history.length - 1].date);
  const mult = product.trend === "up" ? 1.018 : product.trend === "down" ? 0.982 : 1;
  let base = product.avg_daily_sales_7d;

  const forecastPoints = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(lastDate);
    d.setDate(d.getDate() + i + 1);
    base = Math.round(base * mult * 10) / 10;
    return { date: d.toISOString().slice(5, 10), actual: undefined as number | undefined, projected: base };
  });

  return { data: [...history, ...forecastPoints], splitDate: history[history.length - 1].date };
}

function buildStockProjection(product: ProductForecast) {
  const mult = product.trend === "up" ? 1.015 : product.trend === "down" ? 0.985 : 1;
  let stock = product.current_stock;
  let daily = product.avg_daily_sales_7d;
  const pts: { day: string; stock: number; reorder: number }[] = [
    { day: "Now", stock: Math.round(stock), reorder: product.reorder_point },
  ];
  for (let i = 1; i <= 21; i++) {
    daily *= mult;
    stock = Math.max(0, stock - daily);
    const d = new Date();
    d.setDate(d.getDate() + i);
    pts.push({ day: `+${i}d`, stock: Math.round(stock), reorder: product.reorder_point });
    if (stock === 0) break;
  }
  return pts;
}

function StatTile({
  label, value, sub, color,
}: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div style={{
      background: "white", borderRadius: 14, padding: "1rem 1.2rem",
      border: "1px solid #f1f5f9", boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      flex: "1 1 0", minWidth: 120,
    }}>
      <div style={{
        fontSize: 10, color: "#94a3b8", fontWeight: 600,
        textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 5,
      }}>
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 800, color: color ?? "#0f172a", letterSpacing: "-0.025em", lineHeight: 1 }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

export default function ProductDetail({ product, allProducts, onNavigate, onReset }: Props) {
  const vis = getVisual(product.name);
  const us  = URGENCY_STYLE[product.urgency];

  const critical = allProducts.filter((p) => p.urgency === "Critical").length;
  const warning  = allProducts.filter((p) => p.urgency === "Warning").length;
  const ok       = allProducts.filter((p) => p.urgency === "OK").length;

  const daysToReorder   = product.avg_daily_sales_7d > 0
    ? Math.max(0, (product.current_stock - product.reorder_point) / product.avg_daily_sales_7d)
    : Infinity;
  const daysToStockout  = product.avg_daily_sales_7d > 0
    ? product.current_stock / product.avg_daily_sales_7d
    : Infinity;

  const { data: salesData, splitDate } = buildSalesData(product);
  const stockData = buildStockProjection(product);

  const rec =
    product.urgency === "Critical"
      ? `🚨 Immediate action required — order ${product.restock_qty.toLocaleString()} units now. At the current sales pace you will hit the reorder threshold in approximately ${daysToReorder.toFixed(1)} days and fully stock out in ~${daysToStockout.toFixed(0)} days.`
      : product.urgency === "Warning"
      ? `⚠️ Plan a restock soon. ${product.restock_qty > 0 ? `Order ${product.restock_qty.toLocaleString()} units` : "Monitor stock levels"}. Estimated ${daysToReorder.toFixed(1)} days before hitting the reorder threshold.`
      : `✅ Stock levels are healthy. No immediate action needed. At current pace you have roughly ${daysToReorder.toFixed(0)} days before reaching the reorder point.`;

  const daysColor =
    daysToReorder < 3 ? "#dc2626" : daysToReorder < 7 ? "#d97706" : "#16a34a";

  return (
    <div style={{ minHeight: "100vh", background: "#f0f4f8" }}>
      <Navbar page="catalog" onNavigate={onNavigate} onReset={onReset} stats={{ critical, warning, ok }} />

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "1.5rem 1.5rem 3rem" }}>

        {/* ── Breadcrumb ── */}
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          marginBottom: "1.25rem",
          animation: "fadeIn 0.4s ease both",
        }}>
          <button
            onClick={() => onNavigate("catalog")}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "white", border: "1px solid #e2e8f0", borderRadius: 9,
              padding: "6px 14px", fontSize: 13, color: "#475569", fontWeight: 600,
              cursor: "pointer", transition: "all 0.18s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#3b82f6"; e.currentTarget.style.color = "#3b82f6"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.color = "#475569"; }}
          >
            ← Catalog
          </button>
          <span style={{ color: "#cbd5e1" }}>/</span>
          <span style={{ fontSize: 13, color: "#64748b", fontWeight: 500 }}>{product.name}</span>
        </div>

        {/* ── Hero card ── */}
        <div style={{
          background: vis.grad, borderRadius: 20, padding: "2rem 2.25rem",
          marginBottom: "1.1rem", display: "flex", alignItems: "center", gap: 22,
          boxShadow: "0 6px 24px rgba(0,0,0,0.18)",
          animation: "fadeUp 0.5s ease 0.05s both",
        }}>
          <div style={{
            width: 76, height: 76, borderRadius: 20, flexShrink: 0,
            background: "rgba(255,255,255,0.12)", backdropFilter: "blur(8px)",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 42,
          }}>
            {vis.emoji}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: "white", letterSpacing: "-0.025em", lineHeight: 1.2 }}>
              {product.name}
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginTop: 6 }}>
              Product ID: {product.product_id}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10 }}>
            <span style={{
              background: us.bg, color: us.color, border: `1px solid ${us.border}`,
              padding: "5px 16px", borderRadius: 20, fontSize: 13, fontWeight: 700,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: us.dot, display: "inline-block", marginRight: 7 }} />
              {product.urgency}
            </span>
            <span style={{
              background: "rgba(255,255,255,0.12)", color: "white",
              padding: "4px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600,
              borderWidth: 1, borderStyle: "solid", borderColor: "rgba(255,255,255,0.2)",
            }}>
              <span style={{ color: TREND_COLOR[product.trend] }}>{TREND_LABEL[product.trend]}</span>
            </span>
          </div>
        </div>

        {/* ── Stat tiles ── */}
        <div style={{
          display: "flex", gap: "0.8rem", marginBottom: "1.1rem",
          flexWrap: "wrap", animation: "fadeUp 0.5s ease 0.13s both",
        }}>
          <StatTile label="Current Stock"  value={product.current_stock.toLocaleString()} sub="units on hand" />
          <StatTile label="Reorder Point"  value={product.reorder_point.toLocaleString()} sub="trigger threshold" />
          <StatTile label="7-Day Forecast" value={product.forecast_7d.toFixed(0)}          sub="projected units"    color="#3b82f6" />
          <StatTile label="Avg Daily (7d)" value={product.avg_daily_sales_7d.toFixed(1)}   sub="units/day" />
          <StatTile
            label="Days to Reorder"
            value={isFinite(daysToReorder) ? daysToReorder.toFixed(1) : "∞"}
            sub="at current pace"
            color={daysColor}
          />
          <StatTile
            label="Restock Qty"
            value={product.restock_qty > 0 ? `+${product.restock_qty.toLocaleString()}` : "—"}
            sub={product.restock_qty > 0 ? "units needed" : "sufficient"}
            color={product.restock_qty > 0 ? "#dc2626" : "#16a34a"}
          />
        </div>

        {/* ── Charts ── */}
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr",
          gap: "1.1rem", marginBottom: "1.1rem",
        }}>

          {/* Sales History + Forecast */}
          <div style={{
            background: "white", borderRadius: 16, padding: "1.5rem",
            border: "1px solid #f1f5f9", boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            animation: "fadeUp 0.55s ease 0.2s both",
          }}>
            <div style={{ marginBottom: "1.25rem" }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", marginBottom: 3 }}>
                Sales History &amp; Forecast
              </h3>
              <p style={{ fontSize: 12, color: "#94a3b8" }}>
                Historical actuals + 7-day AI projection
              </p>
            </div>
            <ResponsiveContainer width="100%" height={230}>
              <AreaChart data={salesData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                <defs>
                  <linearGradient id="gdActual" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gdProj" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#f59e0b" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={28} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, fontSize: 12, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}
                  labelFormatter={(l: string) => `📅 ${l}`}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                {splitDate && (
                  <ReferenceLine x={splitDate} stroke="#cbd5e1" strokeDasharray="4 3"
                    label={{ value: "Forecast ›", fill: "#94a3b8", fontSize: 10, position: "insideTopRight" }} />
                )}
                <Area type="monotone" dataKey="actual"    name="Actual Sales"
                  stroke="#3b82f6" strokeWidth={2}   fill="url(#gdActual)"
                  dot={false} connectNulls={false} />
                <Area type="monotone" dataKey="projected" name="Projected"
                  stroke="#f59e0b" strokeWidth={2}   fill="url(#gdProj)"
                  strokeDasharray="5 3" dot={{ r: 3, fill: "#f59e0b", strokeWidth: 0 }}
                  connectNulls={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Stock Projection */}
          <div style={{
            background: "white", borderRadius: 16, padding: "1.5rem",
            border: "1px solid #f1f5f9", boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            animation: "fadeUp 0.55s ease 0.28s both",
          }}>
            <div style={{ marginBottom: "1.25rem" }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", marginBottom: 3 }}>
                Stock Level Projection
              </h3>
              <p style={{ fontSize: 12, color: "#94a3b8" }}>
                Estimated inventory over next {stockData.length - 1} days · reorder line shown
              </p>
            </div>
            <ResponsiveContainer width="100%" height={230}>
              <LineChart data={stockData} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false}
                  interval={Math.max(1, Math.floor(stockData.length / 5))} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={36} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, fontSize: 12, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}
                  formatter={(v: number) => [`${v} units`, "Stock"]}
                />
                <ReferenceLine
                  y={product.reorder_point}
                  stroke="#f59e0b" strokeDasharray="4 3"
                  label={{ value: `Reorder: ${product.reorder_point}`, fill: "#d97706", fontSize: 10, position: "insideTopRight" }}
                />
                <Line type="monotone" dataKey="stock" name="Projected Stock"
                  stroke="#3b82f6" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ── Recommendation banner ── */}
        <div style={{
          background: us.bg, border: `1px solid ${us.border}`, borderRadius: 14,
          padding: "1.1rem 1.5rem",
          animation: "fadeUp 0.5s ease 0.35s both",
        }}>
          <div style={{ fontSize: 13, color: us.color, fontWeight: 600, lineHeight: 1.7 }}>
            {rec}
          </div>
          {isFinite(daysToStockout) && (
            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 6 }}>
              At current pace: full stockout in ~<strong style={{ color: "#475569" }}>{daysToStockout.toFixed(0)} days</strong>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
